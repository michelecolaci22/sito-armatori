using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using WebAppColax.Services;

namespace WebAppColax.Pages.Tour;

public class GrotteModel : PageModel
{
    public IActionResult OnGetCalendar(string tour)
    {
        if (!CalendarResources.Caves.Contains(tour)) return NotFound();
        Response.Headers.CacheControl = "no-store";
        return Partial("_CaveCalendar", tour);
    }
}
