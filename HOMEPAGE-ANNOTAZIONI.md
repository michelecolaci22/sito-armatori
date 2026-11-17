# Annotazioni homepage — revisione del 17 novembre
Base: 77132dc, versione mostrata prima delle annotazioni.

1. Menu: testo più grande, barra più sottile, sostituire Parliamone con Contatti e un pulsante più leggero.
2. Hero: recuperare stile e colori precedenti (dal mare in corsivo color sabbia, accento corallo).
3. Slideshow: eliminare pausa e indicatori visibili; conservare rotazione automatica e reduced motion.
4. Entrambi i link Esperienze devono allineare l’inizio della sezione appena sotto header, senza doppio offset.
5. Zoom immagini su tutti tre i servizi; migliorare i due più piccoli conservando charter principale.
6. Alleggerire palette generale, specialmente shop barche: niente grande fondo scuro.
7. Rimuovere il blocco fotografico La costa cambia dal footer.

Diagnosi ancoraggio: misura browser prima della correzione headerBottom62, sectionTop172, gap110 (FAIL, atteso12±8). Si sommano scroll-padding html82 e scroll-margin sezione90. Correzione: un solo offset html --hh+12, margin0 sulla sezione.

## Verifica dopo la correzione
Browser: gap desktop12px e mobile12.24px (PASS, atteso12±8); header56px, voci15.36px a desktop; menu compatto a800px; mobile390px senza debordamento. Assenti controlli slideshow e blocco costa dal DOM. Build0 errori/0avvisi, node --check e detector ([]) superati.

## Standards
Revisione indipendente: aggiornati i documenti che contraddicevano le annotazioni, eliminati i selettori dei controlli e del blocco rimossi, azzerati i margini nel foglio dei servizi. Risolto il rischio di wrapping del menu con breakpoint960px. Nessuna violazione materiale residua segnalata.

## Spec
Revisione indipendente: tutte sette le richieste implementate; nessuna richiesta mancante o estensione di ambito riscontrata. Il rischio tablet segnalato è stato verificato e corretto.
