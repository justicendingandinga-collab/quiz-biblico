# Proposte di miglioramento — Quiz biblico

Proposte per il progetto com'è oggi (17/12/2026), dopo il riordino del codice e l'aggiunta dei test.
Per ognuna: **perché serve**, **cosa fare** e **quanto lavoro richiede** (piccolo, medio, grande).

Le idee di gioco già decise (percorso guidato, sfida a due, linea del tempo, personaggi, classifica condivisa) sono in `.claude/PIANO.md`. Qui ci sono soprattutto le proposte nuove.

---

## Priorità consigliata

| # | Proposta | Area | Lavoro | Perché ora |
|---|---|---|---|---|
| 1 | Un identificativo fisso per ogni domanda | Manutenzione | Piccolo | Protegge gli errori salvati quando si correggono le domande |
| 2 | Esportare e importare i propri dati | Utenti | Piccolo | Cambiando telefono oggi si perdono punteggi e riflessioni |
| 3 | Test automatici a ogni caricamento su GitHub | Qualità | Piccolo | Un errore non arriva più online |
| 4 | Font salvati nel progetto (non da Google) | Privacy | Piccolo | Rispetto del GDPR e sito più veloce |
| 5 | Pulsante «Segnala un errore» | Contenuti | Piccolo | 660 domande scritte velocemente vanno riviste |
| 6 | Breve spiegazione dopo ogni risposta | Didattica | Medio | Fa davvero capire il libro, non solo dare il risultato |
| 7 | README per GitHub | Manutenzione | Piccolo | Chi apre il repository capisce subito il progetto |
| 8 | Test dell'interfaccia | Qualità | Medio | Oggi i test coprono logica e dati, non i clic |
| 9 | Uso senza internet (PWA) | Utenti | Medio | Già nel piano: utile in chiesa o in viaggio |
| 10 | Schede e domande tradotte (francese, inglese, spagnolo, arabo) | Utenti | Grande | L'interfaccia è già in 5 lingue (fatto il 17/12/2026); mancano i contenuti dei libri |

---

## 1. Manutenzione e qualità del codice

### 1.1 Un identificativo fisso per ogni domanda — *piccolo, priorità alta*
- **Problema:** gli errori da ripassare sono salvati come `"giona:3"`, cioè con il *numero d'ordine* della domanda. Se un giorno si toglie, si sposta o si aggiunge una domanda, quei numeri puntano alla domanda sbagliata.
- **Proposta:** dare a ogni domanda un campo `id` fisso, per esempio `"giona-fuga"` o `"giona-07"`, e salvare quello.
- **Lavoro:**
  - uno script che aggiunge gli id una volta sola;
  - una conversione in `storage.js` per i dati già salvati;
  - un test in `dati.test.js` che controlla che gli id siano unici.

### 1.2 Una versione per i dati salvati — *piccolo*
- **Problema:** ogni volta che cambia il formato salvato, oggi bisogna «indovinare» il formato vecchio (come è successo con `qb-progress` e con le riflessioni `{t, d}`).
- **Proposta:** salvare una chiave `qb-versione` e scrivere le conversioni come passi numerati: da 1 a 2, da 2 a 3… Ogni passo ha il suo test.

### 1.3 Test automatici a ogni caricamento su GitHub — *piccolo, priorità alta*
- **Problema:** oggi i test vanno lanciati a mano, ed è facile dimenticarlo prima di caricare.
- **Proposta:** un file `.github/workflows/test.yml` che, a ogni push, apre `tests/index.html` con Chrome senza finestra (già presente sui server di GitHub) e fallisce se c'è un test rotto. Su Vercel si può poi chiedere di pubblicare solo se i test passano.

### 1.4 Test dell'interfaccia — *medio*
- **Problema:** `core.js`, `storage.js`, `i18n.js`, i dati e le lingue sono coperti da 69 test, `app.js` no. Un pulsante rotto non verrebbe segnalato.
- **Proposta, due strade:**
  - **semplice:** una pagina `tests/interfaccia.html` che carica il sito in un riquadro, simula i clic principali (nome, scheda, 10 risposte, riflessione, risultato) e controlla cosa appare;
  - **completa:** Playwright, che però richiede di installare Node.js.

### 1.5 Contenuti più facili da modificare — *medio*
- **Problema:** per correggere una domanda bisogna aprire un file JavaScript di 120 KB, dove una virgola sbagliata blocca tutto. I test se ne accorgono, ma solo dopo.
- **Proposta, due strade:**
  - un file per libro (`data/libri/giona.json`) e un piccolo script che li unisce;
  - una pagina «editor» privata, solo in locale, con un modulo per modificare scheda e domande e scaricare il file aggiornato.

### 1.6 README per GitHub — *piccolo*
- **Problema:** chi apre il repository non sa cos'è il progetto né come provarlo.
- **Proposta:** un `README.md` breve con descrizione, schermata, come provarlo in locale, come lanciare i test e la struttura delle cartelle. Il piano dettagliato resta in `.claude/PIANO.md`.

### 1.7 Regole di stile scritte e controllate — *piccolo*
- **Proposta:**
  - un file `.editorconfig`, con indentazione a 2 spazi, UTF-8 e fine riga LF, così ogni editor scrive i file nello stesso modo;
  - un `.gitignore` con i file temporanei di sistema (`Thumbs.db`, `~$*`).

