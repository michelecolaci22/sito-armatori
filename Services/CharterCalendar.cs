using System.Text.Json;

namespace WebAppColax.Services;

public sealed record CharterEntry(Guid Id, string Yacht, DateOnly Date, string Slot, int Guests,
    string? Name, string? Email, string? Phone, bool Catering, bool Champagne, int BasePrice = 0);

public sealed class CharterCalendar
{
    private static readonly TimeZoneInfo LeucaTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Rome");
    private readonly string _path;
    private readonly TimeProvider _clock = TimeProvider.System;

    public CharterCalendar(IConfiguration configuration, IWebHostEnvironment environment)
    {
        var configuredPath = configuration["CharterCalendar:Path"];
        Enabled = configuration.GetValue<bool>("CharterCalendar:Enabled");
        _path = Path.GetFullPath(configuredPath ?? ".charter-data/calendar.json", environment.ContentRootPath);
        var webRoot = environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot");
        var relative = Path.GetRelativePath(webRoot, _path);
        if (!Path.IsPathRooted(relative) && relative != ".." && !relative.StartsWith(".." + Path.DirectorySeparatorChar))
            throw new InvalidOperationException("Il calendario charter deve trovarsi fuori dalla directory pubblica.");
    }

    private DateTimeOffset LocalNow => TimeZoneInfo.ConvertTime(_clock.GetUtcNow(), LeucaTimeZone);
    public bool Enabled { get; }
    public DateOnly MinDate => DateOnly.FromDateTime(LocalNow.DateTime);
    public DateOnly MaxDate => MinDate.AddDays(365);

    public bool CanBook(DateOnly date, CharterFleet.Slot slot)
    {
        var now = LocalNow.DateTime;
        var today = DateOnly.FromDateTime(now);
        return date >= today && date <= today.AddDays(365)
            && (date > today || slot.Start > TimeOnly.FromDateTime(now));
    }

    public async Task<IReadOnlyList<CharterEntry>> ListAsync(DateOnly from, DateOnly through, CancellationToken ct)
    {
        await using var guard = await LockAsync(ct);
        return (await ReadAsync(ct)).Where(entry => entry.Date >= from && entry.Date <= through).ToArray();
    }

    public async Task<bool> TryReserveAsync(CharterEntry booking, CancellationToken ct)
    {
        var slot = CharterFleet.Slots.Single(option => option.Id == booking.Slot);
        await using var guard = await LockAsync(ct);
        return Enabled && CanBook(booking.Date, slot) && await AddIfFreeAsync(booking, slot, ct);
    }

    public async Task<bool> TryBlockAsync(string yacht, DateOnly date, string slot, CancellationToken ct)
    {
        var selected = CharterFleet.Slots.FirstOrDefault(option => option.Id == slot);
        if (selected is null || !CharterFleet.Yachts.Any(option => option.Id == yacht) || date < MinDate || date > MaxDate)
            return false;

        await using var guard = await LockAsync(ct);
        return await AddIfFreeAsync(new(Guid.NewGuid(), yacht, date, slot, 0, null, null, null, false, false), selected, ct);
    }

    public async Task<bool> RemoveAsync(Guid id, CancellationToken ct)
    {
        await using var guard = await LockAsync(ct);
        var entries = await ReadAsync(ct);
        if (entries.RemoveAll(entry => entry.Id == id) == 0)
            return false;

        await WriteAsync(entries, ct);
        return true;
    }

    public static bool IsOccupied(IEnumerable<CharterEntry> entries, string yacht, DateOnly date, CharterFleet.Slot slot)
    {
        return entries.Any(entry => entry.Yacht == yacht && entry.Date == date &&
            CharterFleet.Slots.Any(other => other.Id == entry.Slot && other.Overlaps(slot)));
    }

    private async Task<bool> AddIfFreeAsync(CharterEntry entry, CharterFleet.Slot slot, CancellationToken ct)
    {
        var entries = await ReadAsync(ct);
        if (IsOccupied(entries, entry.Yacht, entry.Date, slot))
            return false;

        entries.Add(entry);
        await WriteAsync(entries, ct);
        return true;
    }

    private async Task<FileStream> LockAsync(CancellationToken ct)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_path)!);
        // A separate lock file stays in place while the calendar itself is atomically replaced.
        for (var attempt = 0; ; attempt++)
        {
            ct.ThrowIfCancellationRequested();
            try
            {
                return new FileStream(_path + ".lock", FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);
            }
            catch (IOException) when (attempt < 40)
            {
                await Task.Delay(50, ct);
            }
        }
    }

    private async Task<List<CharterEntry>> ReadAsync(CancellationToken ct)
    {
        try
        {
            await using var stream = File.OpenRead(_path);
            return await JsonSerializer.DeserializeAsync<List<CharterEntry>>(stream, cancellationToken: ct)
                ?? throw new IOException("Il calendario charter è vuoto o illeggibile.");
        }
        catch (FileNotFoundException)
        {
            return [];
        }
        catch (JsonException error)
        {
            throw new IOException("Il calendario charter non è leggibile.", error);
        }
    }

    private async Task WriteAsync(List<CharterEntry> entries, CancellationToken ct)
    {
        var temporary = _path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            await using (var stream = new FileStream(temporary, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                await JsonSerializer.SerializeAsync(stream, entries, cancellationToken: ct);
                stream.Flush(flushToDisk: true);
            }
            File.Move(temporary, _path, overwrite: true);
        }
        finally
        {
            File.Delete(temporary);
        }
    }
}
