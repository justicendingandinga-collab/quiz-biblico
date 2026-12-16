// Logica del Quiz biblico, senza DOM e senza salvataggio: solo funzioni su dati.
// Ogni funzione è coperta da tests/core.test.js.
(function (global) {
  "use strict";

  const QUIZ_MISTO = "misto";
  const RIPASSO = "errori";
  const DOMANDE_PER_QUIZ_RAPIDO = 10;
  const LUNGHEZZA_MAX_NOME = 30;
  const PALLINI_DORSO = 5;
  const MS_GIORNO = 864e5;

  const FASE = Object.freeze({
    SCHEDA: "scheda",
    VERSETTO: "versetto",
    DOMANDA: "domanda",
    RIFLESSIONE: "riflessione",
    FINE: "fine"
  });

  /** Copia mescolata (Fisher-Yates). rnd restituisce un numero in [0, 1). */
  function mescola(lista, rnd = Math.random) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const trovaLibro = (libri, id) => libri.find(l => l.id === id) || null;
  const indiceLibro = (libri, id) => libri.findIndex(l => l.id === id);
  const isQuizDiLibro = id => id !== QUIZ_MISTO && id !== RIPASSO;

  /** Le quattro risposte di una domanda: la giusta è sempre la prima (indice 0). */
  const opzioni = domanda => [domanda.giusta, ...domanda.sbagliate];

  // --- Errori da ripassare: chiavi "idLibro:indiceDomanda" ---

  const chiaveErrore = (libri, [libro, domanda]) => `${libri[libro].id}:${domanda}`;

  function domandeDaChiavi(libri, chiavi) {
    return chiavi.map(chiave => {
      const sep = chiave.lastIndexOf(":");
      const libro = indiceLibro(libri, chiave.slice(0, sep));
      const domanda = Number(chiave.slice(sep + 1));
      return libro >= 0 && libri[libro].domande[domanda] ? [libro, domanda] : null;
    }).filter(Boolean);
  }

  function aggiornaErrori(chiavi, chiave, rispostaGiusta) {
    const altre = chiavi.filter(k => k !== chiave);
    return rispostaGiusta ? altre : [...altre, chiave];
  }

  // --- Svolgimento del quiz ---

  /**
   * Crea lo stato di un quiz. id è l'id di un libro, QUIZ_MISTO o RIPASSO.
   * Ogni elemento di "domande" è [indiceLibro, indiceDomanda];
   * ordine[i] dice in che ordine mostrare le opzioni della domanda i.
   * Restituisce null se il quiz non esiste o non ha domande.
   */
  function nuovoQuiz(libri, id, errori = [], rnd = Math.random) {
    let domande;
    if (id === QUIZ_MISTO) {
      const tutte = libri.flatMap((l, li) => l.domande.map((_, di) => [li, di]));
      domande = mescola(tutte, rnd).slice(0, DOMANDE_PER_QUIZ_RAPIDO);
    } else if (id === RIPASSO) {
      domande = mescola(domandeDaChiavi(libri, errori), rnd).slice(0, DOMANDE_PER_QUIZ_RAPIDO);
    } else {
      const li = indiceLibro(libri, id);
      if (li < 0) return null;
      domande = mescola(libri[li].domande.map((_, di) => [li, di]), rnd);
    }
    if (!domande.length) return null;
    return {
      id,
      domande,
      ordine: domande.map(() => mescola([0, 1, 2, 3], rnd)),
      corrente: 0,
      risposte: [],
      scelta: null,
      fase: isQuizDiLibro(id) ? FASE.SCHEDA : FASE.DOMANDA
    };
  }

  const domandaCorrente = (libri, stato) => {
    const [li, di] = stato.domande[stato.corrente];
    return libri[li].domande[di];
  };

  /** Registra la scelta n (0-3, posizione sullo schermo). Restituisce true/false, o null se non valida. */
  function rispondi(stato, n) {
    if (stato.fase !== FASE.DOMANDA || stato.scelta !== null) return null;
    stato.scelta = n;
    const giusta = stato.ordine[stato.corrente][n] === 0;
    stato.risposte.push(giusta);
    return giusta;
  }

  /** Passa alla domanda successiva; finite le domande, va alla riflessione (libri) o alla fine. */
  function avanza(stato) {
    if (stato.fase !== FASE.DOMANDA || stato.scelta === null) return false;
    stato.corrente++;
    stato.scelta = null;
    if (stato.corrente >= stato.domande.length) {
      stato.fase = isQuizDiLibro(stato.id) ? FASE.RIFLESSIONE : FASE.FINE;
    }
    return true;
  }

  const contaGiuste = stato => stato.risposte.filter(Boolean).length;

  // --- Punteggi ---

  /** I punteggi migliori sono {idLibro: [giuste, totale]}. Restituisce un nuovo oggetto. */
  function aggiornaMigliore(migliori, id, giuste, totale) {
    const vecchio = migliori[id];
    const meglio = !vecchio
      || giuste / totale > vecchio[0] / vecchio[1]
      || (giuste / totale === vecchio[0] / vecchio[1] && totale > vecchio[1]);
    return meglio ? { ...migliori, [id]: [giuste, totale] } : migliori;
  }

  /** La prima versione salvava solo un numero su 5 per libro. */
  function convertiVecchiPunteggi(vecchi) {
    const nuovi = {};
    for (const id of Object.keys(vecchi || {})) {
      if (typeof vecchi[id] === "number") nuovi[id] = [vecchi[id], 5];
    }
    return nuovi;
  }

  function statistiche(libri, migliori) {
    const giocati = Object.keys(migliori).filter(id => trovaLibro(libri, id));
    return {
      giocati: giocati.length,
      giuste: giocati.reduce((somma, id) => somma + migliori[id][0], 0)
    };
  }

  const libroCompleto = (libro, migliore) =>
    Boolean(migliore) && migliore[0] === migliore[1] && migliore[1] === libro.domande.length;

  const pallini = migliore => (migliore ? Math.round(migliore[0] / migliore[1] * PALLINI_DORSO) : 0);

  /** Altezza in pixel del dorso sullo scaffale: cresce con i capitoli, con un massimo. */
  const altezzaDorso = capitoli => Math.round(118 + Math.min(Math.sqrt(capitoli) * 9, 95));

  /** "perfetto", "ottimo", "buono" o "inizio", per scegliere il messaggio finale. */
  function livelloRisultato(giuste, totale) {
    const r = giuste / totale;
    if (r === 1) return "perfetto";
    if (r >= 0.7) return "ottimo";
    if (r >= 0.4) return "buono";
    return "inizio";
  }

  function prossimoLibro(libri, id) {
    const i = indiceLibro(libri, id);
    return i >= 0 && i + 1 < libri.length ? libri[i + 1] : null;
  }

  // --- Riflessioni e nome ---

  const riflessioniScritte = (libri, riflessioni) =>
    Object.keys(riflessioni).filter(id => trovaLibro(libri, id) && riflessioni[id].testo.trim()).length;

  const pulisciNome = testo => String(testo).trim().replace(/\s+/g, " ").slice(0, LUNGHEZZA_MAX_NOME);

  // --- Traguardi ---

  function traguardi(libri, { migliori, riflessioni, versetti, flag }, sezioni) {
    const giocati = libri.filter(l => migliori[l.id]);
    const perfetti = libri.filter(l => libroCompleto(l, migliori[l.id])).length;
    const scritte = riflessioniScritte(libri, riflessioni);
    const inSezioni = codici => {
      const parte = libri.filter(l => codici.includes(l.sezione));
      return [parte.filter(l => migliori[l.id]).length, parte.length];
    };
    const codiciDi = t => Object.keys(sezioni).filter(k => sezioni[k].testamento === t);
    const elenco = [
      ["primo", "✦", "Primo passo", "Gioca il primo libro", giocati.length, 1],
      ["dieci", "❧", "Lettore costante", "Gioca 10 libri", giocati.length, 10],
      ["pen", "✡", "Pentateuco", "Tutti i 5 libri di Mosè", ...inSezioni(["pen"])],
      ["van", "✚", "Vangeli e Atti", "Matteo, Marco, Luca, Giovanni e Atti", ...inSezioni(["van"])],
      ["min", "♪", "Dodici profeti", "Tutti i profeti minori", ...inSezioni(["min"])],
      ["pao", "✉", "Lettere di Paolo", "Tutte le 13 lettere", ...inSezioni(["pao"])],
      ["at", "⌂", "Antico Testamento", "Tutti i 39 libri", ...inSezioni(codiciDi("at"))],
      ["nt", "☩", "Nuovo Testamento", "Tutti i 27 libri", ...inSezioni(codiciDi("nt"))],
      ["tutta", "♛", "Tutta la Bibbia", "Tutti i 66 libri", giocati.length, libri.length],
      ["perf", "★", "Perfetto!", "Un libro con 10 su 10", perfetti, 1],
      ["perf5", "✪", "Cinque volte perfetto", "5 libri con 10 su 10", perfetti, 5],
      ["rifl", "✎", "Cuore che riflette", "Scrivi una riflessione", scritte, 1],
      ["rifl10", "❦", "Diario dell'anima", "Scrivi 10 riflessioni", scritte, 10],
      ["vers", "❝", "Memoria d'oro", "Ricomponi 5 versetti", versetti.length, 5],
      ["rip", "↻", "Si impara dagli errori", "Completa un ripasso degli errori", flag.ripasso ? 1 : 0, 1]
    ];
    return elenco.map(([id, simbolo, nome, descrizione, valore, obiettivo]) =>
      ({ id, simbolo, nome, descrizione, valore, obiettivo, raggiunto: obiettivo > 0 && valore >= obiettivo }));
  }

  const idRaggiunti = lista => lista.filter(t => t.raggiunto).map(t => t.id);
  const nuoviTraguardi = (lista, visti) => lista.filter(t => t.raggiunto && !visti.includes(t.id));

  // --- Versetti ---

  const RIFERIMENTO_FINALE = /\s*\(([^)]*)\)\s*$/;
  const paroleVersetto = versetto => versetto.replace(RIFERIMENTO_FINALE, "").split(/\s+/).filter(Boolean);
  const riferimentoVersetto = versetto => (versetto.match(RIFERIMENTO_FINALE) || [])[1] || "";

  /** Gioco "ricomponi il versetto": le parole vanno toccate nell'ordine giusto. */
  function nuovoGiocoVersetto(versetto, rnd = Math.random) {
    const parole = paroleVersetto(versetto);
    return { parole, mostrate: mescola(parole.map((_, i) => i), rnd), usate: [], posate: 0, sbagli: 0 };
  }

  /** Tocca la parola i (indice in "parole"). Parole uguali sono intercambiabili. */
  function toccaParola(gioco, i) {
    if (gioco.usate.includes(i) || versettoCompleto(gioco)) return false;
    if (gioco.parole[i] !== gioco.parole[gioco.posate]) {
      gioco.sbagli++;
      return false;
    }
    gioco.usate.push(i);
    gioco.posate++;
    return true;
  }

  const versettoCompleto = gioco => gioco.posate >= gioco.parole.length;

  /** Lo stesso libro per tutto il giorno (ora locale), un altro il giorno dopo. */
  function versettoDelGiorno(libri, data) {
    const giorno = Math.floor((data.getTime() - data.getTimezoneOffset() * 6e4) / MS_GIORNO);
    return libri[(giorno * 7) % libri.length];
  }

  global.QBCore = Object.freeze({
    QUIZ_MISTO, RIPASSO, FASE,
    mescola, trovaLibro, isQuizDiLibro, opzioni,
    chiaveErrore, domandeDaChiavi, aggiornaErrori,
    nuovoQuiz, domandaCorrente, rispondi, avanza, contaGiuste,
    aggiornaMigliore, convertiVecchiPunteggi, statistiche, libroCompleto, pallini, altezzaDorso,
    livelloRisultato, prossimoLibro,
    riflessioniScritte, pulisciNome,
    traguardi, idRaggiunti, nuoviTraguardi,
    paroleVersetto, riferimentoVersetto, nuovoGiocoVersetto, toccaParola, versettoCompleto, versettoDelGiorno
  });
})(window);
