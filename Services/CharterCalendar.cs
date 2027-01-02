using System.Text.Json;

namespace WebAppColax.Services;

public sealed record CharterEntry(Guid Id, string Yacht, DateOnly Date, string Slot, int Guests,
    string? Name, string? Email, string? Phone, bool Catering, bool Champagne, int BasePrice = 0);

public sealed record MonthlyRates(int Morning, int Afternoon, int FullDay)
{
    public int PriceFor(string slot) => slot switch
    {
        "mattina" => Morning,
        "pomeriggio" => Afternoon,
        "fullday" => FullDay,
        _ => throw new ArgumentOutOfRangeException(nameof(slot))
    };
}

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

    private string RatesPath(string yacht, DateOnly month)
    {
        if (!CalendarResources.Names.ContainsKey(yacht))
            throw new ArgumentException("Calendario sconosciuto.", nameof(yacht));
        return $"{_path}.{yacht}.{month:yyyy-MM}.rates.json";
    }

    public async Task<MonthlyRates?> RatesAsync(string yacht, DateOnly month, CancellationToken ct)
    {
        try
        {
            await using var stream = File.Open(RatesPath(yacht, month), FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete);
            return await JsonSerializer.DeserializeAsync<MonthlyRates>(stream, cancellationToken: ct);
        }
        catch (IOException error) when (error is FileNotFoundException or DirectoryNotFoundException)
        {
            return CharterFleet.SeasonalRates(yacht, month.Month);
        }
        catch (JsonException error)
        {
            throw new IOException("Listino illeggibile.", error);
        }
    }

    public async Task SetRatesAsync(string yacht, DateOnly month, MonthlyRates? rates, CancellationToken ct)
    {
        if (rates != null && CharterFleet.Slots.Any(slot => rates.PriceFor(slot.Id) <= 0))
            throw new ArgumentOutOfRangeException(nameof(rates));
        await using var guard = await LockAsync(ct);
        await WriteAsync(RatesPath(yacht, month), rates, ct);
    }

    public async Task<bool> TryReserveAsync(CharterEntry booking, CancellationToken ct)
    {
        if (!CharterFleet.Yachts.Any(y => y.Id == booking.Yacht)) return false;
        var slot = CharterFleet.Slots.Single(option => option.Id == booking.Slot);
        await using var guard = await LockAsync(ct);
        var rates = await RatesAsync(booking.Yacht, booking.Date, ct);
        return Enabled && rates?.PriceFor(slot.Id) == booking.BasePrice
            && CanBook(booking.Date, slot) && await AddIfFreeAsync(booking, slot, ct);
    }

    public async Task<bool> TryBlockAsync(string yacht, DateOnly date, string slot, CancellationToken ct)
    {
        var selected = CalendarResources.SlotsFor(yacht).FirstOrDefault(option => option.Id == slot);
        if (selected is null || !CalendarResources.Names.ContainsKey(yacht) || date < MinDate || date > MaxDate)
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

        await WriteAsync(_path, entries, ct);
        return true;
    }

    public static bool IsOccupied(IEnumerable<CharterEntry> entries, string yacht, DateOnly date, CharterFleet.Slot slot)
    {
        var slots = CalendarResources.SlotsFor(yacht);
        return entries.Any(entry => entry.Yacht == yacht && entry.Date == date &&
            (CalendarResources.Caves.Contains(yacht)
                ? entry.Slot == "fullday" || entry.Slot == CalendarResources.RateBand(slot) || entry.Slot == slot.Id
                : slots.Any(other => other.Id == entry.Slot && other.Overlaps(slot))));
    }

    private async Task<bool> AddIfFreeAsync(CharterEntry entry, CharterFleet.Slot slot, CancellationToken ct)
    {
        var entries = await ReadAsync(ct);
        if (IsOccupied(entries, entry.Yacht, entry.Date, slot))
            return false;

        entries.Add(entry);
        await WriteAsync(_path, entries, ct);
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

    private static async Task WriteAsync<T>(string path, T entries, CancellationToken ct)
    {
        var temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            await using (var stream = new FileStream(temporary, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                await JsonSerializer.SerializeAsync(stream, entries, cancellationToken: ct);
                stream.Flush(flushToDisk: true);
            }
            File.Move(temporary, path, overwrite: true);
        }
        finally
        {
            File.Delete(temporary);
        }
    }
}
