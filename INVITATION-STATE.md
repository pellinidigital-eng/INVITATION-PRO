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

## 4 dicembre 2026 — Revisione grafica dopo il collaudo iPhone

- Ripartenza dalla PR [#12](https://github.com/pellinidigital-eng/INVITATION-PRO/pull/12) a `a53ad88`. Il nuovo invito usa il fondo carta, la doppia bordatura e una tipografia coordinata con il cartoncino della busta. La presentazione ospite integra data, luogo, abbigliamento e countdown, con calendario accanto alla data, luogo unico, mappa su richiesta, ringraziamento e firma. La busta verticale e i tre ritmi restano disponibili. Il sigillo ha bordo asimmetrico, texture e rilievo, l’ingresso nell’invito avviene in sovrapposizione con movimento ridotto rispettato.
- `lib/guest-design.ts` distingue otto tipi di evento e il gender reveal associato al template `mongolfiera-rosa-celeste`. I 33 template, le illustrazioni e i font preesistenti restano disponibili. Il font coordinato è una scelta aggiuntiva e rispetta la selezione esplicita salvata.
- Demo carta `/demo/mario-giulia` e demo con foto `/demo/mario-giulia-foto`. `public/demo/villa-garden.webp` e `villa-detail.webp` sono immagini fotorealistiche originali generate per l’esempio fittizio, senza fotografie di terzi o persone ritratte. Le immagini non sono usate negli inviti reali o nelle bozze degli organizzatori.
- Il countdown visualizza l’ora locale dell’evento in Europe/Rome, mantenendo lo stesso fuso per ICS. Nessuna modifica ad acquisti, sessioni o dati di produzione.
- Verifiche locali della revisione: build, lint e TypeScript, 10 test Node, regressione Studio/EDD con acquisto fittizio, entrambe le demo a 320/360/390/430/1280 px senza overflow. A 390 px axe WCAG A/AA sulle due demo. Controllato il countdown delle 17:30 italiane con browser impostati a Los Angeles e Tokyo. Aggiornamento della PR di revisione esistente, senza pubblicazione in produzione.

## 4 dicembre 2026 — Apertura a tutto schermo e recupero dopo il blocco su iPhone

- Base `ac90c3904c77c615ffaa4fe1b64666be11b0c7e4` della PR #12. Sulla build precedente, con fotogrammi sospesi dopo l’attivazione, il tocco sul sigillo mostrava il comando di salto ma l’invito restava chiuso oltre il tempo previsto. Il codice attendeva `onAnimationComplete` di Framer Motion. Il comportamento sul dispositivo segnalato non è riprodotto direttamente dal Cloud. La nuova apertura usa un pulsante nativo a piena superficie su un livello separato e una scadenza indipendente da CSS e Framer, anche dopo ritorno alla scheda. Decorazioni e sigillo non intercettano il tocco.
- `components/CeremonyEnvelope.tsx` e `app/globals.css` rendono a schermo intero busta, Save the date e nomi, usando altezza dinamica e safe area. Rilievi della busta conservati. Nuova texture originale del sigillo generata per il progetto, colorabile con monogramma da una a tre lettere, memorizzato anche nei link. Variante decorativa per ogni famiglia di eventi. Restano salto, movimento ridotto e tre ritmi. L’invito interno riappare sulla carta già approvata, con un ingresso CSS che non blocca accesso e focus.
- Build locale, lint, tipi e 11 test Node superati. Test Chromium mobile su tocco del sigillo e della busta, dimensioni viewport, tastiera, salto, precedenza reduced-motion e fine automatica con animazioni in pausa. Acquisite quattro schermate e una registrazione di fotogrammi Chromium. Download del Playwright WebKit in Cloud negato dal proxy. La CI aggiunge il collaudo con Chromium e WebKit. Il browser integrato di WhatsApp e Safari su iPhone fisico restano verifiche di dispositivo. Nessun merge o rilascio in produzione.
