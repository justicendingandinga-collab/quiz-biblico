// Un piccolo motore di test senza dipendenze: test(), verifica.* e il rapporto finale.
// Il rapporto viene scritto nella pagina tra due righe fisse, così esegui-test.ps1 può leggerlo.
(function (global) {
  "use strict";

  const casi = [];
  const test = (nome, fn) => casi.push({ nome, fn });

  const mostra = v => JSON.stringify(v);
  const verifica = {
    vero(valore, messaggio = "doveva essere vero") {
      if (!valore) throw new Error(messaggio);
    },
    uguale(attuale, atteso, messaggio = "") {
      if (attuale !== atteso) throw new Error(`${messaggio} atteso ${mostra(atteso)}, ottenuto ${mostra(attuale)}`.trim());
    },
    ugualeProfondo(attuale, atteso, messaggio = "") {
      if (mostra(attuale) !== mostra(atteso)) throw new Error(`${messaggio} atteso ${mostra(atteso)}, ottenuto ${mostra(attuale)}`.trim());
    },
    lancia(fn, messaggio = "doveva lanciare un errore") {
      try { fn(); } catch (e) { return; }
      throw new Error(messaggio);
    }
  };

  /** Numeri "casuali" ripetibili, per test che non cambiano da un'esecuzione all'altra. */
  function casualeFisso(seme = 1) {
    let s = seme;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function esegui() {
    const righe = [];
    let falliti = 0;
    for (const { nome, fn } of casi) {
      try {
        fn();
        righe.push(`ok    ${nome}`);
      } catch (e) {
        falliti++;
        righe.push(`ERRORE ${nome}\n      ${e.message}`);
      }
    }
    righe.push("", `Superati: ${casi.length - falliti}, falliti: ${falliti}`);
    const pre = document.createElement("pre");
    pre.id = "rapporto";
    pre.textContent = ["=== RAPPORTO ===", ...righe, "=== FINE ==="].join("\n");
    document.body.appendChild(pre);
    document.title = falliti ? `✗ ${falliti} test falliti` : `✓ ${casi.length} test superati`;
  }

  global.test = test;
  global.verifica = verifica;
  global.casualeFisso = casualeFisso;
  global.eseguiTest = esegui;
})(window);
