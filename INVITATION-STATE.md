# Stato Invitation PRO

## 4 dicembre 2026

- Base remota `ee5a419069fdb4048b19cca1c698b46e900631ad` su `fix/invitation-guest-demo-sharing`. Incluso il successivo commit locale `b5e32f4` per il selettore media da tastiera. Il repository risulta pubblico su GitHub e, prima di questa revisione, non risultavano PR aperte né esecuzioni Actions pubblicate sul ramo.
- Il ramo separa le route ospite dall’editor. Lo studio richiede una sessione WordPress/EDD attiva. `POST /api/share` verifica l’acquisto lato server prima di leggere la richiesta. Una richiesta `premium` non conferisce accesso. I record brevi leggono il piano da Blob. Il parametro `p` dei precedenti link testuali resta una scelta di presentazione compatibile e non accede a media privati, editor o strumenti di esportazione.
- I nuovi inviti partono senza dati dimostrativi. Il cambio di stile o evento conserva i testi e le altre scelte. Rimosse le grafiche segnaposto SVG e le statistiche dimostrative. Il countdown usa Europe/Rome. Dopo l’orario stabilito mostra che oggi è il giorno dell’evento, dal giorno successivo mostra che si è concluso. Al cambio d’ora primaverile gli orari locali inesistenti sono rifiutati per countdown e calendario.
- Busta, sigillo e monogramma restano disponibili. Aggiunti colore sigillo, tre ritmi e riproduzione nell’anteprima compatta. Confermati separazione del QR ospite, galleria in dialogo, mappa su richiesta, audio legato al gesto e download ICS. URL testuali e brevi esistenti mantengono le rispettive route.

## Evoluzione dei link e dei media

Il limite applicativo di 2,7 MB resta attivo. Vercel Blob memorizza oggi i record brevi e i media in un oggetto privato. Mantenere la lettura delle route `/i/:code` e `/invite/:slug` durante ogni transizione. I record esistenti non riportano un proprietario verificato e il possesso del link pubblico non basta per assegnarli a un account.

Per i nuovi inviti, usare una tabella con ID interno, codice pubblico casuale stabile, identificativo WordPress ottenuto da una sessione verificata lato server, versione e stato. Gli aggiornamenti devono filtrare per proprietario e versione in un’unica transazione, con risposta di conflitto sulle modifiche concorrenti. Pubblicazione, revoca e salvataggio bozza sono operazioni distinte. I media vanno associati al proprietario e al record tramite upload firmati a scadenza, con limiti per file, tipo MIME verificato e pulizia dei file orfani. Il destinatario vede solo la versione pubblicata. Una revoca deve disattivare anche i media pubblici. Non adottare automaticamente i vecchi inviti. Determinare separatamente conservazione, esportazione e cancellazione dei dati RSVP prima di raccogliere esigenze alimentari.

Vercel Blob può mantenere i dati binari. Un progetto Supabase separato, se autorizzato, può gestire ownership, revisioni e RSVP con PostgreSQL e RLS. Prima di scegliere, verificare piano commerciale, quote di storage, traffico, costo e credenziali della preview. Non sono stati creati servizi o migrati dati.

## Visibilità GitHub

Prima di passare a privato, verificare che il team Vercel abbia diritto a compilare repository privati, che l’installazione GitHub conservi l’accesso e che collaboratori, Actions, regole di protezione e visibilità degli artefatti rimangano appropriati. Riesaminare il contenuto pubblico già distribuito. Il cambio di visibilità non ritira copie esterne. Dopo approvazione, cambiare la visibilità nelle impostazioni GitHub e verificare una build di anteprima e i link ospite. Il repository è ancora pubblico.

## Collaudo e revisione del 4 dicembre

- PR [#12](https://github.com/pellinidigital-eng/INVITATION-PRO/pull/12) aperta sul ramo esistente. `78ddf13` ha attivato il nuovo workflow GitHub Actions e un deployment Vercel Preview. Le modifiche restano in revisione.
- Build Next con lint e tipi, nove prove Node, confronto Chromium a 320, 360, 390, 430 e 1280 px senza overflow. Verificati apertura con movimento ridotto, assenza del segnaposto SVG, mappa caricata su richiesta e file ICS. A 390 px, axe WCAG A/AA sulla demo indica zero violazioni dopo la correzione del contrasto del link alla mappa.
- Il ramo principale ispezionato non contiene il middleware degli accessi. La configurazione dell’istanza pubblicata rimane da riscontrare. Test su iPhone, Chrome Android reale, Blob Vercel, anteprima WhatsApp reale e workflow WordPress distribuito rimangono condizioni di go-live.