---

## 2. Privacy, sicurezza e prestazioni

### 2.1 Font salvati nel progetto — *piccolo, priorità alta*
- **Problema:** i font Fraunces e Source Sans 3 vengono scaricati da Google a ogni visita. Così Google riceve l'indirizzo IP di chi apre il sito, e in Europa questo può violare il GDPR (ci sono state sentenze in Germania). In più il sito non funziona bene offline.
- **Proposta:** scaricare i file `.woff2` nella cartella `fonts/` e dichiararli in `css/style.css`. Entrambi i font sono liberi (licenza OFL).

### 2.2 Intestazioni di sicurezza su Vercel — *fatto il 17/12/2026*
- `vercel.json` aggiunge Content-Security-Policy, `nosniff`, il divieto di mostrare il sito dentro altri siti e una Permissions-Policy.
- **Resta da fare:** una cache lunga per `css/`, `js/` e `data/`. Prima però i nomi dei file devono cambiare a ogni versione (es. `app.3f2a.js`), altrimenti chi torna sul sito potrebbe ricevere file vecchi mescolati a quelli nuovi.

### 2.3 Caricare i libri solo quando servono — *medio, non urgente*
- **Stato attuale:** all'apertura si caricano circa 210 KB di domande. Oggi va bene, ma se si aggiungono i deuterocanonici, le spiegazioni o altre lingue, il peso crescerà.
- **Proposta:** caricare all'avvio solo le schede brevi, e le domande di un libro quando lo si apre.

---

## 3. Per chi gioca

### 3.1 Esportare e importare i propri dati — *piccolo, priorità alta*
- **Problema:** tutto è salvato solo sul dispositivo. Cambiando telefono, o cancellando i dati del browser, si perdono punteggi, traguardi e soprattutto le riflessioni scritte.
- **Proposta:** nel diario, due pulsanti:
  - «Scarica i miei dati» salva un file `.json`;
  - «Ripristina» lo ricarica.

  Si può aggiungere anche «Stampa il diario», per avere le riflessioni su carta o in PDF.

### 3.2 Breve spiegazione dopo ogni risposta — *medio*
- **Problema:** oggi dopo la risposta si vede solo il riferimento. Chi sbaglia non sa *perché* la risposta giusta è quella.
- **Proposta:** un campo `spiegazione` facoltativo per ogni domanda (una o due frasi), mostrato sotto il riferimento. Si può cominciare dalle domande di comprensione, che sono le più importanti.

### 3.3 Pulsante «Segnala un errore» — *piccolo*
- **Proposta:** sotto ogni risposta, un piccolo link che apre un'email già compilata con il libro, la domanda e lo spazio per il commento. Così Monica e gli altri possono aiutare a correggere i contenuti.

### 3.4 Giorni di fila e statistiche per sezione — *piccolo*
- **Proposta:**
  - un contatore «giorni di fila con almeno un quiz», che motiva a tornare ogni giorno;
  - nella home, una barra di avanzamento per ogni sezione (Pentateuco 3/5, Vangeli 1/5…).

### 3.5 Scelta manuale del tema chiaro o scuro — *piccolo*
- **Stato attuale:** il tema segue il telefono. Il CSS è già pronto per `data-theme`: manca solo un pulsante che lo cambi e lo ricordi.

### 3.6 Accessibilità — *piccolo*
- **Proposta:**
  - annunciare con `aria-live` il messaggio «Giusto!»/«Non è questa» a chi usa un lettore di schermo;
  - controllare il contrasto dei testi grigi sul tema scuro;
  - provare tutto il percorso solo con la tastiera.

### 3.7 Sito in più lingue — *interfaccia fatta il 17/12/2026, contenuti grandi*
- **Fatto:** tutti i testi dell'interfaccia sono in `lang/*.js` (italiano, francese, inglese, spagnolo, arabo), con i nomi dei 66 libri, delle sezioni e dei traguardi. L'arabo si legge da destra a sinistra.
- **Resta da fare:** tradurre le 66 schede, le 660 domande e le 66 riflessioni. Oggi, in un'altra lingua, una nota avvisa che quei contenuti sono ancora in italiano.
- **Proposta:** un file per lingua e per Testamento (es. `data/fr/antico-testamento.js`) con gli stessi `id` dei libri. `i18n.js` userebbe il testo tradotto se c'è, altrimenti l'italiano. Conviene cominciare dal francese e dai libri più giocati, e far rileggere ogni traduzione a una persona madrelingua.
- **Attenzione ai riferimenti:** ogni lingua ha le sue abbreviazioni (Gio 4,2 in italiano, Jon 4:2 in inglese) e a volte una numerazione diversa dei versetti.

---

## 4. Contenuti

- **Revisione completa:** far rileggere le 660 domande e le 66 schede da Jarod, Monica e magari da una persona esperta (un catechista o un sacerdote). Conviene partire dai libri più giocati.
- **Riferimenti CEI:** controllare a campione che i riferimenti seguano davvero la numerazione CEI 2008, soprattutto nei Salmi e in Gioele/Malachia, dove le Bibbie numerano in modo diverso.
- **Livelli di difficoltà:** segnare ogni domanda come «base» o «approfondimento», così chi comincia trova prima le domande più semplici.
