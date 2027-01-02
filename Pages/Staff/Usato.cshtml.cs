using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using WebAppColax.Services;
namespace WebAppColax.Pages.Staff;

[RequestSizeLimit(9_000_000)]
public class UsatoModel(BarcheService catalog) : PageModel
{
    [TempData] public string? Message {get;set;}
    public Barca? Selected {get;private set;}
    public IEnumerable<Barca> Items {get;private set;}=[];
    public IActionResult OnGet(string? slug,string? q)
    {
        if(slug!=null)
        {
            Selected = slug=="nuova" ? new Barca() : catalog.Trova(slug);
            if(Selected==null) return NotFound();
        }
        else Items=catalog.Dati.Barche.Where(b=>q==null || b.Nome.Contains(q,StringComparison.OrdinalIgnoreCase));
        return Page();
    }

    public IActionResult OnPost(string slug,string name,string? year,string? length,string? price,string? description,
        string? kind,string? engines,bool visible,IFormFile? photo,int cover=-1,int[]? remove=null)
    {
        if(string.IsNullOrWhiteSpace(name) || name.Length>100 || string.IsNullOrWhiteSpace(slug)) return BadRequest();
        string? uploaded=null;
        if(photo!=null)
        {
            using var stream=photo.OpenReadStream();
            if(photo.Length>8_000_000 || stream.ReadByte()!=255 || stream.ReadByte()!=216 || stream.ReadByte()!=255)
            {
                Message="Seleziona un’immagine JPEG fino a 8 MB.";
                return RedirectToPage(new {slug});
            }
            stream.Position=0;
            var folder=Path.Combine(AdminSettings.Root,"media");
            Directory.CreateDirectory(folder);
            var file=Guid.NewGuid().ToString("N")+".jpg";
            using var output=System.IO.File.Create(Path.Combine(folder,file));
            stream.CopyTo(output);
            uploaded="/media/"+file;
        }
        var saved=catalog.Change(data=>{
            Barca? item;
            if(slug=="nuova")
            {
                slug=System.Text.RegularExpressions.Regex.Replace(name.ToLowerInvariant(),"[^a-z0-9]+","-").Trim('-');
                if(slug is "" or "nuova" or "baia-acqua-44" || data.Barche.Any(b=>b.Slug==slug)) slug="barca-"+Guid.NewGuid().ToString("N")[..10];
                item=new Barca{Slug=slug};
                data.Barche.Add(item);
            }
            else item=data.Barche.FirstOrDefault(b=>b.Slug==slug);
            if(item==null) return false;
            item.Nome=name.Trim();item.Anno=year??"";item.Lunghezza=length??"";item.Prezzo=price??"Trattativa riservata";
            item.InVendita=visible;item.Descrizione=description;
            item.Scheda["Tipologia"]=kind??"";item.Scheda["Motori"]=engines??"";
            item.Foto=item.Foto.Select((url,i)=>(url,i)).Where(x=>remove?.Contains(x.i)!=true)
                .OrderByDescending(x=>x.i==cover).Select(x=>x.url).ToList();
            if(uploaded!=null) item.Foto.Add(uploaded);
            return true;
        });
        if(!saved) return NotFound();
        Message=visible?"Annuncio pubblicato nel catalogo.":"Annuncio salvato e nascosto dal catalogo.";
        return RedirectToPage(new {slug});
    }
}
