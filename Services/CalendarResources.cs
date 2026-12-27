namespace WebAppColax.Services;

public static class CalendarResources
{
    public static readonly string[] Caves = ["grotte-adriatico", "grotte-ionio", "grotte-doppio"];
    public static readonly IReadOnlyDictionary<string,string> Names =
        CharterFleet.Yachts.Select(y => (y.Id, y.Name))
            .Concat(new[] {
                (Caves[0], "Grotte · Adriatico (1 h 30 min)"),
                (Caves[1], "Grotte · Ionio (1 h 30 min)"),
                (Caves[2], "Grotte · Due versanti (3 ore)")
            }).ToDictionary(x => x.Item1, x => x.Item2);
}
