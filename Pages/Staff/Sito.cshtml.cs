using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using WebAppColax.Services;
namespace WebAppColax.Pages.Staff;

public class SitoModel : PageModel
{
    [TempData] public string? Message {get;set;}
    public IActionResult OnPostMaintenance(bool active)
    {
        AdminSettings.SetMaintenance(active);
        Message = active ? "Manutenzione attiva. Le pagine pubbliche sono sospese." : "Pagine pubbliche di nuovo accessibili.";
        return RedirectToPage();
    }
    public IActionResult OnPostSeo(string key,string? title,string? description,bool hidden)
    {
        if(!AdminSettings.Pages.ContainsKey(key) || title?.Length>100 || description?.Length>300) return BadRequest();
        AdminSettings.Save(AdminSettings.Key(key),new AdminSettings.Meta(title?.Trim()??"",description?.Trim()??"",hidden));
        Message = "Impostazioni salvate per " + AdminSettings.Pages[key];
        return RedirectToPage(new {key});
    }
}
