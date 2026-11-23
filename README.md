# Armatori Salentini

Sito web ASP.NET Core Razor Pages per le esperienze in barca e il catalogo di imbarcazioni usate di Armatori Salentini.

## Avvio locale

È richiesto il .NET SDK indicato in `WebAppColax.csproj`.

```powershell
dotnet run --urls http://localhost:5174
```

## Moduli di contatto e prenotazione

Il modulo contatti e la pagina `/Prenota` inviano richieste via SMTP. Il charter diretto su `/charter-yacht` usa il calendario descritto qui sotto.

Configura questi valori come variabili d'ambiente nell'ambiente di esecuzione, senza inserirli nel repository:

| Variabile | Obbligatoria | Descrizione |
| --- | --- | --- |
| `Contatti__SmtpHost` | Sì | Host del server SMTP |
| `Contatti__SmtpPort` | Sì | Porta SMTP, ad esempio `587` |
| `Contatti__EnableSsl` | No | `true` per TLS (impostazione predefinita) |
| `Contatti__SmtpUser` | No | Utente SMTP; impostarlo insieme alla password |
| `Contatti__SmtpPassword` | No | Password SMTP; impostarla insieme all'utente |
| `Contatti__From` | Sì | Indirizzo mittente autorizzato dal provider |
| `Contatti__To` | Sì | Casella che riceve le richieste |

Se la configurazione manca, i moduli mostrano i contatti telefonici e email alternativi e non dichiarano la richiesta inviata.

## Calendario e prenotazioni charter

Configura le variabili d’ambiente dell’applicazione.

| Variabile | Descrizione |
| --- | --- |
| `CharterCalendar__Path` | Percorso del file JSON su un volume persistente, fuori dalla directory pubblica. In locale il valore predefinito è `.charter-data/calendar.json`. |
| `CharterCalendar__AdminPassword` | Password dell’area riservata. Impostala nel gestore di segreti dell’hosting. |
| `CharterCalendar__Enabled` | Lascia disattiva la prenotazione pubblica mentre inserisci le occupazioni già confermate. Imposta `true` quando il calendario è pronto. |

Da `/Staff/Charter` lo staff può consultare le prenotazioni, registrare occupazioni manuali e liberare fasce. Il calendario parte vuoto. Il sito usa l’ora di Santa Maria di Leuca e registra prenotazioni fino a 365 giorni in avanti. Conserva una copia di backup del file e usa lo stesso percorso persistente per le istanze dell’applicazione sullo stesso host.

Al termine della prenotazione il sito mostra un riferimento e occupa la fascia. Catering e champagne vengono registrati come preferenze. Il flusso non incassa pagamenti e non invia conferme via email.
