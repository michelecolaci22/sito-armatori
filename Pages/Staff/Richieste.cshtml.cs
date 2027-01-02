using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using WebAppColax.Services;

namespace WebAppColax.Pages.Staff;
public class RichiesteModel(CharterCalendar calendar) : PageModel
{
    [TempData] public string? Message { get; set; }
    public List<CharterEntry> Items { get; private set; } = [];
    public async Task OnGetAsync(string? stato, CancellationToken ct)
    {
        Items = await calendar.RequestsAsync(ct);
        if (!string.IsNullOrEmpty(stato)) Items.RemoveAll(e => e.Status != stato);
    }
    public async Task<IActionResult> OnPostAsync(Guid id, string status, int price, CancellationToken ct)
    {
        Message = await calendar.DecideAsync(id,status,price,ct)
            ? "Prenotazione aggiornata. Comunica l’esito al cliente."
            : "Operazione non riuscita. Controlla stato, prezzo e disponibilità della fascia.";
        return RedirectToPage();
    }
}
