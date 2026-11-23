namespace WebAppColax.Services;

public static class CharterFleet
{
    public static IReadOnlyList<Yacht> Yachts { get; } =
    [
        new("awave", "Awave 48 Luxury Open", "barca-01.jpg", "15 m", 10, "2 cabine", 900, 950, 1500,
            "Prendisole a prua e a poppa, plancetta idraulica, stereo Fusion con Bluetooth, bagno con box doccia e cabina relax. A bordo ci sono marinaio, prosecco, doccetta calda e fredda, teli mare e attrezzatura da snorkeling."),
        new("baia", "Baia 44 Sport Cruiser", "barca-02.jpg", "14 m", 10, "Hard-top", 750, 800, 1300,
            "Open sportivo con hard-top apribile, pozzetto con divano semicircolare, due cabine matrimoniali e cucina per il pranzo a bordo."),
        new("cayman", "Cayman 400 Walkaround", "barca-04.jpg", "12,5 m", 8, "T-top in carbonio", 600, 650, 1050,
            "Walkaround con passavanti sicuri, T-top in carbonio, dinette esterna, bar e doppio frigo."),
        new("dc11", "DC 11 Flybridge Classic", "barca-03.jpg", "12 m", 10, "Flybridge panoramico", 500, 550, 850,
            "Flybridge spazioso e stabile, pensato anche per le famiglie. Il secondo ponte di comando è ombreggiato e offre una vista a 360 gradi sul mare.")
    ];

    public static IReadOnlyList<Slot> Slots { get; } =
    [
        new("mattina", "Mattina", "10:00 – 14:00", new(10, 0), new(14, 0), "Il primo bagno della giornata e un aperitivo salentino a bordo."),
        new("pomeriggio", "Pomeriggio", "14:30 – 18:30", new(14, 30), new(18, 30), "Soste per il bagno e un calice di bollicine durante la navigazione."),
        new("fullday", "Giornata intera", "10:00 – 18:00", new(10, 0), new(18, 0), "Otto ore per esplorare entrambi i versanti, con tempo per soste e pranzo.")
    ];

    public sealed record Yacht(string Id, string Name, string Photo, string Length, int Guests, string Feature,
        int Morning, int Afternoon, int FullDay, string Description)
    {
        public int PriceFor(Slot slot) => slot.Id switch
        {
            "mattina" => Morning,
            "pomeriggio" => Afternoon,
            "fullday" => FullDay,
            _ => throw new ArgumentOutOfRangeException(nameof(slot))
        };
    }

    public sealed record Slot(string Id, string Label, string Time, TimeOnly Start, TimeOnly End, string Description)
    {
        public bool Overlaps(Slot other) => Start < other.End && other.Start < End;
    }
}
