using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using WebAppColax.Services;

namespace WebAppColax.Pages;

public class PrenotaModel : PageModel
{
    private readonly CharterCalendar _calendar;
    public DateOnly Today => _calendar.MinDate;
    public DateOnly LastDay => _calendar.MaxDate;


    public PrenotaModel(CharterCalendar calendar)
    {

        _calendar = calendar;
    }

    [BindProperty]
    public InputModel Input { get; set; } = new();

    [BindProperty]
    public string? Website { get; set; }

    [TempData]
    public string? Esito { get; set; }

    [TempData]
    public string? EmailInviata { get; set; }

    public class InputModel
    {
        [Required(ErrorMessage = "Seleziona il tipo di esperienza.")]
        [RegularExpression("^(charter|grecia|grotte)$", ErrorMessage = "Seleziona un'esperienza valida.")]
        public string TipoEsperienza { get; set; } = "charter"; // charter, grecia, grotte

        [Required(ErrorMessage = "Seleziona uno yacht.")]
        public string? YachtSelezionato { get; set; } = CharterFleet.Yachts[0].Id;

        public string? Percorso { get; set; } = CalendarResources.Caves[0];

        [Required(ErrorMessage = "Seleziona la fascia oraria.")]
        public string FasciaOraria { get; set; } = "mattina"; // mattina (10-14), pomeriggio (14:30-18:30), fullday (10-18)

        [Required(ErrorMessage = "Seleziona la data desiderata.")]
        [DataType(DataType.Date)]
        public DateTime? Data { get; set; }

        [Required(ErrorMessage = "Specifica il numero di persone.")]
        [Range(1, 20, ErrorMessage = "Il numero di ospiti deve essere compreso tra 1 e 20.")]
        public int Persone { get; set; } = 2;

        [Range(0, 10, ErrorMessage = "Indica da 0 a 10 ridotti.")]
        public int Ridotti { get; set; }

        [Required(ErrorMessage = "Inserisci nome e cognome.")]
        [StringLength(100)]
        public string Nome { get; set; } = "";

        [Required(ErrorMessage = "Inserisci un indirizzo email.")]
        [EmailAddress(ErrorMessage = "Inserisci un'email valida.")]
        [StringLength(150)]
        public string Email { get; set; } = "";

        [Required(ErrorMessage = "Inserisci un recapito telefonico.")]
        [Phone(ErrorMessage = "Numero di telefono non valido.")]
        [StringLength(30)]
        public string Telefono { get; set; } = "";

        [StringLength(1000)]
        public string? Note { get; set; }

        [Range(typeof(bool), "true", "true", ErrorMessage = "È necessario accettare l'informativa sulla privacy.")]
        public bool Privacy { get; set; }
    }

    public void OnGet(string? tour, string? yacht, string? slot, DateTime? data, int? persone)
    {
        if (!string.IsNullOrWhiteSpace(tour))
        {
            if (tour.Contains("grecia", StringComparison.OrdinalIgnoreCase))
            {
                Input.TipoEsperienza = "grecia";
                Input.FasciaOraria = "fullday";
            }
            else if (tour.Contains("grotte", StringComparison.OrdinalIgnoreCase))
            {
                Input.TipoEsperienza = "grotte";
                if (CalendarResources.Caves.Contains(tour)) Input.Percorso = tour;
            }
            else
            {
                Input.TipoEsperienza = "charter";
            }
        }

        if (!string.IsNullOrWhiteSpace(yacht))
        {
            Input.YachtSelezionato = yacht.ToLowerInvariant();
        }

        if (!string.IsNullOrWhiteSpace(slot))
        {
            Input.FasciaOraria = slot.ToLowerInvariant();
        }

        Input.Data = data?.Date;

        if (persone is >= 1 and <= 20)
        {
            Input.Persone = persone.Value;
        }
    }

