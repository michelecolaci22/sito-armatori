using System.Text.Json;
namespace WebAppColax.Services;

public static class AdminSettings
{
    public static string Root { get; set; } = ".charter-data";
    public static bool Maintenance => File.Exists(Path.Combine(Root, "maintenance.flag"));
    public static void SetMaintenance(bool active)
    {
        Directory.CreateDirectory(Root);
        var path = Path.Combine(Root, "maintenance.flag");
        if (active) File.WriteAllText(path, "on");
        else File.Delete(path);
    }

    public record Meta(string Title, string Description, bool Hidden);
    public static readonly Dictionary<string,string> Pages = new()
    {
        ["/Index"]="Homepage", ["/Tour/Charter"]="Charter yacht", ["/Tour/Grotte"]="Grotte di Leuca",
        ["/Tour/Grecia"]="Tour Grecia", ["/Prenota"]="Prenota", ["/BarcheUsate/Index"]="Shop usato", ["/Contatti"]="Contatti"
    };
    public static Meta? Get(string page) => Pages.ContainsKey(page) ? Read<Meta>(Key(page)) : null;
    public static string Key(string page) => "seo-" + page.Replace('/', '-') + ".json";
    public static T? Read<T>(string file) where T:class
    {
        var path = Path.Combine(Root,file);
        return File.Exists(path) ? JsonSerializer.Deserialize<T>(File.ReadAllText(path)) : null;
    }
    public static void Save<T>(string file,T value)
    {
        Directory.CreateDirectory(Root);
        var path = Path.Combine(Root,file);
        var temp = path + Guid.NewGuid().ToString("N");
        try { File.WriteAllText(temp,JsonSerializer.Serialize(value)); File.Move(temp,path,true); }
        finally { File.Delete(temp); }
    }
}
