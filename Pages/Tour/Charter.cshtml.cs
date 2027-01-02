using System.ComponentModel.DataAnnotations;
using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using WebAppColax.Services;

namespace WebAppColax.Pages.Tour;

[ResponseCache(Location = ResponseCacheLocation.None, NoStore = true)]
public class CharterModel(CharterCalendar calendar, ILogger<CharterModel> logger) : PageModel
{
    [BindProperty]
    public BookingInput Input { get; set; } = new();

    [TempData]
    public string? Confirmation { get; set; }

    public bool Enabled => calendar.Enabled;
    public DateOnly MinDate => calendar.MinDate;
    public DateOnly MaxDate => calendar.MaxDate;
    public string? ErrorMessage { get; private set; }

    public void OnGet() { }

    public async Task<IActionResult> OnGetAvailabilityAsync(string? yacht, string? month, CancellationToken ct)
    {
        if (yacht is null || !CalendarResources.Names.ContainsKey(yacht)
            || !DateOnly.TryParseExact(month + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var from))
            return BadRequest();

        var slots = CalendarResources.SlotsFor(yacht);
        var dates = Enumerable.Range(1, DateTime.DaysInMonth(from.Year, from.Month))
            .Select(day => new DateOnly(from.Year, from.Month, day)).ToArray();

        try
        {
            var entries = await calendar.ListAsync(from, dates[^1], ct);
            var days = dates.Select(date => new
            {
                date,
                inWindow = slots.Any(slot => calendar.CanBook(date, slot)),
                openSlots = slots.Where(slot => calendar.CanBook(date, slot)
                    && !CharterCalendar.IsOccupied(entries, yacht!, date, slot)).Select(slot => slot.Id).ToArray()
            }).ToArray();
            var rates = await calendar.RatesAsync(yacht!, from, ct);
            var prices = rates == null ? null : slots.ToDictionary(slot => slot.Id, slot => rates.PriceFor(CalendarResources.Caves.Contains(yacht) ? CalendarResources.RateBand(slot) : slot.Id));
            return new JsonResult(new { days, prices, slotCount = slots.Count, online = Enabled });
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            logger.LogError(error, "Lettura del calendario charter non riuscita.");
            return StatusCode(StatusCodes.Status503ServiceUnavailable);
        }
    }

    public async Task<IActionResult> OnPostAsync(CancellationToken ct)
    {
        if (!Enabled)
        {
            ErrorMessage = "Il calendario delle prenotazioni non è ancora attivo.";
            return Page();
        }

        var yacht = CharterFleet.Yachts.FirstOrDefault(option => option.Id == Input.Yacht);
        var slot = CharterFleet.Slots.FirstOrDefault(option => option.Id == Input.Slot);
        if (yacht is null)
            ModelState.AddModelError("Input.Yacht", "Scegli uno yacht della flotta.");
        else if (Input.Guests > yacht.Guests)
            ModelState.AddModelError("Input.Guests", $"A bordo di {yacht.Name} possono salire fino a {yacht.Guests} ospiti.");
        if (slot is null)
            ModelState.AddModelError("Input.Slot", "Scegli una fascia oraria.");
        else if (Input.Date is { } date && !calendar.CanBook(date, slot))
            ModelState.AddModelError("Input.Date", "La data o la fascia selezionata non è prenotabile.");
        if (!Input.Privacy)
            ModelState.AddModelError("Input.Privacy", "Conferma di aver letto l’informativa sulla privacy.");

        if (!ModelState.IsValid || yacht is null || slot is null || Input.Date is null)
        {
            ErrorMessage = "Controlla i dati indicati prima di prenotare.";
            return Page();
        }

        var booking = new CharterEntry(Guid.NewGuid(), yacht.Id, Input.Date.Value, slot.Id, Input.Guests,
            Input.Name.Trim(), Input.Email.Trim(), Input.Phone.Trim(), Input.Catering, Input.Champagne, Input.QuotedPrice);

        try
        {
            if (await calendar.TryReserveAsync(booking, ct))
            {
                Confirmation = booking.Id.ToString("N")[..12].ToUpperInvariant();
                return RedirectToPage("/Tour/Charter", pageHandler: null, routeValues: null, fragment: "flotta");
            }
            ErrorMessage = "Disponibilità o tariffa aggiornate. Torna al calendario e controlla la nuova proposta.";
            ModelState.AddModelError("Input.Slot", ErrorMessage);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException)
        {
            logger.LogError(error, "Scrittura del calendario charter non riuscita.");
            ErrorMessage = "Non siamo riusciti a registrare la prenotazione. Riprova tra poco.";
        }

        return Page();
    }

    public sealed class BookingInput
    {
        [Required]
        public string Yacht { get; set; } = "";

        [Required(ErrorMessage = "Scegli una data sul calendario.")]
        public DateOnly? Date { get; set; }

        [Required]
        public string Slot { get; set; } = "";

        [Range(1, 12, ErrorMessage = "Indica un numero valido di ospiti.")]
        public int Guests { get; set; } = 2;

        [Required(ErrorMessage = "Inserisci il tuo nome."), StringLength(100)]
        public string Name { get; set; } = "";

        [Required(ErrorMessage = "Inserisci la tua email."), EmailAddress(ErrorMessage = "L’indirizzo email non è valido."), StringLength(150)]
        public string Email { get; set; } = "";

        [Required(ErrorMessage = "Inserisci un numero di telefono."), Phone(ErrorMessage = "Il numero di telefono non è valido."), StringLength(30)]
        public string Phone { get; set; } = "";

        [Range(1, int.MaxValue)]
        public int QuotedPrice { get; set; }

        public bool Catering { get; set; }
        public bool Champagne { get; set; }
        public bool Privacy { get; set; }
    }
}

