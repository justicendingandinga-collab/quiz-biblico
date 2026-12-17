// Test dei file di lingua veri (lang/*.js): ogni lingua ha tutti i testi dell'italiano, nella stessa forma.
(function () {
  "use strict";
  const LINGUE = window.QB_LINGUE;
  const CODICI = Object.keys(LINGUE);
  const IT = LINGUE.it;
  const ALTRE = CODICI.filter(c => c !== "it");
  const segnaposto = testo => (testo.match(/\{\w+\}/g) || []).sort().join(" ");
  const tuttiITesti = v => (typeof v === "string" ? [v] : Array.isArray(v) ? v : Object.values(v));
  /** Esegue il controllo su ogni lingua e riporta tutti i problemi insieme. */
  const perOgniLingua = controllo => {
    const problemi = CODICI.flatMap(c => controllo(LINGUE[c], c).map(p => `${c}: ${p}`));
    verifica.vero(!problemi.length, problemi.slice(0, 8).join(" | "));
  };

  test("lingue: italiano, francese, inglese, spagnolo e arabo", () => {
    verifica.ugualeProfondo(CODICI.slice().sort(), ["ar", "en", "es", "fr", "it"]);
  });

  test("lingue: ognuna ha nome, direzione e 4 lettere per le risposte; solo l'arabo va da destra", () => {
    perOgniLingua((L, c) => [
      L.nome ? null : "manca il nome",
      L.direzione === (c === "ar" ? "rtl" : "ltr") ? null : `direzione ${L.direzione}`,
      Array.from(L.lettere || "").length === 4 ? null : "servono 4 lettere"
    ].filter(Boolean));
  });

  test("lingue: tutti i gruppi hanno esattamente le chiavi dell'italiano", () => {
    perOgniLingua(L => ["testi", "messaggi", "traguardi", "sezioni", "testamenti"].flatMap(g => {
      const attese = Object.keys(IT[g]).sort().join();
      return Object.keys(L[g] || {}).sort().join() === attese ? [] : [`chiavi diverse in ${g}`];
    }));
  });

  test("lingue: stessi segnaposto ({nome}, {n}…) dell'italiano", () => {
    perOgniLingua(L => Object.keys(IT.testi).flatMap(k => {
      const it = IT.testi[k];
      const tradotto = L.testi[k];
      if (typeof it === "string") return segnaposto(tradotto) === segnaposto(it) ? [] : [`segnaposto diversi in ${k}`];
      // Nei plurali una forma può omettere {n} (in arabo "سؤالان" = due domande): basta non inventarne di nuovi.
      const ammessi = new Set(tuttiITesti(it).flatMap(t => t.match(/\{\w+\}/g) || []));
      const nuovi = tuttiITesti(tradotto).flatMap(t => t.match(/\{\w+\}/g) || []).filter(s => !ammessi.has(s));
      return nuovi.length ? [`segnaposto nuovi in ${k}: ${nuovi.join(" ")}`] : [];
    }));
  });

  test("lingue: i plurali hanno la forma 'other' e tutte quelle che la lingua usa", () => {
    perOgniLingua((L, c) => {
      const categorie = new Intl.PluralRules(c).resolvedOptions().pluralCategories;
      return Object.keys(L.testi).filter(k => typeof L.testi[k] === "object")
        .flatMap(k => categorie.filter(cat => !L.testi[k][cat]).map(cat => `${k} senza '${cat}'`));
    });
  });

  test("lingue: ogni tipo di incoraggiamento ha frasi con {nome}", () => {
    perOgniLingua(L => Object.keys(L.messaggi).flatMap(tipo =>
      L.messaggi[tipo].length && L.messaggi[tipo].every(f => f.includes("{nome}")) ? [] : [`messaggi ${tipo}`]));
  });

  test("lingue: traguardi, sezioni e testamenti corrispondono a quelli del quiz", () => {
    const idTraguardi = window.QBCore.traguardi([], { migliori: {}, riflessioni: {}, versetti: [], flag: {} }, window.QB_SEZIONI.sezioni)
      .map(t => t.id).sort().join();
    verifica.uguale(Object.keys(IT.traguardi).sort().join(), idTraguardi);
    verifica.uguale(Object.keys(IT.sezioni).sort().join(), Object.keys(window.QB_SEZIONI.sezioni).sort().join());
    verifica.uguale(Object.keys(IT.testamenti).sort().join(), window.QB_SEZIONI.testamenti.slice().sort().join());
    perOgniLingua(L => Object.values(L.traguardi).every(v => v.length === 2 && v.every(Boolean)) ? [] : ["traguardo incompleto"]);
  });

  test("lingue: le lingue straniere danno un nome a tutti i 66 libri, e solo a quelli", () => {
    const ids = window.QB_LIBRI.map(l => l.id).sort().join();
    for (const c of ALTRE) verifica.uguale(Object.keys(LINGUE[c].libri || {}).sort().join(), ids, `${c}:`);
  });
})();
