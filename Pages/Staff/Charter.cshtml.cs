using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using WebAppColax.Services;

namespace WebAppColax.Pages.Staff;

[Authorize(AuthenticationSchemes = "CharterStaff")]
[ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
public class CharterModel(CharterCalendar calendar) : PageModel
{
    [BindProperty(SupportsGet = true)]
    public string? Month { get; set; }

    [BindProperty]
    public BlockInput Block { get; set; } = new();

    [TempData]
    public string? Notice { get; set; }

    public string? ErrorMessage { get; private set; }
    public IReadOnlyList<CharterEntry> Entries { get; private set; } = [];
    public bool Enabled => calendar.Enabled;
    public DateOnly MinDate => calendar.MinDate;
    public DateOnly MaxDate => calendar.MaxDate;
    public DateOnly SelectedMonth { get; private set; }
    public string MonthValue => SelectedMonth.ToString("yyyy-MM", CultureInfo.InvariantCulture);

    public async Task OnGetAsync(CancellationToken cancellationToken) =>
        await LoadCalendarAsync(cancellationToken);

    public async Task<IActionResult> OnPostBlockAsync(CancellationToken cancellationToken)
    {
        if (ModelState.IsValid && Block.Date is { } date)
        {
            if (!CharterFleet.Yachts.Any(yacht => yacht.Id == Block.Yacht) ||
                !CharterFleet.Slots.Any(slot => slot.Id == Block.Slot) ||
                date < MinDate || date > MaxDate)
            {
                ErrorMessage = "Scegli uno yacht, una fascia e una data valida.";
            }
            else
            {
                try
                {
                    if (await calendar.TryBlockAsync(Block.Yacht, date, Block.Slot, cancellationToken))
                    {
                        Notice = "Fascia bloccata.";
                        return RedirectToPage(new { month = date.ToString("yyyy-MM", CultureInfo.InvariantCulture) });
                    }
                    ErrorMessage = "La fascia si sovrappone a una prenotazione o a un blocco esistente.";
                }
                catch (Exception error) when (IsStorageError(error))
                {
                    ErrorMessage = "Non è stato possibile salvare il blocco. Controlla il calendario prima di riprovare.";
                }
            }
        }

        await LoadCalendarAsync(cancellationToken);
        return Page();
    }

    public async Task<IActionResult> OnPostRemoveAsync(Guid entryId, CancellationToken cancellationToken)
    {
        if (entryId != Guid.Empty)
        {
            try
            {
                if (await calendar.RemoveAsync(entryId, cancellationToken))
                {
                    Notice = "Voce rimossa dal calendario.";
                    return RedirectToPage(new { month = Month });
                }
                ErrorMessage = "La voce non è più presente nel calendario.";
            }
            catch (Exception error) when (IsStorageError(error))
            {
                ErrorMessage = "Non è stato possibile aggiornare il calendario. Controlla la voce prima di riprovare.";
            }
        }

        await LoadCalendarAsync(cancellationToken);
        return Page();
    }

    public async Task<IActionResult> OnPostEsciAsync()
    {
        await HttpContext.SignOutAsync("CharterStaff");
        return RedirectToPage("/Staff/Accedi");
    }

    private async Task LoadCalendarAsync(CancellationToken cancellationToken)
    {
        SelectedMonth = DateOnly.TryParseExact(
            Month + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var month)
            ? month
            : new DateOnly(MinDate.Year, MinDate.Month, 1);
        var finalDay = new DateOnly(
            SelectedMonth.Year, SelectedMonth.Month, DateTime.DaysInMonth(SelectedMonth.Year, SelectedMonth.Month));

        try
        {
            Entries = (await calendar.ListAsync(SelectedMonth, finalDay, cancellationToken))
                .OrderBy(entry => entry.Date)
                .ThenBy(entry => entry.Yacht)
                .ThenBy(entry => entry.Slot, StringComparer.Ordinal)
                .ToArray();
        }
        catch (Exception error) when (IsStorageError(error))
        {
            ErrorMessage ??= "Il calendario non è leggibile in questo momento.";
        }
    }

    private static bool IsStorageError(Exception error) =>
        error is IOException or UnauthorizedAccessException or JsonException;

    public class BlockInput
    {
        [Required(ErrorMessage = "Scegli uno yacht.")]
        public string Yacht { get; set; } = "";

        [Required(ErrorMessage = "Scegli una data.")]
        public DateOnly? Date { get; set; }

        [Required(ErrorMessage = "Scegli una fascia oraria.")]
        public string Slot { get; set; } = "";
    }
}
