// Interfaccia del Quiz biblico: disegna le schermate e risponde ai clic.
// La logica sta in core.js e il salvataggio in storage.js.
(function () {
  "use strict";

  const C = window.QBCore;
  const { FASE } = C;
  const LIBRI = window.QB_LIBRI;
  const { sezioni: SEZIONI, testamenti: TESTAMENTI } = window.QB_SEZIONI;
  const archivio = window.QBStorage.crea(window.QBStorage.archivioDelBrowser());
  const dati = archivio.caricaTutto();
  const DIARIO = "diario";
  const LETTERE = "ABCD";
  const DURATA_AVVISO_MS = 4500;

  let stato = null;        // quiz in corso, oppure { id: DIARIO }; null = scaffale
  let cambioNome = false;

  // --- Testi con il nome di chi gioca (il nome arriva già protetto con esc) ---

  const MESSAGGI = {
    giusta: n => [`Esatto, ${n}!`, `Giusto, ${n}!`, `Ben fatto, ${n}!`, `Ottimo, ${n}!`, `Proprio così, ${n}!`],
    sbagliata: n => [`Non è questa, ${n}: si impara anche così.`, `Quasi, ${n}! Leggi il passo indicato.`, `Niente paura, ${n}: ora lo sai.`],
    perfetto: n => [`Perfetto, ${n}! Hai capito davvero questo libro.`, `Tutto giusto, ${n}! Questo libro ormai lo porti nel cuore.`],
    ottimo: n => [`Molto bene, ${n}! Rileggi i passi delle risposte sbagliate e sarà tutto tuo.`, `Ottimo lavoro, ${n}! Sei sulla strada giusta.`],
    buono: n => [`Buon lavoro, ${n}. Leggi i passi indicati e riprova: ogni volta capirai di più.`, `Ci sei quasi, ${n}. Un'altra lettura e andrà ancora meglio.`],
    inizio: n => [`Non scoraggiarti, ${n}. Leggi il libro con calma, poi riprova: la Parola si scopre un poco alla volta.`, `Ogni inizio conta, ${n}. Prenditi un momento per leggere il libro e torna qui.`]
  };

  // --- Utilità ---

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const aCaso = lista => lista[Math.floor(Math.random() * lista.length)];
  const messaggio = tipo => aCaso(MESSAGGI[tipo](esc(dati.nome)));
  const coloreDi = libro => SEZIONI[libro.sezione].colore;
  const libroDelQuiz = () => (stato && C.isQuizDiLibro(stato.id) ? C.trovaLibro(LIBRI, stato.id) : null);
  const plurale = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
  const vaiSu = () => window.scrollTo({ top: 0 });

  function mostra(vista) {
    for (const id of ["welcome", "home", "quiz"]) $(id).hidden = id !== vista;
  }

  let timerAvviso;
  function avviso(html) {
    const box = $("toast");
    box.innerHTML = html;
    box.hidden = false;
    clearTimeout(timerAvviso);
    timerAvviso = setTimeout(() => { box.hidden = true; }, DURATA_AVVISO_MS);
  }

  function controllaTraguardi() {
    const lista = C.traguardi(LIBRI, dati, SEZIONI);
    if (dati.traguardiVisti === null) {
      // Prima visita con i traguardi: si registrano quelli già meritati, senza annunciarli.
      dati.traguardiVisti = C.idRaggiunti(lista);
      archivio.salva("traguardiVisti", dati.traguardiVisti);
      return;
    }
    const nuovi = C.nuoviTraguardi(lista, dati.traguardiVisti);
    if (!nuovi.length) return;
    dati.traguardiVisti = C.idRaggiunti(lista);
    archivio.salva("traguardiVisti", dati.traguardiVisti);
    const titolo = nuovi.length === 1 ? "Nuovo traguardo" : "Nuovi traguardi";
    avviso(`${titolo}, ${esc(dati.nome)}: <b>${nuovi.map(t => esc(t.nome)).join(", ")}</b>`);
  }

  // --- Scaffale (home) ---

  function disegnaHome() {
    const { giocati, giuste } = C.statistiche(LIBRI, dati.migliori);
    const errori = C.domandeDaChiavi(LIBRI, dati.errori).length;
    $("hello").textContent = `Ciao, ${dati.nome}! Che libro scopriamo oggi?`;
    $("sLib").textContent = giocati;
    $("sOk").textContent = giuste;
    $("sRif").textContent = C.riflessioniScritte(LIBRI, dati.riflessioni);
    $("meter").style.width = `${giocati / LIBRI.length * 100}%`;
    $("toErrori").hidden = !errori;
    $("toErrori").textContent = `Ripassa gli errori · ${errori}`;
    disegnaVersettoDelGiorno();
    disegnaTraguardi(errori);
    disegnaScaffale();
    controllaTraguardi();
  }

  function disegnaVersettoDelGiorno() {
    const libro = C.versettoDelGiorno(LIBRI, new Date());
    const box = $("votd");
    box.dataset.id = libro.id;
    box.innerHTML = `<small>Versetto del giorno · ${esc(libro.nome)}</small><span>${esc(libro.versetto)}</span>`;
    box.setAttribute("aria-label", `Versetto del giorno da ${libro.nome}: ${libro.versetto}. Apri il libro`);
  }

  function disegnaTraguardi(errori) {
    const lista = C.traguardi(LIBRI, dati, SEZIONI);
    const fatti = lista.filter(t => t.raggiunto).length;
    const intro = fatti
      ? `${esc(dati.nome)}, ne hai raggiunti ${fatti} su ${lista.length}. Continua così!`
      : "Gioca il tuo primo libro per sbloccare il primo traguardo.";
    $("goals").innerHTML = `<h2>Traguardi</h2><p>${intro}</p>
      <div class="badges">${lista.map(t => schedaTraguardo(t, errori)).join("")}</div>`;
  }

  function schedaTraguardo(t, errori) {
    const avanzamento = t.raggiunto ? " · fatto" : ` · ${Math.min(t.valore, t.obiettivo)}/${t.obiettivo}`;
    const corpo = `<span class="ico" aria-hidden="true">${t.simbolo}</span><div><b>${esc(t.nome)}</b><small>${esc(t.descrizione)}${avanzamento}`;
    const classe = `badge${t.raggiunto ? " on" : ""}`;
    if (t.id !== "rip") return `<div class="${classe}">${corpo}</small></div></div>`;
    // Il traguardo del ripasso è anche la porta d'ingresso al ripasso.
    const nota = errori ? `${errori} da ripassare →` : "nessun errore per ora";
    return `<button class="${classe}" data-azione="ripasso">${corpo} · ${nota}</small></div></button>`;
  }

  function disegnaScaffale() {
    const cercato = $("cerca").value.trim().toLowerCase();
    $("shelves").innerHTML = Object.keys(TESTAMENTI).map(t => `
      <section class="test"><h2>${TESTAMENTI[t].nome}</h2><p>${TESTAMENTI[t].descrizione}</p><div class="shelf">
      ${Object.keys(SEZIONI).filter(s => SEZIONI[s].testamento === t).map(s => ripiano(s, cercato)).join("")}
      </div></section>`).join("");
  }

  function ripiano(codice, cercato) {
    const libri = LIBRI.filter(l => l.sezione === codice);
    const sez = SEZIONI[codice];
    return `<div class="sec"><h3><span class="dot" style="background:${sez.colore}"></span>${sez.nome} <small>${libri.length}</small></h3>
      <div class="row">${libri.map(l => dorso(l, cercato)).join("")}</div></div>`;
  }

  function dorso(libro, cercato) {
    const migliore = dati.migliori[libro.id];
    const accesi = C.pallini(migliore);
    const classi = ["spine"];
    if (cercato && !libro.nome.toLowerCase().includes(cercato)) classi.push("dim");
    if (C.libroCompleto(libro, migliore)) classi.push("done");
    const etichetta = esc(libro.nome) + (migliore ? `, migliore ${migliore[0]} su ${migliore[1]}` : "");
    const punti = [0, 1, 2, 3, 4].map(i => `<i class="${i < accesi ? "on" : ""}"></i>`).join("");
    return `<span class="slot"><button class="${classi.join(" ")}" style="--c:${coloreDi(libro)};height:${C.altezzaDorso(libro.capitoli)}px"
      data-azione="apri" data-id="${libro.id}" title="${esc(libro.nome)}" aria-label="${etichetta}"><span>${esc(libro.nome)}</span><em>${punti}</em></button></span>`;
  }

  // --- Schermate del quiz ---

  function disegnaTestata() {
    const libro = libroDelQuiz();
    $("qhead").style.setProperty("--c", libro ? coloreDi(libro) : "var(--wine)");
    $("steps").hidden = stato.fase !== FASE.DOMANDA;
    if (stato.id === C.RIPASSO) {
      $("qTitle").textContent = "Ripasso degli errori";
      $("qSub").textContent = `${plurale(stato.domande.length, "domanda sbagliata", "domande sbagliate")} in passato: rispondi giusto e spariscono dalla lista`;
    } else if (stato.id === C.QUIZ_MISTO) {
      $("qTitle").textContent = "Quiz misto";
      $("qSub").textContent = "10 domande prese da tutta la Bibbia";
    } else {
      $("qTitle").textContent = libro.nome;
      $("qSub").textContent = `${SEZIONI[libro.sezione].nome} · ${plurale(libro.capitoli, "capitolo", "capitoli")} · ${libro.tema}`;
    }
  }

  const SCHERMATE = {
    [FASE.SCHEDA]: schermataScheda,
    [FASE.VERSETTO]: schermataVersetto,
    [FASE.DOMANDA]: schermataDomanda,
    [FASE.RIFLESSIONE]: schermataRiflessione,
    [FASE.FINE]: schermataFine
  };

  function schermataScheda(libro) {
    const memorizzato = dati.versetti.includes(libro.id) ? "✓ " : "";
    $("qBody").innerHTML = `<div class="intro" style="--c:${coloreDi(libro)}">
      <div class="facts">
        <div class="fact"><small>Autore</small><div>${esc(libro.autore)}</div></div>
        <div class="fact"><small>Epoca</small><div>${esc(libro.epoca)}</div></div>
        <div class="fact"><small>Tema</small><div>${esc(libro.tema)}</div></div>
      </div>
      <p class="sum">${esc(libro.sintesi)}</p>
      <blockquote class="key">${esc(libro.versetto)}</blockquote>
      <div class="tools">
        <button class="btn wine" data-azione="iniziaDomande">Inizia il quiz · ${libro.domande.length} domande</button>
        <button class="btn ghost" data-azione="giocoVersetto">${memorizzato}Prima memorizza il versetto</button>
      </div>
      <p class="ref spaced">${esc(dati.nome)}, le domande non chiedono solo nomi e numeri: vogliono vedere se hai colto il messaggio del libro.</p>
    </div>`;
    $("qBody").querySelector("[data-azione=iniziaDomande]").focus();
  }

  function schermataVersetto(libro) {
    if (!stato.gioco) stato.gioco = C.nuovoGiocoVersetto(libro.versetto);
    const g = stato.gioco;
    const finito = C.versettoCompleto(g);
    const rif = C.riferimentoVersetto(libro.versetto);
    const composto = g.posate ? esc(g.parole.slice(0, g.posate).join(" ")) : `<span class="ph">Le parole appariranno qui…</span>`;
    const inizia = `<button class="btn wine" data-azione="iniziaDomande">Inizia il quiz · ${libro.domande.length} domande</button>`;
    const sotto = finito
      ? `<p class="esito"><strong>${g.sbagli === 0 ? `Senza nemmeno un errore, ${esc(dati.nome)}!` : `Ce l'hai fatta, ${esc(dati.nome)}!`}</strong> Prova a ripeterlo a memoria durante la giornata.</p>
         <div class="tools">${inizia}<button class="btn ghost" data-azione="rifaiVersetto">Rifallo</button></div>`
      : `<div class="chips">${g.mostrate.map(i => {
          const usata = g.usate.includes(i);
          return `<button class="chip${usata ? " used" : ""}" data-azione="parola" data-i="${i}" ${usata ? "disabled" : ""}>${esc(g.parole[i])}</button>`;
        }).join("")}</div>
         <div class="tools"><button class="btn ghost" data-azione="iniziaDomande">Salta e inizia il quiz</button></div>`;
    $("qBody").innerHTML = `<div class="verse">
      <div class="qn">Memorizza il versetto chiave${rif ? ` · ${esc(rif)}` : ""}</div>
      ${finito ? "" : `<p class="ref">Tocca le parole nell'ordine giusto per ricomporre il versetto.</p>`}
      <div class="built" aria-live="polite">${composto}</div>
      ${sotto}
    </div>`;
  }

  function schermataDomanda() {
    $("steps").innerHTML = stato.domande.map((_, i) => {
      const classe = i < stato.risposte.length ? (stato.risposte[i] ? "ok" : "ko") : i === stato.corrente ? "cur" : "";
      return `<i class="${classe}"></i>`;
    }).join("");
    const [li] = stato.domande[stato.corrente];
    const d = C.domandaCorrente(LIBRI, stato);
    const opz = C.opzioni(d);
    const ordine = stato.ordine[stato.corrente];
    const risposto = stato.scelta !== null;
    const giusta = risposto && ordine[stato.scelta] === 0;
    const ultima = stato.corrente + 1 >= stato.domande.length;
    const testoAvanti = !ultima ? "Avanti →" : C.isQuizDiLibro(stato.id) ? "Ultima tappa: la riflessione →" : "Vedi il risultato";
    const bottoni = ordine.map((k, n) => {
      const classe = !risposto ? "" : k === 0 ? " right" : n === stato.scelta ? " wrong" : "";
      return `<button class="opt${classe}" data-azione="rispondi" data-n="${n}" ${risposto ? "disabled" : ""}><b>${LETTERE[n]}</b><span>${esc(opz[k])}</span></button>`;
    }).join("");
    const esito = !risposto ? "" : `<div class="fb ${giusta ? "ok" : "ko"}"><div><strong>${stato.commento}</strong>
      ${giusta ? "" : `<div>La risposta giusta è: ${esc(d.giusta)}</div>`}<div class="ref">Riferimento: ${esc(d.rif)}</div></div>
      <button class="btn wine" data-azione="avanti">${testoAvanti}</button></div>`;
    $("qBody").innerHTML = `<div class="card">
      <div class="qn">Domanda ${stato.corrente + 1} di ${stato.domande.length}</div>
      ${C.isQuizDiLibro(stato.id) ? "" : `<div class="from">${esc(LIBRI[li].nome)}</div>`}
      <div class="qt">${esc(d.testo)}</div>
      <div class="opts">${bottoni}</div>
      ${esito}
    </div>`;
    if (risposto) $("qBody").querySelector("[data-azione=avanti]").focus();
  }

  function schermataRiflessione(libro) {
    const salvata = dati.riflessioni[libro.id];
    $("qBody").innerHTML = `<div class="card open">
      <div class="qn">Per riflettere</div>
      <h2>${esc(libro.riflessione.domanda)}</h2>
      <p class="ref">Non c'è una risposta giusta o sbagliata, ${esc(dati.nome)}: scrivi con sincerità. Resta solo su questo dispositivo.</p>
      <textarea id="rifl" aria-label="La tua riflessione" placeholder="Scrivi qui la tua riflessione…"></textarea>
      <div class="saved">${salvata ? `Riflessione salvata il ${esc(salvata.data)}` : ""}</div>
      <details><summary>Spunti per aiutarti</summary><ul>${libro.riflessione.spunti.map(p => `<li>${esc(p)}</li>`).join("")}</ul></details>
      <div class="tools">
        <button class="btn wine" data-azione="salvaRiflessione">Salva e vedi il risultato</button>
        <button class="btn ghost" data-azione="saltaRiflessione">Salta per ora</button>
      </div>
    </div>`;
    $("rifl").value = stato.bozza ?? (salvata ? salvata.testo : "");
  }

  function schermataFine(libro) {
    const giuste = C.contaGiuste(stato);
    const totale = stato.domande.length;
    if (!stato.messaggioFinale) stato.messaggioFinale = messaggio(C.livelloRisultato(giuste, totale));
    const prossimo = libro ? C.prossimoLibro(LIBRI, libro.id) : null;
    const mia = libro && dati.riflessioni[libro.id];
    const ripasso = stato.domande.map(([li, di], i) => {
      const d = LIBRI[li].domande[di];
      return `<div class="${stato.risposte[i] ? "" : "x"}"><b>${stato.risposte[i] ? "✓" : "✗"}</b> ${esc(d.testo)}<br><span class="ref">${esc(d.giusta)} · ${esc(d.rif)}</span></div>`;
    }).join("");
    $("qBody").innerHTML = `<div class="end">
      <div class="big">${giuste}/${totale}</div>
      <p>${stato.messaggioFinale}</p>
      <div class="tools">
        <button class="btn wine" data-azione="ripeti">Ripeti</button>
        ${prossimo ? `<button class="btn ghost" data-azione="apri" data-id="${prossimo.id}">Prossimo: ${esc(prossimo.nome)}</button>` : ""}
        <button class="btn ghost" data-azione="home">Torna allo scaffale</button>
      </div>
      ${mia ? `<div class="myref"><small>La tua riflessione · ${esc(mia.data)}</small><p>${esc(mia.testo)}</p></div>` : ""}
      <div class="review">${ripasso}</div>
    </div>`;
  }

  function schermataDiario() {
    $("qhead").style.setProperty("--c", "var(--wine)");
    $("qTitle").textContent = "Le mie riflessioni";
    $("steps").hidden = true;
    const libri = LIBRI.filter(l => dati.riflessioni[l.id]);
    $("qSub").textContent = libri.length
      ? `${dati.nome}, hai scritto ${plurale(libri.length, "riflessione", "riflessioni")}.`
      : `${dati.nome}, qui troverai le risposte alle domande aperte di fine quiz.`;
    $("qBody").innerHTML = `<div class="diary">${libri.length ? libri.map(voceDiario).join("")
      : `<p>Non hai ancora scritto riflessioni. Finisci il quiz di un libro: l'ultima tappa è una domanda per riflettere.</p>
         <div class="tools"><button class="btn wine" data-azione="home">Vai allo scaffale</button></div>`}</div>`;
  }

  function voceDiario(libro) {
    const r = dati.riflessioni[libro.id];
    return `<article class="entry">
      <h3><span class="dot" style="background:${coloreDi(libro)}"></span>${esc(libro.nome)}</h3>
      <div class="q">${esc(libro.riflessione.domanda)}</div>
      <p>${esc(r.testo)}</p>
      <div class="ref">${esc(r.data)}</div>
      <div class="tools"><button class="btn ghost small" data-azione="apri" data-id="${libro.id}">Rifai il quiz</button></div>
    </article>`;
  }

  // --- Disegno e navigazione ---

  function disegna() {
    if (!dati.nome || cambioNome) {
      mostra("welcome");
      $("nome").value = dati.nome;
    } else if (!stato) {
      mostra("home");
      disegnaHome();
    } else if (stato.id === DIARIO) {
      mostra("quiz");
      schermataDiario();
    } else {
      mostra("quiz");
      disegnaTestata();
      SCHERMATE[stato.fase](libroDelQuiz());
    }
    salvaPerRicarica();
  }

  /** Legge l'indirizzo (#genesi, #misto, #errori, #diario) e prepara lo stato. */
  function seguiIndirizzo() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id === DIARIO) stato = { id: DIARIO };
    else if (!id) stato = null;
    else if (!stato || stato.id !== id) stato = C.nuovoQuiz(LIBRI, id, dati.errori);
    disegna();
  }

  function apri(id) {
    if (decodeURIComponent(location.hash.slice(1)) === id) {
      stato = null;
      seguiIndirizzo();
    } else {
      location.hash = id;
    }
    vaiSu();
  }

  function tornaAlloScaffale() {
    history.replaceState(null, "", location.pathname + location.search);
    stato = null;
    disegna();
    vaiSu();
  }

  function cambiaFase(fase) {
    stato.fase = fase;
    disegna();
    vaiSu();
  }

  // --- Azioni ---

  function scegliRisposta(n) {
    const giusta = C.rispondi(stato, n);
    if (giusta === null) return;
    dati.errori = C.aggiornaErrori(dati.errori, C.chiaveErrore(LIBRI, stato.domande[stato.corrente]), giusta);
    archivio.salva("errori", dati.errori);
    stato.commento = messaggio(giusta ? "giusta" : "sbagliata");
    disegna();
  }

  function prossimaDomanda() {
    if (!C.avanza(stato)) return;
    if (stato.fase !== FASE.DOMANDA) registraFineQuiz();
    disegna();
    vaiSu();
  }

  function registraFineQuiz() {
    if (C.isQuizDiLibro(stato.id)) {
      dati.migliori = C.aggiornaMigliore(dati.migliori, stato.id, C.contaGiuste(stato), stato.domande.length);
      archivio.salva("migliori", dati.migliori);
    } else if (stato.id === C.RIPASSO && !dati.flag.ripasso) {
      dati.flag = { ...dati.flag, ripasso: 1 };
      archivio.salva("flag", dati.flag);
    }
    controllaTraguardi();
  }

  function salvaRiflessione() {
    const testo = $("rifl").value.trim();
    if (testo) {
      const data = new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
      dati.riflessioni = { ...dati.riflessioni, [stato.id]: { testo, data } };
      archivio.salva("riflessioni", dati.riflessioni);
    }
    stato.bozza = null;
    cambiaFase(FASE.FINE);
    controllaTraguardi();
  }

  function toccaParola(bottone) {
    const libro = libroDelQuiz();
    if (!C.toccaParola(stato.gioco, Number(bottone.dataset.i))) {
      bottone.classList.remove("no");
      void bottone.offsetWidth; // fa ripartire l'animazione
      bottone.classList.add("no");
      return;
    }
    if (C.versettoCompleto(stato.gioco) && !dati.versetti.includes(libro.id)) {
      dati.versetti = [...dati.versetti, libro.id];
      archivio.salva("versetti", dati.versetti);
    }
    disegna();
    if (C.versettoCompleto(stato.gioco)) controllaTraguardi();
    else document.querySelector(".chip:not(.used)")?.focus();
  }

  function apriRipasso() {
    if (C.domandeDaChiavi(LIBRI, dati.errori).length) return apri(C.RIPASSO);
    avviso(`Non hai ancora errori da ripassare, ${esc(dati.nome)}. Gioca un libro: le domande sbagliate finiranno qui.`);
  }

  const AZIONI = {
    apri: b => apri(b.dataset.id),
    home: tornaAlloScaffale,
    cambiaNome: () => { cambioNome = true; disegna(); $("nome").focus(); },
    ripasso: apriRipasso,
    iniziaDomande: () => cambiaFase(FASE.DOMANDA),
    giocoVersetto: () => cambiaFase(FASE.VERSETTO),
    rifaiVersetto: () => { stato.gioco = null; disegna(); },
    parola: toccaParola,
    rispondi: b => scegliRisposta(Number(b.dataset.n)),
    avanti: prossimaDomanda,
    salvaRiflessione,
    saltaRiflessione: () => { stato.bozza = null; cambiaFase(FASE.FINE); },
    ripeti: () => {
      stato = C.nuovoQuiz(LIBRI, stato.id, dati.errori);
      if (!stato) return tornaAlloScaffale();
      disegna();
      vaiSu();
    }
  };

  document.addEventListener("click", e => {
    const bottone = e.target.closest("[data-azione]");
    if (bottone && !bottone.disabled) AZIONI[bottone.dataset.azione](bottone);
  });

  document.addEventListener("keydown", e => {
    if (!stato || stato.fase !== FASE.DOMANDA || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const lettera = LETTERE.indexOf(e.key.toUpperCase());
    const cifra = "1234".indexOf(e.key);
    if (stato.scelta === null && (lettera >= 0 || cifra >= 0)) scegliRisposta(lettera >= 0 ? lettera : cifra);
    else if (e.key === "Enter" && stato.scelta !== null && document.activeElement?.dataset.azione !== "avanti") prossimaDomanda();
  });

  document.addEventListener("input", e => {
    if (e.target.id === "rifl" && stato) {
      stato.bozza = e.target.value;
      salvaPerRicarica();
    }
  });

  $("nameForm").addEventListener("submit", e => {
    e.preventDefault();
    const nome = C.pulisciNome($("nome").value);
    if (!nome) return;
    dati.nome = nome;
    archivio.salva("nome", nome);
    cambioNome = false;
    seguiIndirizzo();
    vaiSu();
  });

  $("cerca").addEventListener("input", disegnaScaffale);
  window.addEventListener("hashchange", seguiIndirizzo);

  // --- Ricarica a caldo su Claude: lo stato sopravvive quando la pagina viene aggiornata ---

  function salvaPerRicarica() {
    window.claude?.hot?.snapshot?.(() => ({ stato, cerca: $("cerca").value, cambioNome }));
  }

  function avvia(salvato = {}) {
    if (salvato.cerca) $("cerca").value = salvato.cerca;
    cambioNome = Boolean(salvato.cambioNome);
    const id = decodeURIComponent(location.hash.slice(1));
    if (salvato.stato && salvato.stato.id === id) {
      stato = salvato.stato;
      disegna();
    } else {
      seguiIndirizzo();
    }
  }

  if (window.claude?.hot?.ready) window.claude.hot.ready(d => avvia(d || {}));
  else avvia(window.claude?.hot?.data ?? {});
})();
