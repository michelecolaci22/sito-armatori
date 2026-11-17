# Composizione homepage — 17 novembre 2026

Merge di `feat/charter-elegant-frontend` in `redesign/armatori-completo`, preceduto dal salvataggio delle modifiche locali del redesign. Il branch `sito-by-sites` non partecipa alla composizione.

Le preferenze confermate il 16 novembre guidano la homepage: header e hero dal redesign; disposizione servizi, shop usato, mosaico fotografico, recensioni compatte e struttura footer dal charter. Il 17 novembre l’utente ha confermato di integrare il racconto della costa nel footer.

Il sistema visivo esistente in DESIGN.md rimane il riferimento: la composizione aggiunge partial e fogli CSS circoscritti, senza sostituire la direzione del progetto. La revisione finale usa screenshot desktop e mobile e controllo indipendente. Foto preesistenti in wwwroot/img, nessun raster creato o sostituito.

Avvio locale: `dotnet run --urls http://localhost:5083`. I moduli mantengono la richiesta soggetta a conferma e richiedono SMTP configurato. Durante QA nessun messaggio viene inviato.

## Verifiche della composizione
- Build .NET: zero errori e zero avvisi.
- Sintassi wwwroot/js/site.js e git diff --check: superati.
- Nove route principali HTTP 200: homepage, charter, Grecia, catalogo, dettaglio AWAVE, prenota, contatti, privacy, termini.
- Browser: desktop1440 e smartphone390; menu, slideshow/pausa, recensioni, cambio esperienza e preventivo verificati. Nessun invio reale.
- Nessun overflow orizzontale su homepage, catalogo, contatti e prenotazioni alla larghezza smartphone verificata.
- Revisione indipendente: finding contrasto hero mobile risolto, verdetto ship per la correzione. Foto della homepage tutte caricate nell’ultima verifica.
- DESIGN.md conservato perché la composizione estende la direzione esistente. Rimangono le differenze documentate: servizi asimmetrici, mosaico gallery e racconto nel footer.
