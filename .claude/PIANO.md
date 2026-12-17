# Quiz biblico — piano del progetto

Un sito per conoscere la Bibbia giocando: una sezione per ognuno dei 66 libri, con scheda introduttiva, quiz di comprensione e domanda di riflessione.
Nato per Jarod e Monica, pensato per aprirsi poi a tante altre persone.

- **Cartella del progetto:** Desktop\quiz-biblico. È un repository git (ramo `main`) collegato a GitHub.
- **Sito su Claude (privato):** https://claude.ai/artifact/Qr6XSmJRrN76oSLvjb3pJJ
- **Pubblicazione online:** GitHub + Vercel. La procedura è nella pagina Notion «Mettere online il Quiz biblico con Vercel».
- **Questa cartella serve solo al Quiz biblico.** Altri argomenti (università, lavoro, Excel…) non vanno qui.

---

## 1. Decisioni prese

### Tecnica
- **Sito statico** in HTML, CSS e JavaScript puro, senza framework e senza build: si apre e si pubblica così com'è.
- **Struttura** (ogni file ha un solo compito):
  - `index.html` contiene solo la struttura della pagina;
  - `css/style.css` contiene tutto lo stile;
  - `data/sezioni.js` contiene le 9 sezioni (colore, testamento) e l'ordine dei 2 Testamenti; i nomi stanno nei file di lingua;
  - `lang/it.js`, `fr.js`, `en.js`, `es.js`, `ar.js` contengono tutti i testi dell'interfaccia per ciascuna lingua: testi fissi, incoraggiamenti, traguardi, sezioni, Testamenti e nomi dei libri;
  - `js/i18n.js` sceglie la lingua, inserisce i valori nei testi (`{nome}`, `{n}`), gestisce i plurali e scrive le date nella lingua scelta;
  - `data/antico-testamento.js` e `data/nuovo-testamento.js` contengono i libri, completi di scheda, domande e riflessione;
  - `js/core.js` contiene la logica del quiz (quiz, risposte, punteggi, traguardi, versetti): solo funzioni sui dati, senza pagina e senza salvataggio;
  - `js/storage.js` gestisce il salvataggio sul dispositivo e converte i dati delle versioni precedenti;
  - `js/app.js` contiene l'interfaccia: disegna le schermate e risponde ai clic, usando i due file sopra;
  - `tests/` contiene i test (vedi la sezione 4);
  - `vercel.json` configura Vercel (sito statico senza build) e aggiunge le intestazioni di sicurezza; `.vercelignore` esclude test e documenti dal sito online.
- **Content-Security-Policy:** sono permessi solo script del sito stesso, stili del sito e di Google Fonts, e font da fonts.gstatic.com. Se si aggiunge una risorsa esterna o uno `<script>` inline, bisogna aggiornare `vercel.json`, altrimenti online viene bloccata.
- **Ordine di caricamento:** lingue → sezioni → libri → core → storage → i18n → app.
- **Lingue:**
  - sono 5: italiano (lingua di partenza e di riserva), francese, inglese, spagnolo e arabo;
  - alla prima visita si usa la lingua del browser, se il sito la conosce, altrimenti l'italiano; poi si cambia dal menu nella pagina del nome o in alto nella home, e la scelta viene ricordata;
  - l'arabo imposta `dir="rtl"`: per questo il CSS usa proprietà «logiche» (`padding-inline`, `border-inline-start`, `text-align: start`) invece di left e right;
  - nei testi, i valori si scrivono tra graffe (`{nome}`, `{n}`); i plurali hanno una forma per ogni categoria della lingua (in arabo sono sei);
  - **schede, domande e riflessioni dei libri restano per ora in italiano** e sono marcate `lang="it"`; nelle altre lingue una nota lo dice. Tradurle è la proposta 3.7 di `PROPOSTE.md`;
  - le date delle riflessioni si salvano come `2026-12-17` e si mostrano nella lingua scelta; quelle salvate prima restano scritte come erano;
  - per aggiungere un testo serve la stessa chiave in tutti i file di `lang/`, altrimenti i test falliscono.
