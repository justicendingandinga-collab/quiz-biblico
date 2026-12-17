// Salvataggio sul dispositivo (localStorage). Nessun dato lascia il dispositivo.
// Le chiavi restano quelle delle versioni precedenti, così chi ha già giocato non perde nulla.
(function (global) {
  "use strict";

  const CHIAVI = Object.freeze({
    nome: "qb-name",
    migliori: "qb-best",
    vecchiPunteggi: "qb-progress",
    riflessioni: "qb-riflessioni",
    errori: "qb-errori",
    versetti: "qb-versetti",
    flag: "qb-flag",
    traguardiVisti: "qb-traguardi",
    lingua: "qb-lingua"
  });

  /** Le riflessioni erano salvate come {t, d}: le porta al formato {testo, data}. */
  function convertiRiflessioni(salvate) {
    const nuove = {};
    for (const id of Object.keys(salvate || {})) {
      const r = salvate[id] || {};
      const testo = r.testo ?? r.t ?? "";
      if (testo.trim()) nuove[id] = { testo, data: r.data ?? r.d ?? "" };
    }
    return nuove;
  }

  /** storage è un oggetto con getItem/setItem (localStorage, o un finto archivio nei test). */
  function crea(storage) {
    const leggi = (chiave, predefinito) => {
      try {
        const valore = JSON.parse(storage.getItem(chiave));
        return valore == null ? predefinito : valore;
      } catch (e) {
        return predefinito;
      }
    };
    const scrivi = (chiave, valore) => {
      try {
        storage.setItem(chiave, JSON.stringify(valore));
      } catch (e) {
        // Archivio pieno o non disponibile: il quiz continua senza salvare.
      }
    };

    function caricaTutto() {
      let migliori = leggi(CHIAVI.migliori, null);
      if (!migliori) {
        migliori = global.QBCore.convertiVecchiPunteggi(leggi(CHIAVI.vecchiPunteggi, {}));
        scrivi(CHIAVI.migliori, migliori);
      }
      const riflessioni = convertiRiflessioni(leggi(CHIAVI.riflessioni, {}));
      return {
        nome: leggi(CHIAVI.nome, ""),
        migliori,
        riflessioni,
        errori: leggi(CHIAVI.errori, []),
        versetti: leggi(CHIAVI.versetti, []),
        flag: leggi(CHIAVI.flag, {}),
        traguardiVisti: leggi(CHIAVI.traguardiVisti, null),
        lingua: leggi(CHIAVI.lingua, "")   // "" = non ancora scelta: si usa quella del browser
      };
    }

    /** campo è un nome di CHIAVI, per esempio salva("errori", [...]). */
    function salva(campo, valore) {
      if (!CHIAVI[campo]) throw new Error(`Campo da salvare sconosciuto: ${campo}`);
      scrivi(CHIAVI[campo], valore);
    }

    return { caricaTutto, salva };
  }

  /** localStorage può essere bloccato (per esempio in navigazione privata): allora non si salva nulla. */
  function archivioDelBrowser() {
    try {
      return global.localStorage;
    } catch (e) {
      return { getItem: () => null, setItem: () => {} };
    }
  }

  global.QBStorage = Object.freeze({ CHIAVI, crea, convertiRiflessioni, archivioDelBrowser });
})(window);
