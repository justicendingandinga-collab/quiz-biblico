// Test del salvataggio (js/storage.js), con un archivio finto al posto di localStorage.
(function () {
  "use strict";
  const { crea, CHIAVI, convertiRiflessioni } = window.QBStorage;

  function archivioFinto(iniziale = {}) {
    const dati = { ...iniziale };
    return {
      dati,
      getItem: k => (k in dati ? dati[k] : null),
      setItem: (k, v) => { dati[k] = String(v); }
    };
  }

  test("storage: valori predefiniti con archivio vuoto", () => {
    const t = crea(archivioFinto()).caricaTutto();
    verifica.ugualeProfondo(t, { nome: "", migliori: {}, riflessioni: {}, errori: [], versetti: [], flag: {}, traguardiVisti: null, lingua: "" });
  });

  test("storage: salva e rilegge con le stesse chiavi di prima", () => {
    const finto = archivioFinto();
    const a = crea(finto);
    a.salva("nome", "Monica");
    a.salva("errori", ["giona:2"]);
    verifica.uguale(finto.dati[CHIAVI.nome], '"Monica"');
    verifica.uguale(CHIAVI.nome, "qb-name");
    const t = crea(finto).caricaTutto();
    verifica.uguale(t.nome, "Monica");
    verifica.ugualeProfondo(t.errori, ["giona:2"]);
  });

  test("storage: converte i vecchi punteggi su 5 e li salva nel nuovo formato", () => {
    const finto = archivioFinto({ "qb-progress": JSON.stringify({ giona: 4 }) });
    verifica.ugualeProfondo(crea(finto).caricaTutto().migliori, { giona: [4, 5] });
    verifica.uguale(finto.dati["qb-best"], JSON.stringify({ giona: [4, 5] }));
  });

  test("storage: i punteggi nuovi hanno la precedenza sui vecchi", () => {
    const finto = archivioFinto({ "qb-progress": "{\"giona\":1}", "qb-best": "{\"giona\":[9,10]}" });
    verifica.ugualeProfondo(crea(finto).caricaTutto().migliori, { giona: [9, 10] });
  });

  test("storage: legge le riflessioni nel vecchio formato {t, d}", () => {
    const vecchie = { giona: { t: "Perdonare", d: "16 dicembre 2026" }, rut: { t: "  " } };
    verifica.ugualeProfondo(convertiRiflessioni(vecchie), { giona: { testo: "Perdonare", data: "16 dicembre 2026" } });
  });

  test("storage: un valore rovinato non blocca il sito", () => {
    const t = crea(archivioFinto({ "qb-errori": "{non è json" })).caricaTutto();
    verifica.ugualeProfondo(t.errori, []);
  });

  test("storage: un archivio che rifiuta di salvare non blocca il sito", () => {
    const pieno = { getItem: () => null, setItem: () => { throw new Error("pieno"); } };
    crea(pieno).salva("nome", "Monica");
  });

  test("storage: un campo sconosciuto è un errore di programmazione", () => {
    verifica.lancia(() => crea(archivioFinto()).salva("inventato", 1));
  });
})();