- **Formato di un libro:**
  - `id`, `nome`, `sezione`, `capitoli`;
  - `autore`, `epoca`, `tema`, `sintesi`, `versetto`; il versetto finisce con il riferimento tra parentesi, es. `(Gio 4,2)`;
  - `domande`: 10 oggetti `{testo, giusta, sbagliate: [3], rif}`; le opzioni vengono mescolate quando si gioca;
  - `riflessione`: `{domanda, spunti: [...]}`.
- **Il blocco dentro `concat(...)` dei file dei libri deve restare JSON valido** (doppi apici, niente virgole finali).
- **Clic gestiti con `data-azione`:** ogni pulsante dichiara la sua azione e `app.js` ha una tabella `AZIONI`. Niente gestori sparsi.
- **Salvataggio solo sul dispositivo** (localStorage). Le chiavi restano quelle delle prime versioni, così nessuno perde i dati:
  - `qb-name` per il nome;
  - `qb-best` per i punteggi, nel formato `{libro: [giuste, totale]}`; i vecchi `qb-progress` vengono convertiti;
  - `qb-riflessioni`, nel formato `{libro: {testo, data}}`; il vecchio formato `{t, d}` viene convertito;
  - `qb-errori`, nel formato `"libro:indice"`;
  - `qb-versetti`;
  - `qb-flag`;
  - `qb-traguardi`;
  - `qb-lingua`, con il codice della lingua scelta (`it`, `fr`, `en`, `es`, `ar`).
- **Navigazione con #hash:** `#giona`, `#misto`, `#errori`, `#diario`.

