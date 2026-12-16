// Test della logica (js/core.js), con piccoli libri di prova.
(function () {
  "use strict";
  const C = window.QBCore;
  const { FASE } = C;
  const SEZIONI = window.QB_SEZIONI.sezioni;

  const domanda = n => ({ testo: `Domanda ${n}`, giusta: `G${n}`, sbagliate: [`A${n}`, `B${n}`, `C${n}`], rif: `Rif ${n}` });
  const libro = (id, sezione, quante = 10) =>
    ({ id, nome: id.toUpperCase(), sezione, capitoli: 4, versetto: "Uno due tre. (Rif 1,1)", domande: Array.from({ length: quante }, (_, i) => domanda(i)) });
  const LIBRI = [libro("primo", "pen"), libro("secondo", "pen"), libro("terzo", "van")];
  const vuoto = () => ({ migliori: {}, riflessioni: {}, versetti: [], flag: {} });
  /** Sceglie la posizione sullo schermo della risposta giusta (o sbagliata) della domanda corrente. */
  const posizione = (stato, giusta) => stato.ordine[stato.corrente].findIndex(k => (k === 0) === giusta);

  // --- mescola ---

  test("mescola: tiene gli stessi elementi e non cambia l'originale", () => {
    const lista = [1, 2, 3, 4, 5];
    const mescolata = C.mescola(lista, casualeFisso(3));
    verifica.ugualeProfondo(lista, [1, 2, 3, 4, 5]);
    verifica.ugualeProfondo(mescolata.slice().sort(), [1, 2, 3, 4, 5]);
  });

  test("mescola: con lo stesso seme dà lo stesso ordine", () => {
    verifica.ugualeProfondo(C.mescola([1, 2, 3, 4], casualeFisso(7)), C.mescola([1, 2, 3, 4], casualeFisso(7)));
  });

  // --- nuovoQuiz ---

  test("nuovoQuiz di un libro: tutte le domande, si parte dalla scheda", () => {
    const s = C.nuovoQuiz(LIBRI, "secondo", [], casualeFisso());
    verifica.uguale(s.domande.length, 10);
    verifica.vero(s.domande.every(([li]) => li === 1), "solo domande del libro scelto");
    verifica.uguale(s.fase, FASE.SCHEDA);
    verifica.vero(s.ordine.every(o => o.slice().sort().join() === "0,1,2,3"), "ogni ordine è una permutazione di 0-3");
  });

  test("nuovoQuiz misto: 10 domande da più libri, si parte dalle domande", () => {
    const s = C.nuovoQuiz(LIBRI, C.QUIZ_MISTO, [], casualeFisso(5));
    verifica.uguale(s.domande.length, 10);
    verifica.uguale(s.fase, FASE.DOMANDA);
    verifica.uguale(new Set(s.domande.map(d => d.join())).size, 10, "nessuna domanda ripetuta:");
  });

  test("nuovoQuiz ripasso: solo le domande sbagliate valide", () => {
    const s = C.nuovoQuiz(LIBRI, C.RIPASSO, ["primo:2", "terzo:9", "inesistente:0", "primo:99"]);
    verifica.ugualeProfondo(s.domande.map(d => d.join()).sort(), ["0,2", "2,9"]);
  });

  test("nuovoQuiz: null per un libro inesistente o un ripasso vuoto", () => {
    verifica.uguale(C.nuovoQuiz(LIBRI, "nessuno"), null);
    verifica.uguale(C.nuovoQuiz(LIBRI, C.RIPASSO, []), null);
  });

  // --- rispondi e avanza ---

  test("rispondi: riconosce la risposta giusta e quella sbagliata", () => {
    const s = C.nuovoQuiz(LIBRI, C.QUIZ_MISTO, [], casualeFisso());
    verifica.uguale(C.rispondi(s, posizione(s, true)), true);
    C.avanza(s);
    verifica.uguale(C.rispondi(s, posizione(s, false)), false);
    verifica.ugualeProfondo(s.risposte, [true, false]);
  });

  test("rispondi: una sola risposta per domanda, e mai fuori dalla fase delle domande", () => {
    const s = C.nuovoQuiz(LIBRI, "primo", [], casualeFisso());
    verifica.uguale(C.rispondi(s, 0), null, "nella scheda:");
    s.fase = FASE.DOMANDA;
    C.rispondi(s, 0);
    verifica.uguale(C.rispondi(s, 1), null, "seconda risposta:");
    verifica.uguale(s.risposte.length, 1);
  });

  test("avanza: serve una risposta prima di andare avanti", () => {
    const s = C.nuovoQuiz(LIBRI, C.QUIZ_MISTO);
    verifica.uguale(C.avanza(s), false);
    verifica.uguale(s.corrente, 0);
  });

  test("avanza: un libro finisce con la riflessione, il quiz misto con il risultato", () => {
    const completa = s => { while (s.fase === FASE.DOMANDA) { C.rispondi(s, 0); C.avanza(s); } return s; };
    const delLibro = C.nuovoQuiz(LIBRI, "terzo");
    delLibro.fase = FASE.DOMANDA;
    verifica.uguale(completa(delLibro).fase, FASE.RIFLESSIONE);
    verifica.uguale(completa(C.nuovoQuiz(LIBRI, C.QUIZ_MISTO)).fase, FASE.FINE);
  });

  test("domandaCorrente e opzioni: la giusta è la prima opzione", () => {
    const s = C.nuovoQuiz(LIBRI, "primo", [], casualeFisso());
    const d = C.domandaCorrente(LIBRI, s);
    verifica.uguale(C.opzioni(d)[0], d.giusta);
    verifica.uguale(C.opzioni(d).length, 4);
  });

  test("contaGiuste", () => {
    verifica.uguale(C.contaGiuste({ risposte: [true, false, true] }), 2);
  });

  // --- errori ---

  test("chiaveErrore: id del libro e indice della domanda", () => {
    verifica.uguale(C.chiaveErrore(LIBRI, [2, 7]), "terzo:7");
  });

  test("aggiornaErrori: aggiunge una sola volta e toglie con la risposta giusta", () => {
    let e = C.aggiornaErrori([], "primo:1", false);
    e = C.aggiornaErrori(e, "primo:1", false);
    verifica.ugualeProfondo(e, ["primo:1"]);
    verifica.ugualeProfondo(C.aggiornaErrori(e, "primo:1", true), []);
  });

  // --- punteggi ---

  test("aggiornaMigliore: tiene il risultato migliore", () => {
    let m = C.aggiornaMigliore({}, "primo", 6, 10);
    m = C.aggiornaMigliore(m, "primo", 4, 10);
    verifica.ugualeProfondo(m.primo, [6, 10], "un risultato peggiore non sostituisce:");
    m = C.aggiornaMigliore(m, "primo", 9, 10);
    verifica.ugualeProfondo(m.primo, [9, 10]);
  });

  test("aggiornaMigliore: a parità di percentuale vince il quiz più lungo", () => {
    const m = C.aggiornaMigliore({ primo: [5, 5] }, "primo", 10, 10);
    verifica.ugualeProfondo(m.primo, [10, 10]);
  });

  test("aggiornaMigliore: non modifica l'oggetto ricevuto", () => {
    const prima = { primo: [1, 10] };
    C.aggiornaMigliore(prima, "primo", 8, 10);
    verifica.ugualeProfondo(prima, { primo: [1, 10] });
  });

  test("convertiVecchiPunteggi: numero su 5 → [giuste, 5]", () => {
    verifica.ugualeProfondo(C.convertiVecchiPunteggi({ primo: 4, rotto: "x" }), { primo: [4, 5] });
    verifica.ugualeProfondo(C.convertiVecchiPunteggi(null), {});
  });

  test("statistiche: ignora libri che non esistono più", () => {
    verifica.ugualeProfondo(C.statistiche(LIBRI, { primo: [7, 10], terzo: [3, 10], vecchio: [5, 5] }), { giocati: 2, giuste: 10 });
  });

  test("libroCompleto e pallini", () => {
    verifica.uguale(C.libroCompleto(LIBRI[0], [10, 10]), true);
    verifica.uguale(C.libroCompleto(LIBRI[0], [5, 5]), false, "5 su 5 del vecchio quiz non basta:");
    verifica.uguale(C.libroCompleto(LIBRI[0], undefined), false);
    verifica.uguale(C.pallini(undefined), 0);
    verifica.uguale(C.pallini([10, 10]), 5);
    verifica.uguale(C.pallini([5, 10]), 3);
  });

  test("altezzaDorso: cresce con i capitoli fino a un massimo", () => {
    verifica.uguale(C.altezzaDorso(1), 127);
    verifica.vero(C.altezzaDorso(50) > C.altezzaDorso(4));
    verifica.uguale(C.altezzaDorso(150), C.altezzaDorso(1000));
  });

  test("livelloRisultato: le quattro fasce", () => {
    verifica.uguale(C.livelloRisultato(10, 10), "perfetto");
    verifica.uguale(C.livelloRisultato(7, 10), "ottimo");
    verifica.uguale(C.livelloRisultato(4, 10), "buono");
    verifica.uguale(C.livelloRisultato(3, 10), "inizio");
  });

  test("prossimoLibro: il successivo, null dopo l'ultimo", () => {
    verifica.uguale(C.prossimoLibro(LIBRI, "primo").id, "secondo");
    verifica.uguale(C.prossimoLibro(LIBRI, "terzo"), null);
  });

  // --- nome e riflessioni ---

  test("pulisciNome: toglie spazi superflui e taglia a 30 caratteri", () => {
    verifica.uguale(C.pulisciNome("  Maria   Grazia "), "Maria Grazia");
    verifica.uguale(C.pulisciNome("x".repeat(40)).length, 30);
    verifica.uguale(C.pulisciNome("   "), "");
  });

  test("riflessioniScritte: conta solo testi non vuoti di libri esistenti", () => {
    const r = { primo: { testo: "ciao" }, secondo: { testo: "  " }, vecchio: { testo: "x" } };
    verifica.uguale(C.riflessioniScritte(LIBRI, r), 1);
  });

  // --- traguardi ---

  test("traguardi: niente raggiunto all'inizio", () => {
    const lista = C.traguardi(LIBRI, vuoto(), SEZIONI);
    verifica.uguale(lista.filter(t => t.raggiunto).length, 0);
    verifica.uguale(lista.length, 15);
  });

  test("traguardi: primo libro, sezione completa, perfetto e ripasso", () => {
    const d = { ...vuoto(), migliori: { primo: [10, 10], secondo: [3, 10] }, flag: { ripasso: 1 } };
    const fatti = C.idRaggiunti(C.traguardi(LIBRI, d, SEZIONI));
    for (const id of ["primo", "pen", "perf", "rip"]) verifica.vero(fatti.includes(id), `manca il traguardo ${id}`);
    verifica.vero(!fatti.includes("van"), "Vangeli non ancora completati");
  });

  test("traguardi: una sezione senza libri non risulta completata", () => {
    const pao = C.traguardi(LIBRI, vuoto(), SEZIONI).find(t => t.id === "pao");
    verifica.ugualeProfondo([pao.valore, pao.obiettivo, pao.raggiunto], [0, 0, false]);
  });

  test("nuoviTraguardi: solo quelli raggiunti e non ancora annunciati", () => {
    const d = { ...vuoto(), migliori: { primo: [10, 10] } };
    const nuovi = C.nuoviTraguardi(C.traguardi(LIBRI, d, SEZIONI), ["primo"]);
    verifica.ugualeProfondo(nuovi.map(t => t.id).sort(), ["perf"]);
  });

  // --- versetti ---

  test("paroleVersetto e riferimentoVersetto", () => {
    const v = "Il Signore è il mio pastore. (Sal 23,1)";
    verifica.ugualeProfondo(C.paroleVersetto(v), ["Il", "Signore", "è", "il", "mio", "pastore."]);
    verifica.uguale(C.riferimentoVersetto(v), "Sal 23,1");
    verifica.uguale(C.riferimentoVersetto("senza riferimento"), "");
  });

  test("gioco del versetto: ordine giusto, sbagli contati, parole uguali intercambiabili", () => {
    const g = C.nuovoGiocoVersetto("a b a (X 1)", casualeFisso());
    verifica.uguale(C.toccaParola(g, 1), false, "«b» non è la prima parola:");
    verifica.uguale(g.sbagli, 1);
    verifica.uguale(C.toccaParola(g, 2), true, "la seconda «a» vale come la prima:");
    verifica.uguale(C.toccaParola(g, 2), false, "una parola già usata non si riusa:");
    verifica.uguale(C.toccaParola(g, 1), true);
    verifica.uguale(C.toccaParola(g, 0), true);
    verifica.uguale(C.versettoCompleto(g), true);
    verifica.uguale(C.toccaParola(g, 0), false, "a gioco finito non si tocca più nulla:");
  });

  test("versettoDelGiorno: stesso libro tutto il giorno, cambia il giorno dopo", () => {
    const mattina = new Date(2026, 11, 17, 8, 0);
    const sera = new Date(2026, 11, 17, 23, 0);
    const domani = new Date(2026, 11, 18, 8, 0);
    verifica.uguale(C.versettoDelGiorno(LIBRI, mattina), C.versettoDelGiorno(LIBRI, sera));
    verifica.vero(C.versettoDelGiorno(LIBRI, domani) !== C.versettoDelGiorno(LIBRI, mattina), "deve cambiare");
  });
})();