    public async Task<IActionResult> OnPostAsync()
    {
        if (!string.IsNullOrEmpty(Website))
        {
            Esito = "ok";
            EmailInviata = Input.Email;
            return RedirectToPage();
        }

        if (Input.Data.HasValue && DateOnly.FromDateTime(Input.Data.Value) < Today)
        {
            ModelState.AddModelError("Input.Data", "La data non può essere nel passato.");
        }

        if (Input.Data.HasValue && DateOnly.FromDateTime(Input.Data.Value) > LastDay)
        {
            ModelState.AddModelError("Input.Data", "Scegli una data entro i prossimi 12 mesi.");
        }

        if (Input.TipoEsperienza == "grecia" && Input.FasciaOraria != "fullday")
        {
            ModelState.AddModelError("Input.FasciaOraria", "Il tour in Grecia prevede la giornata intera.");
        }

        var options = Input.TipoEsperienza == "grotte"
            ? CalendarResources.SlotsFor(Input.Percorso ?? "")
            : CharterFleet.Slots;
        if (!options.Any(s => s.Id == Input.FasciaOraria))
            ModelState.AddModelError("Input.FasciaOraria", "Seleziona un orario valido per il percorso scelto.");

        var yacht = CharterFleet.Yachts.FirstOrDefault(y => y.Id == Input.YachtSelezionato);
        if (Input.TipoEsperienza == "charter" && yacht == null)
            ModelState.AddModelError("Input.YachtSelezionato", "Seleziona uno yacht della flotta.");
        if (Input.TipoEsperienza == "grecia" && Input.Ridotti > Input.Persone)
            ModelState.AddModelError("Input.Ridotti", "I ridotti non possono superare il totale degli ospiti.");

        var capienzaMassima = Input.TipoEsperienza switch
        {
            "charter" => yacht?.Guests ?? 0,
            "grecia" => 10,
            _ => 20
        };

        if (capienzaMassima > 0 && Input.Persone > capienzaMassima)
        {
            ModelState.AddModelError("Input.Persone", $"Per questa esperienza il numero massimo è {capienzaMassima} ospiti.");
        }

        if (Input.TipoEsperienza == "grotte" && !CalendarResources.Caves.Contains(Input.Percorso))
            ModelState.AddModelError("Input.Percorso", "Scegli un percorso valido.");

        if (ModelState.IsValid && Input.TipoEsperienza != "grecia" && Input.Data is DateTime selected)
        {
            var id = Input.TipoEsperienza == "charter" ? yacht!.Id : Input.Percorso!;
            var day = DateOnly.FromDateTime(selected);
            var slot = options.Single(s => s.Id == Input.FasciaOraria);
            try
            {
                var entries = await _calendar.ListAsync(day, day, HttpContext.RequestAborted);
                if (!_calendar.CanBook(day, slot) || CharterCalendar.IsOccupied(entries, id, day, slot))
                    ModelState.AddModelError("Input.Data", "Fascia non più disponibile. Scegli un altro orario o giorno.");
            }
            catch (Exception error) when (error is IOException or UnauthorizedAccessException)
            {
                ModelState.AddModelError("Input.Data", "Calendario non disponibile. Riprova o contattaci su WhatsApp.");
            }
        }
        if (!ModelState.IsValid)
        {
            return Page();
        }

        var resource = Input.TipoEsperienza switch
        {
            "grecia" => "grecia", "grotte" => Input.Percorso!, _ => yacht!.Id
        };
        var request = new CharterEntry(Guid.NewGuid(), resource, DateOnly.FromDateTime(Input.Data!.Value),
            Input.FasciaOraria, Input.Persone, Input.Nome.Trim(), Input.Email.Trim(), Input.Telefono.Trim(),
            false, false, Notes: Input.Note?.Trim(), Reduced: resource == "grecia" ? Input.Ridotti : 0);
        try
        {
            if (await _calendar.RequestAsync(request, HttpContext.RequestAborted))
            {
                Esito = "ok";
                EmailInviata = Input.Email;
                return RedirectToPage();
            }
            ModelState.AddModelError("", "Richiesta già presente o fascia non disponibile. Controlla la data e l’orario.");
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            ModelState.AddModelError("", "Impossibile salvare la richiesta. Riprova o contattaci su WhatsApp.");
        }
        return Page();
    }
}
