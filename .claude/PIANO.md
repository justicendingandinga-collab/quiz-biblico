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
- **I file:**
  - `index.html` contiene grafica e logica;
  - `data.js` contiene i 66 libri e le prime 5 domande di ognuno;
  - `extra-at.js` e `extra-nt.js` contengono, per ogni libro, la scheda, 5 domande di comprensione, la domanda aperta e gli spunti.
- **Formato di una domanda:** `[domanda, risposta giusta, sbagliata, sbagliata, sbagliata, riferimento]`. La risposta giusta è sempre la seconda voce; le opzioni vengono mescolate quando si gioca.
- **Formato di una scheda** (in `QB_EXTRA`): `a` autore, `e` epoca, `t` tema, `s` sintesi, `k` versetto chiave, `q` domande, `o` domanda aperta, `p` spunti.
- **Salvataggio solo sul dispositivo** (localStorage), con queste chiavi:
  - `qb-name` per il nome;
  - `qb-best` per i punteggi, nel formato `{libro: [giuste, totale]}`;
  - `qb-riflessioni`;
  - `qb-errori`, nel formato `"libro:indice"`;
  - `qb-versetti`;
  - `qb-flag`;
  - `qb-traguardi`.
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
| 17/12/2026 | Lavoro spostato in Desktop\quiz-biblico; creati questo piano, `launch.json` e `verifica_dati.py` |

---

## 3. Modifiche da portare

### Subito
- [ ] **Riordinare la cartella.** Ora i file del sito stanno due volte: `data.js` ed `extra-*.js` nella radice (identici), e la versione completa con `index.html` in `quiz-biblico\`. Bisogna tenere una sola copia, nella radice, perché Vercel cerca lì `index.html`. Poi va aggiornato `launch.json`, togliendo `--directory quiz-biblico`.
- [x] **Togliere dalla cartella i file estranei al sito:** i due file Excel sono stati spostati nel Cestino (17/12/2026).
- [ ] **Caricare la versione attuale su GitHub**, così Vercel aggiorna il sito.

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
- **Controllare i dati:**
  ```powershell
  & "C:\Users\Utente\AppData\Local\Python\pythoncore-3.14-64\python.exe" -I .claude\verifica_dati.py quiz-biblico
  ```
  Deve rispondere «tutto ok» con 660 domande. Dopo il riordino, usare `.` al posto di `quiz-biblico`.
- **Dopo ogni modifica:**
  1. controllare i dati;
  2. aggiornare il sito su Claude;
  3. caricare su GitHub.
- **Tenere aggiornato questo file:** aggiungere una riga a «Già fatto» e spuntare le voci completate.
