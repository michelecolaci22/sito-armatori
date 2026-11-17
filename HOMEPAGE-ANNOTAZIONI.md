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
