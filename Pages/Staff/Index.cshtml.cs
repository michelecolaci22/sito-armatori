using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using WebAppColax.Services;

namespace WebAppColax.Pages.Staff;

[Authorize(AuthenticationSchemes = "CharterStaff")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class IndexModel(CharterCalendar calendar, BarcheService boats) : PageModel
{
    public record Shift(string Time, string State);
    public record Service(string Id, string Name, bool Cave, Shift[] Shifts);
    public List<Service> Services { get; } = [];
    public DateOnly Today => calendar.MinDate;
    public DateOnly Last => calendar.MaxDate;
    public DateOnly Day { get; private set; }
    public int Pending { get; private set; }
    public List<CharterEntry> Next { get; private set; } = [];
    public int Bookings { get; private set; }
    public int Blocks { get; private set; }
    public int Listings => boats.InVendita.Count();
    public bool Unavailable { get; private set; }

    public async Task OnGetAsync(DateOnly? date, CancellationToken ct)
    {
        Day = date is { } d && d >= Today && d <= Last ? d : Today;
        try
        {
            var entries = await calendar.ListAsync(Day, Day, ct);
            var requests = await calendar.RequestsAsync(ct);
            Pending = requests.Count(e => e.Status == "In attesa");
            Next = requests.Where(e => e.Status=="Confermata" && e.Date >= Day)
                .OrderBy(e=>e.Date).ThenBy(e=>CalendarResources.SlotsFor(e.Yacht).FirstOrDefault(s=>s.Id==e.Slot)?.Start)
                .Take(4).ToList();
            Blocks = entries.Count(e => e.Name == null);
            Bookings = entries.Count - Blocks;
            foreach (var (id, name) in CalendarResources.Names)
            {
                var cave = CalendarResources.Caves.Contains(id);
                var slots = CalendarResources.SlotsFor(id);
                // A full-day charter occupies both half days.
                var shifts = slots.Take(cave ? slots.Count : 2).Select(slot =>
                    new Shift(slot.Time, CharterCalendar.IsOccupied(entries, id, Day, slot)
                        ? "Occupata" : calendar.CanBook(Day, slot) ? "Libera" : "Trascorsa")).ToArray();
                Services.Add(new Service(id, name, cave, shifts));
            }
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or System.Text.Json.JsonException)
        {
            Unavailable = true;
        }
    }
}
