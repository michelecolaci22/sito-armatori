namespace WebAppColax.Services;

public static class CalendarResources
{
    public static readonly string[] Caves = ["grotte-adriatico", "grotte-ionio", "grotte-doppio"];
    private static readonly CharterFleet.Slot[] SingleCoast = Departures(90);
    private static readonly CharterFleet.Slot[] BothCoasts = Departures(180);

    private static CharterFleet.Slot[] Departures(int minutes) =>
        Enumerable.Range(0, 540 / minutes).Select(i =>
        {
            var start = new TimeOnly(9, 0).AddMinutes(i * minutes);
            var end = start.AddMinutes(minutes);
            var time = FormattableString.Invariant($"{start:HH:mm} – {end:HH:mm}");
            return new CharterFleet.Slot($"{minutes}-{start:HHmm}", time, time, start, end, "");
        }).ToArray();

    public static IReadOnlyList<CharterFleet.Slot> SlotsFor(string resource) =>
        resource == "grecia" ? [new CharterFleet.Slot("fullday","Giornata","09:00 – 19:00",new(9,0),new(19,0),"")] :
        resource == Caves[2] ? BothCoasts : Caves.Contains(resource) ? SingleCoast : CharterFleet.Slots;

    // Keep existing morning and afternoon blocks effective after moving to exact departures.
    public static string RateBand(CharterFleet.Slot slot) =>
        slot.Start.Hour < 13 ? "mattina" : "pomeriggio";

    public static IReadOnlyDictionary<string,string> Names =>
        CharterFleet.Yachts.Select(y => (y.Id, y.Name))
            .Concat(new[] {
                ("grecia", "Tour in Grecia"),
                (Caves[0], "Grotte · Adriatico (1 h 30 min)"),
                (Caves[1], "Grotte · Ionio (1 h 30 min)"),
                (Caves[2], "Grotte · Due versanti (3 ore)")
            }).ToDictionary(x => x.Item1, x => x.Item2);
}
