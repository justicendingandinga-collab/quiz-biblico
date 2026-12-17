// Test di js/i18n.js su lingue finte: scelta della lingua, testi, plurali, riserva in italiano, date.
(function () {
  "use strict";
  const I = window.QBI18n;
  const LINGUE = {
    it: {
      direzione: "ltr", lettere: "ABCD",
      testi: { ciao: "Ciao, {nome}!", solo: "solo in italiano", libri: { one: "{n} libro", other: "{n} libri" } },
      messaggi: { giusta: ["Brava/o {nome}"] },
      traguardi: { primo: ["Primo passo", "Gioca un libro"] },
      sezioni: { pen: "Pentateuco" },
      testamenti: { at: ["Antico Testamento", "39 libri"] }
    },
    ar: {
      direzione: "rtl", lettere: "أبجد",
      testi: { ciao: "مرحبا {nome}", libri: { zero: "0", one: "1", two: "2", few: "{n} ق", many: "{n} ك", other: "{n} أ" } },
      sezioni: { pen: "التوراة" },
      libri: { genesi: "التكوين" }
    }
  };

  test("i18n: sceglie la prima lingua del browser che conosce", () => {
    verifica.uguale(I.scegliLingua(["de-DE", "fr-BE", "en"], ["it", "fr", "en"]), "fr");
    verifica.uguale(I.scegliLingua(["EN-us"], ["it", "en"]), "en");
  });

  test("i18n: senza lingue note (o senza preferenze) usa l'italiano", () => {
    verifica.uguale(I.scegliLingua(["de", "ja"], ["it", "fr"]), "it");
    verifica.uguale(I.scegliLingua(undefined, ["it", "fr"]), "it");
  });

  test("i18n: una lingua sconosciuta diventa italiano", () => {
    const T = I.crea(LINGUE, "xx");
    verifica.uguale(T.codice, "it");
    verifica.uguale(T.direzione, "ltr");
  });

  test("i18n: t riempie i segnaposto e lascia quelli senza valore", () => {
    const T = I.crea(LINGUE, "it");
    verifica.uguale(T.t("ciao", { nome: "Monica" }), "Ciao, Monica!");
    verifica.uguale(T.t("ciao"), "Ciao, {nome}!");
    verifica.uguale(I.riempi("{a}+{a}={b}", { a: 1, b: 0 }), "1+1=0");
  });

  test("i18n: un testo che manca nella lingua arriva dall'italiano; una chiave inesistente torna com'è", () => {
    const T = I.crea(LINGUE, "ar");
    verifica.uguale(T.t("solo"), "solo in italiano");
    verifica.uguale(T.t("chiaveCheNonEsiste"), "chiaveCheNonEsiste");
    verifica.ugualeProfondo(T.traguardo("primo"), ["Primo passo", "Gioca un libro"]);
  });

  test("i18n: arabo da destra a sinistra, con le sue lettere per le risposte", () => {
    const T = I.crea(LINGUE, "ar");
    verifica.uguale(T.direzione, "rtl");
    verifica.uguale(Array.from(T.lettere).length, 4);
  });

  test("i18n: plurali italiani (1 libro, 2 libri, 0 libri)", () => {
    const T = I.crea(LINGUE, "it");
    verifica.uguale(T.tn("libri", 1), "1 libro");
    verifica.uguale(T.tn("libri", 2), "2 libri");
    verifica.uguale(T.tn("libri", 0), "0 libri");
  });

  test("i18n: plurali arabi con le forme zero, one, two, few, many, other", () => {
    const T = I.crea(LINGUE, "ar");
    verifica.ugualeProfondo([0, 1, 2, 3, 11, 100].map(n => T.tn("libri", n)), ["0", "1", "2", "3 ق", "11 ك", "100 أ"]);
  });

  test("i18n: nome del libro tradotto, altrimenti quello italiano", () => {
    const T = I.crea(LINGUE, "ar");
    verifica.uguale(T.nomeLibro({ id: "genesi", nome: "Genesi" }), "التكوين");
    verifica.uguale(T.nomeLibro({ id: "esodo", nome: "Esodo" }), "Esodo");
    verifica.uguale(I.crea(LINGUE, "it").nomeLibro({ id: "genesi", nome: "Genesi" }), "Genesi");
  });

  test("i18n: sezioni e testamenti con riserva in italiano", () => {
    verifica.uguale(I.crea(LINGUE, "ar").sezione("pen"), "التوراة");
    verifica.ugualeProfondo(I.crea(LINGUE, "ar").testamento("at"), ["Antico Testamento", "39 libri"]);
  });

  test("i18n: oggiISO scrive la data come anno-mese-giorno", () => {
    verifica.uguale(I.oggiISO(new Date(2026, 11, 7)), "2026-12-07");
  });

  test("i18n: le date ISO si mostrano nella lingua, quelle vecchie restano com'erano", () => {
    verifica.uguale(I.formattaData("2026-12-17", "it"), "17 dicembre 2026");
    verifica.uguale(I.formattaData("2026-12-17", "en"), "December 17, 2026");
    verifica.uguale(I.formattaData("3 marzo 2025", "fr"), "3 marzo 2025");
    verifica.uguale(I.formattaData("", "it"), "");
  });
})();