### Contenuti
- **66 libri del canone comune a tutte le Bibbie cristiane.** I deuterocanonici per ora non sono inclusi (scelta dell'utente).
- **Numerazione e nomi della Bibbia CEI.** Giona si abbrevia «Gio».
- **10 domande per libro** (660 in tutto). Devono verificare se il libro è stato *capito*, non solo i dettagli.
- **Ogni libro finisce con una domanda aperta profonda.** Non riceve un voto e resta salvata nel diario.

### Esperienza
- **Punteggio personale, non condiviso** (per il momento).
- **Pagina iniziale con il nome:** chi gioca viene chiamato e incoraggiato per nome.
- **Frasi neutre rispetto al genere:** «Ben fatto, Monica!», non «Bravo/Brava».
- **Stile:**
  - colori: vino `#6b1834` e oro `#e9b44c`; ogni sezione della Bibbia ha il suo colore;
  - font: Fraunces e Source Sans 3;
  - libri disegnati come dorsi su uno scaffale;
  - tema chiaro e scuro automatico.

---

## 2. Già fatto

| Data | Modifica |
|---|---|
| 10/12/2026 | Prima versione: scaffale con 66 libri, 5 domande per libro, quiz misto, punteggio migliore |
| 16/12/2026 | Pagina con il nome, scheda di ogni libro, 10 domande per libro, domanda aperta, diario «Le mie riflessioni» |
| 16/12/2026 | Versetto del giorno, 15 traguardi, ripasso degli errori, gioco «memorizza il versetto» |
| 16/12/2026 | Il traguardo «Si impara dagli errori» si può toccare e apre il ripasso |
| 17/12/2026 | Lavoro spostato in Desktop\quiz-biblico; creati questo piano e `launch.json` |
| 17/12/2026 | Riordino «clean code»: un solo formato per i libri (scheda e 10 domande insieme), codice diviso in `css/`, `data/` e `js/`, doppioni e vecchi file tolti, clic gestiti con `data-azione`; 49 test automatici in `tests/` (logica, salvataggio, contenuti). I test hanno trovato e fatto correggere un difetto: un traguardo di sezione risultava raggiunto se la sezione non aveva libri. Proposte di miglioramento in `PROPOSTE.md` |
| 17/12/2026 | `vercel.json`: sito statico senza build, indirizzi puliti, intestazioni di sicurezza (CSP, nosniff, anti-iframe), provate in locale |
| 17/12/2026 | Scelta della lingua: interfaccia in italiano, francese, inglese, spagnolo e arabo (da destra a sinistra), con i nomi dei 66 libri tradotti. Schede e domande restano in italiano, con una nota. 20 test nuovi (69 in tutto) |

---

## 3. Modifiche da portare

### Subito
- [x] **Riordinare la cartella:** tutto il sito è nella radice, senza doppioni (17/12/2026).
- [x] **Togliere dalla cartella i file estranei al sito:** i due file Excel sono stati spostati nel Cestino (17/12/2026).
- [ ] **Caricare la versione attuale su GitHub**, così Vercel aggiorna il sito.

Altre proposte, soprattutto tecniche, sono in `PROPOSTE.md`.

### Idee medie
- [ ] **Percorso guidato** per chi comincia, con un «prossimo passo» consigliato (es. Genesi → Esodo → Marco → Atti → Romani).
- [ ] **Sfida a due sullo stesso telefono:** stesse domande, a turno, con un vincitore alla fine.
- [ ] **Linea del tempo:** i libri in ordine storico, da Abramo a Paolo.
- [ ] **Quiz sui personaggi:** Davide, Ester, Pietro, Maria…

### Idee per dopo
- [ ] **Classifica condivisa e gruppo** per vedere i punteggi e condividere le riflessioni. Serve un database e va deciso cosa rendere visibile.
- [ ] **Uso senza internet:** il sito si installa sul telefono come un'app (PWA).
- [ ] Forse i **libri deuterocanonici**, da decidere.

### Da controllare
- [ ] Far rileggere schede e domande nuove a Jarod e Monica, e correggere ciò che non convince.

---

## 4. Come lavorare sul progetto
- **Provare in locale:** avviare il server «quiz» di `.claude/launch.json`, che usa `python -m http.server`, e aprire http://localhost:8765.
- **Eseguire i test**, dalla cartella del progetto:
  ```powershell
  powershell -ExecutionPolicy Bypass -File tests\esegui-test.ps1
  ```
  Lo script apre `tests/index.html` in Edge senza finestra e stampa il rapporto. Deve finire con «falliti: 0». In alternativa si può aprire `tests/index.html` direttamente nel browser.
- **Cosa controllano i test:**
  - `core.test.js` controlla la logica, con piccoli libri di prova;
  - `storage.test.js` controlla il salvataggio e la conversione dei vecchi dati, con un archivio finto;
  - `dati.test.js` controlla i contenuti veri: 66 libri, schede complete, 10 domande ben fatte, riflessioni;
  - `i18n.test.js` controlla scelta della lingua, testi, plurali (anche arabi), riserva in italiano e date;
  - `lingue.test.js` controlla i file di `lang/`: stesse chiavi e stessi segnaposto dell'italiano, tutti i plurali necessari, i nomi dei 66 libri, l'arabo da destra a sinistra.
- **Regole di pulizia del codice:**
  - ogni funzione nuova di `core.js` ha il suo test;
  - niente codice commentato né funzioni non usate;
  - nomi in italiano e chiari;
  - testi per l'utente solo nei file di `lang/` (mai scritti dentro `app.js` o `index.html`), logica in `core.js`;
  - ogni valore scritto dall'utente passa da `esc()` prima di finire nella pagina.
- **Dopo ogni modifica:**
  1. eseguire i test;
  2. provare il sito in locale;
  3. aggiornare il sito su Claude;
  4. caricare su GitHub.
- **Tenere aggiornato questo file:** aggiungere una riga a «Già fatto» e spuntare le voci completate.
