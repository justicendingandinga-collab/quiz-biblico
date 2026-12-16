// Test dei contenuti veri (data/*.js): 66 libri completi, 10 domande ben fatte per libro.
(function () {
  "use strict";
  const LIBRI = window.QB_LIBRI;
  const { sezioni: SEZIONI } = window.QB_SEZIONI;
  const pieno = v => typeof v === "string" && v.trim().length > 0;
  /** Esegue il controllo su ogni libro e riporta tutti i problemi insieme. */
  const perOgniLibro = controllo => {
    const problemi = LIBRI.flatMap(l => controllo(l).map(p => `${l.id}: ${p}`));
    verifica.vero(!problemi.length, problemi.slice(0, 8).join(" | "));
  };

  test("dati: 66 libri, 39 nell'Antico e 27 nel Nuovo Testamento", () => {
    verifica.uguale(LIBRI.length, 66);
    verifica.uguale(LIBRI.filter(l => SEZIONI[l.sezione]?.testamento === "at").length, 39);
    verifica.uguale(LIBRI.filter(l => SEZIONI[l.sezione]?.testamento === "nt").length, 27);
  });

  test("dati: id unici, scritti in minuscolo con trattini", () => {
    verifica.uguale(new Set(LIBRI.map(l => l.id)).size, LIBRI.length, "id ripetuti:");
    perOgniLibro(l => (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(l.id) ? [] : ["id non valido"]));
  });

  test("dati: ogni libro ha sezione, capitoli e una scheda completa", () => {
    perOgniLibro(l => [
      SEZIONI[l.sezione] ? null : "sezione sconosciuta",
      Number.isInteger(l.capitoli) && l.capitoli > 0 ? null : "capitoli non validi",
      ...["nome", "autore", "epoca", "tema", "sintesi", "versetto"].map(c => (pieno(l[c]) ? null : `manca ${c}`))
    ].filter(Boolean));
  });

  test("dati: il versetto chiave finisce con il riferimento tra parentesi", () => {
    perOgniLibro(l => (/\([^)]+\)$/.test(l.versetto) ? [] : ["versetto senza riferimento"]));
  });

  test("dati: 10 domande per libro (660 in tutto)", () => {
    perOgniLibro(l => (l.domande.length === 10 ? [] : [`${l.domande.length} domande`]));
  });

  test("dati: ogni domanda ha testo, riferimento e 4 risposte diverse", () => {
    perOgniLibro(l => l.domande.flatMap((d, i) => {
      const risposte = [d.giusta, ...(d.sbagliate || [])];
      const errori = [];
      if (!pieno(d.testo) || !pieno(d.rif)) errori.push(`domanda ${i} incompleta`);
      if (risposte.length !== 4 || !risposte.every(pieno)) errori.push(`domanda ${i}: servono 4 risposte`);
      if (new Set(risposte).size !== risposte.length) errori.push(`domanda ${i}: risposte ripetute`);
      return errori;
    }));
  });

  test("dati: nessuna domanda ripetuta nello stesso libro", () => {
    perOgniLibro(l => (new Set(l.domande.map(d => d.testo)).size === l.domande.length ? [] : ["domande ripetute"]));
  });

  test("dati: ogni libro finisce con una domanda aperta e almeno 2 spunti", () => {
    perOgniLibro(l => (pieno(l.riflessione?.domanda) && l.riflessione.spunti.length >= 2 && l.riflessione.spunti.every(pieno)
      ? [] : ["riflessione incompleta"]));
  });

  test("dati: ogni sezione ha almeno un libro e i libri sono in ordine di sezione", () => {
    const codici = Object.keys(SEZIONI);
    for (const c of codici) verifica.vero(LIBRI.some(l => l.sezione === c), `sezione vuota: ${c}`);
    const posizioni = LIBRI.map(l => codici.indexOf(l.sezione));
    verifica.vero(posizioni.every((p, i) => i === 0 || p >= posizioni[i - 1]), "libri fuori ordine");
  });
})();
