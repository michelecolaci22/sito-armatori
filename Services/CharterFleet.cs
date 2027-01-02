namespace WebAppColax.Services;

public static class CharterFleet
{
    private static readonly Yacht[] Original =
    [
        new("rizzardi", "Rizzardi 45 Incredible", "Leuca", 10, 3, 6, 500,
            ["rizzardi2.jpg","rizzardi0.png","rizzardi1.jpg","rizzardi3.jpg","rizzardi4.jpg","rizzardi5.jpg"]),
        new("pershing", "Pershing 46", "Leuca", 10, 3, 6, 500,
            ["pershing0.jpg","pershing1.jpg","pershing2.jpg","pershing3.jpg","pershing4.png"]),
        new("mano", "Manò Marine 38,50", "Gallipoli", 8, 3, 6, 400,
            ["mano0.jpg","mano1.jpg","mano2.png","mano3.png","mano4.png"]),
        new("aprea", "Aprea 32", "Leuca", 8, 2, 4, 400, ["aprea0.jpg","aprea1.jpg"]),
        new("vz68", "VZ 68", "Leuca", 12, 4, 8, null, ["vz681.jpg","vz680.png"])
    ];

    private static readonly object Gate = new();
    public static IReadOnlyList<Yacht> Yachts => AdminSettings.Read<Yacht[]>("fleet.json") ?? Original;
    public static void Update(Yacht item)
    {
        lock (Gate) AdminSettings.Save("fleet.json", Yachts.Select(y => y.Id == item.Id ? item : y).ToArray());
    }

    // Listino Armatori Salentini ITA - ENG 2026, pagine 15, 17, 19, 21 e 22.
    // Le tariffe configurate per uno specifico anno e mese hanno la precedenza.
    public static MonthlyRates? SeasonalRates(string id, int month)
    {
        if (month is < 5 or > 10) return null;
        static MonthlyRates Day(int half, int full) => new(half, half, full);
        return (id, month) switch
        {
            ("rizzardi" or "pershing", 7) => Day(1800, 2500),
            ("rizzardi" or "pershing", 8) => Day(2300, 3000),
            ("rizzardi" or "pershing", _) => Day(1500, 2000),
            ("mano", 7) => Day(700, 1300),
            ("mano", 8) => Day(1000, 1800),
            ("mano", _) => Day(500, 800),
            ("aprea", 7) => Day(700, 1200),
            ("aprea", 8) => Day(1000, 1500),
            ("aprea", _) => Day(500, 1000),
            _ => null
        };
    }

    public static IReadOnlyList<Slot> Slots { get; } =
    [
        new("mattina", "Mattina", "10:00 – 14:00", new(10, 0), new(14, 0), "Il primo bagno della giornata e un aperitivo salentino a bordo."),
        new("pomeriggio", "Pomeriggio", "14:30 – 18:30", new(14, 30), new(18, 30), "Soste per il bagno e un calice di bollicine durante la navigazione."),
        new("fullday", "Giornata intera", "10:00 – 18:00", new(10, 0), new(18, 0), "Otto ore per esplorare entrambi i versanti, con tempo per soste e pranzo.")
    ];

    public sealed record Yacht(string Id, string Name, string Port, int Guests, int Cabins, int Berths,
        int? FuelExtra, string[] Photos)
    {
        // Use the same exterior shot in the fleet selector and both galleries.
        public string[] Gallery { get; } = Photos.OrderBy(file =>
            file is "rizzardi1.jpg" or "aprea1.jpg" or "mano1.jpg" ? 0 : 1).ToArray();

        public string Description => $"Partenza da {Port} · {Cabins} cabine · {Berths} posti letto. " +
            (FuelExtra is int cost ? $"Per la giornata fino a Castro e Porto Miggiano, aggiungi {cost} € di carburante alla tariffa giornaliera. Itinerario su richiesta."
                : "Preventivo personalizzato su richiesta.");
    }

    public sealed record Slot(string Id, string Label, string Time, TimeOnly Start, TimeOnly End, string Description)
    {
        public bool Overlaps(Slot other) => Start < other.End && other.Start < End;
    }
}
