// Lingue del sito: sceglie la lingua, traduce i testi, gestisce i plurali e le date.
// I testi stanno in lang/*.js; l'italiano è la lingua di partenza e di riserva.
// Schede e domande dei libri (data/*.js) sono per ora solo in italiano.
(function (global) {
  "use strict";

  const PREDEFINITA = "it";
  const DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

  /** Prima lingua del browser che il sito conosce (es. "fr-BE" → "fr"); altrimenti l'italiano. */
  function scegliLingua(preferite, disponibili) {
    for (const p of preferite || []) {
      const base = String(p).slice(0, 2).toLowerCase();
      if (disponibili.includes(base)) return base;
    }
    return PREDEFINITA;
  }

  const riempi = (testo, valori) =>
    testo.replace(/\{(\w+)\}/g, (segnaposto, nome) => (nome in valori ? String(valori[nome]) : segnaposto));

  /** Data di oggi come "2026-12-17": si salva così e si mostra nella lingua scelta. */
  const oggiISO = (data = new Date()) =>
    `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`;

  /** "2026-12-17" scritta nella lingua scelta; le date salvate dalle versioni vecchie restano come sono. */
  function formattaData(valore, lingua) {
    const m = DATA_ISO.exec(valore || "");
    if (!m) return valore || "";
    const data = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return data.toLocaleDateString(lingua, { day: "numeric", month: "long", year: "numeric" });
  }

  /** Traduttore per una lingua di "lingue" ({ it: {...}, fr: {...} }); se manca, usa l'italiano. */
  function crea(lingue, codice) {
    const attiva = lingue[codice] ? codice : PREDEFINITA;
    const lingua = lingue[attiva];
    const riserva = lingue[PREDEFINITA];
    const regole = new Intl.PluralRules(attiva);
    const prendi = (gruppo, chiave) => lingua[gruppo]?.[chiave] ?? riserva[gruppo]?.[chiave];

    function t(chiave, valori = {}) {
      const testo = prendi("testi", chiave);
      return typeof testo === "string" ? riempi(testo, valori) : chiave;
    }

    /** Testo con plurale: le forme (one, other, e in arabo zero, two, few, many) dipendono da n. */
    function tn(chiave, n, valori = {}) {
      const forme = prendi("testi", chiave);
      if (!forme || typeof forme !== "object") return chiave;
      return riempi(forme[regole.select(n)] ?? forme.other, { n, ...valori });
    }

    return Object.freeze({
      codice: attiva,
      direzione: lingua.direzione,
      lettere: lingua.lettere,
      t,
      tn,
      messaggi: tipo => prendi("messaggi", tipo),
      traguardo: id => prendi("traguardi", id),
      sezione: codiceSezione => prendi("sezioni", codiceSezione),
      testamento: codiceTestamento => prendi("testamenti", codiceTestamento),
      nomeLibro: libro => lingua.libri?.[libro.id] ?? libro.nome,
      data: valore => formattaData(valore, attiva)
    });
  }

  global.QBI18n = Object.freeze({ PREDEFINITA, scegliLingua, riempi, oggiISO, formattaData, crea });
})(window);
