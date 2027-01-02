using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using WebAppColax.Services;
namespace WebAppColax.Pages.Staff;
public class FlottaModel(CharterCalendar calendar):PageModel
{
    [TempData] public string? Message {get;set;}
    public async Task<IActionResult> OnPostAsync(string id,string name,string port,int guests,int cabins,int berths,CancellationToken ct)
    {
        var yacht=CharterFleet.Yachts.SingleOrDefault(b=>b.Id==id);
        if(!ModelState.IsValid || yacht==null || string.IsNullOrWhiteSpace(name) || name.Length>70 ||
            string.IsNullOrWhiteSpace(port) || port.Length>45 || guests is <1 or >20 || cabins is <0 or >20 || berths is <0 or >20)
            return BadRequest();
        if((await calendar.RequestsAsync(ct)).Any(e=>e.Yacht==id && e.Date>=calendar.MinDate &&
             e.Status is "In attesa" or "Confermata" && e.Guests>guests))
            Message="La capienza è inferiore al numero di ospiti di una richiesta già registrata.";
        else
        {
            CharterFleet.Update(yacht with { Name=name.Trim(),Port=port.Trim(),Guests=guests,Cabins=cabins,Berths=berths });
            Message="Scheda yacht aggiornata.";
        }
        return RedirectToPage();
    }
}
