// Interfaccia del Quiz biblico: disegna le schermate e risponde ai clic.
// La logica sta in core.js, il salvataggio in storage.js, le lingue in i18n.js e lang/*.js.
(function () {
  "use strict";

  const C = window.QBCore;
  const { FASE } = C;
  const I18N = window.QBI18n;
  const LINGUE = window.QB_LINGUE;
  const LIBRI = window.QB_LIBRI;
  const { sezioni: SEZIONI, testamenti: TESTAMENTI } = window.QB_SEZIONI;
  const archivio = window.QBStorage.crea(window.QBStorage.archivioDelBrowser());
  const dati = archivio.caricaTutto();
  const DIARIO = "diario";
  const LETTERE_LATINE = "ABCD";
  const DURATA_AVVISO_MS = 4500;
  // Schede e domande dei libri esistono solo in italiano: lo si dice al browser (lettura, sillabazione, direzione).
  const CONTENUTO = 'lang="it" dir="ltr"';

  let T = I18N.crea(LINGUE, dati.lingua || I18N.scegliLingua(navigator.languages, Object.keys(LINGUE)));
  let stato = null;        // quiz in corso, oppure { id: DIARIO }; null = scaffale
  let cambioNome = false;

  // --- Utilità ---

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nomeHtml = () => esc(dati.nome);
  const nomeDi = libro => T.nomeLibro(libro);
  const coloreDi = libro => SEZIONI[libro.sezione].colore;
  const libroDelQuiz = () => (stato && C.isQuizDiLibro(stato.id) ? C.trovaLibro(LIBRI, stato.id) : null);
  const vaiSu = () => window.scrollTo({ top: 0 });

  /** Sceglie a caso un incoraggiamento; si salva solo tipo e numero, così cambia lingua insieme al sito. */
  const scegliMessaggio = tipo => ({ tipo, i: Math.floor(Math.random() * T.messaggi(tipo).length) });
  function testoMessaggio({ tipo, i }) {
    const frasi = T.messaggi(tipo);
    return I18N.riempi(frasi[i] ?? frasi[0], { nome: nomeHtml() });
  }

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

  // --- Lingua ---

  function preparaSceltaLingua() {
    const opzioni = Object.keys(LINGUE)
      .map(c => `<option value="${c}" lang="${c}">${esc(LINGUE[c].nome)}</option>`).join("");
    for (const scelta of document.querySelectorAll("select.lingua")) scelta.innerHTML = opzioni;
  }

  /** Mette nella pagina i testi fissi (attributi data-t…), la lingua e la direzione di lettura. */
  function applicaLingua() {
    const radice = document.documentElement;
    radice.lang = T.codice;
    radice.dir = T.direzione;
    document.title = T.t("titolo");
    for (const el of document.querySelectorAll("[data-t]")) el.textContent = T.t(el.dataset.t);
    for (const el of document.querySelectorAll("[data-t-placeholder]")) el.placeholder = T.t(el.dataset.tPlaceholder);
    for (const el of document.querySelectorAll("[data-t-aria]")) el.setAttribute("aria-label", T.t(el.dataset.tAria));
    for (const scelta of document.querySelectorAll("select.lingua")) scelta.value = T.codice;
  }

  function cambiaLingua(codice) {
    T = I18N.crea(LINGUE, codice);
    dati.lingua = T.codice;
    archivio.salva("lingua", dati.lingua);
    applicaLingua();
    disegna();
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
    const nomi = nuovi.map(t => esc(T.traguardo(t.id)[0])).join(", ");
    avviso(`${T.tn("nuoviTraguardi", nuovi.length, { nome: nomeHtml() })} <b>${nomi}</b>`);
  }

  // --- Scaffale (home) ---

  function disegnaHome() {
    const { giocati, giuste } = C.statistiche(LIBRI, dati.migliori);
    const errori = C.domandeDaChiavi(LIBRI, dati.errori).length;
    $("hello").textContent = T.t("saluto", { nome: dati.nome });
    $("sLib").textContent = giocati;
    $("sLibTesto").textContent = T.t("statLibri", { tot: LIBRI.length });
    $("sOk").textContent = giuste;
    $("sRif").textContent = C.riflessioniScritte(LIBRI, dati.riflessioni);
    $("meter").style.width = `${giocati / LIBRI.length * 100}%`;
    $("toErrori").hidden = !errori;
    $("toErrori").textContent = T.t("ripassaErrori", { n: errori });
    disegnaVersettoDelGiorno();
    disegnaTraguardi(errori);
    disegnaScaffale();
    controllaTraguardi();
  }

  function disegnaVersettoDelGiorno() {
    const libro = C.versettoDelGiorno(LIBRI, new Date());
    const box = $("votd");
    box.dataset.id = libro.id;
    box.innerHTML = `<small>${esc(T.t("versettoGiorno", { libro: nomeDi(libro) }))}</small><span ${CONTENUTO}>${esc(libro.versetto)}</span>`;
    box.setAttribute("aria-label", T.t("versettoGiornoAria", { libro: nomeDi(libro), versetto: libro.versetto }));
  }

  function disegnaTraguardi(errori) {
    const lista = C.traguardi(LIBRI, dati, SEZIONI);
    const fatti = lista.filter(t => t.raggiunto).length;
    const intro = fatti
      ? T.t("traguardiIntro", { nome: nomeHtml(), n: fatti, tot: lista.length })
      : T.t("traguardiNessuno");
    $("goals").innerHTML = `<h2>${T.t("traguardiTitolo")}</h2><p>${intro}</p>
      <div class="badges">${lista.map(t => schedaTraguardo(t, errori)).join("")}</div>`;
  }

  function schedaTraguardo(t, errori) {
    const [nome, descrizione] = T.traguardo(t.id);
    const avanzamento = t.raggiunto ? ` · ${T.t("fatto")}` : ` · ${Math.min(t.valore, t.obiettivo)}/${t.obiettivo}`;
    const corpo = `<span class="ico" aria-hidden="true">${t.simbolo}</span><div><b>${esc(nome)}</b><small>${esc(descrizione)}${avanzamento}`;
    const classe = `badge${t.raggiunto ? " on" : ""}`;
    if (t.id !== "rip") return `<div class="${classe}">${corpo}</small></div></div>`;
    // Il traguardo del ripasso è anche la porta d'ingresso al ripasso.
    const nota = errori ? T.tn("daRipassare", errori) : T.t("nessunErrore");
    return `<button class="${classe}" data-azione="ripasso">${corpo} · ${nota}</small></div></button>`;
  }

  function disegnaScaffale() {
    const cercato = $("cerca").value.trim().toLowerCase();
    $("shelves").innerHTML = TESTAMENTI.map(t => {
      const [nome, descrizione] = T.testamento(t);
      return `<section class="test"><h2>${esc(nome)}</h2><p>${esc(descrizione)}</p><div class="shelf">
      ${Object.keys(SEZIONI).filter(s => SEZIONI[s].testamento === t).map(s => ripiano(s, cercato)).join("")}
      </div></section>`;
    }).join("");
  }

  function ripiano(codice, cercato) {
    const libri = LIBRI.filter(l => l.sezione === codice);
    return `<div class="sec"><h3><span class="dot" style="background:${SEZIONI[codice].colore}"></span>${esc(T.sezione(codice))} <small>${libri.length}</small></h3>
      <div class="row">${libri.map(l => dorso(l, cercato)).join("")}</div></div>`;
  }

  /** Si trova un libro sia col nome nella lingua scelta sia con quello italiano. */
  const corrisponde = (libro, cercato) =>
    [nomeDi(libro), libro.nome].some(n => n.toLowerCase().includes(cercato));

  function dorso(libro, cercato) {
    const migliore = dati.migliori[libro.id];
    const accesi = C.pallini(migliore);
    const nome = esc(nomeDi(libro));
    const classi = ["spine"];
    if (cercato && !corrisponde(libro, cercato)) classi.push("dim");
    if (C.libroCompleto(libro, migliore)) classi.push("done");
    const etichetta = nome + (migliore ? `, ${T.t("migliore", { g: migliore[0], t: migliore[1] })}` : "");
    const punti = [0, 1, 2, 3, 4].map(i => `<i class="${i < accesi ? "on" : ""}"></i>`).join("");
    return `<span class="slot"><button class="${classi.join(" ")}" style="--c:${coloreDi(libro)};height:${C.altezzaDorso(libro.capitoli)}px"
      data-azione="apri" data-id="${libro.id}" title="${nome}" aria-label="${etichetta}"><span>${nome}</span><em>${punti}</em></button></span>`;
  }

  // --- Schermate del quiz ---

  function disegnaTestata() {
    const libro = libroDelQuiz();
    $("qhead").style.setProperty("--c", libro ? coloreDi(libro) : "var(--wine)");
    $("steps").hidden = stato.fase !== FASE.DOMANDA;
    if (stato.id === C.RIPASSO) {
      $("qTitle").textContent = T.t("ripassoTitolo");
      $("qSub").textContent = T.tn("ripassoSotto", stato.domande.length);
    } else if (stato.id === C.QUIZ_MISTO) {
      $("qTitle").textContent = T.t("mistoTitolo");
      $("qSub").textContent = T.t("mistoSotto");
    } else {
      $("qTitle").textContent = nomeDi(libro);
      $("qSub").textContent = `${T.sezione(libro.sezione)} · ${T.tn("capitoli", libro.capitoli)} · ${libro.tema}`;
    }
  }

  const SCHERMATE = {
    [FASE.SCHEDA]: schermataScheda,
    [FASE.VERSETTO]: schermataVersetto,
    [FASE.DOMANDA]: schermataDomanda,
    [FASE.RIFLESSIONE]: schermataRiflessione,
    [FASE.FINE]: schermataFine
  };

  const notaLingua = () =>
    (T.codice === I18N.PREDEFINITA ? "" : `<p class="nota-lingua">${T.t("contenutoNonTradotto")}</p>`);

  const bottoneInizia = libro =>
    `<button class="btn wine" data-azione="iniziaDomande">${T.tn("iniziaQuiz", libro.domande.length)}</button>`;

  function schermataScheda(libro) {
    const memorizzato = dati.versetti.includes(libro.id) ? "✓ " : "";
    $("qBody").innerHTML = `<div class="intro" style="--c:${coloreDi(libro)}">
      ${notaLingua()}
      <div class="facts">
        <div class="fact"><small>${T.t("autore")}</small><div ${CONTENUTO}>${esc(libro.autore)}</div></div>
        <div class="fact"><small>${T.t("epoca")}</small><div ${CONTENUTO}>${esc(libro.epoca)}</div></div>
        <div class="fact"><small>${T.t("tema")}</small><div ${CONTENUTO}>${esc(libro.tema)}</div></div>
      </div>
      <p class="sum" ${CONTENUTO}>${esc(libro.sintesi)}</p>
      <blockquote class="key" ${CONTENUTO}>${esc(libro.versetto)}</blockquote>
      <div class="tools">
        ${bottoneInizia(libro)}
        <button class="btn ghost" data-azione="giocoVersetto">${memorizzato}${T.t("memorizza")}</button>
      </div>
      <p class="ref spaced">${T.t("schedaNota", { nome: nomeHtml() })}</p>
    </div>`;
    $("qBody").querySelector("[data-azione=iniziaDomande]").focus();
  }

  function schermataVersetto(libro) {
    if (!stato.gioco) stato.gioco = C.nuovoGiocoVersetto(libro.versetto);
    const g = stato.gioco;
    const finito = C.versettoCompleto(g);
    const rif = C.riferimentoVersetto(libro.versetto);
    const composto = g.posate
      ? `<span ${CONTENUTO}>${esc(g.parole.slice(0, g.posate).join(" "))}</span>`
      : `<span class="ph">${T.t("versettoVuoto")}</span>`;
    const esito = T.t(g.sbagli === 0 ? "versettoPerfetto" : "versettoFatto", { nome: nomeHtml() });
    const sotto = finito
      ? `<p class="esito"><strong>${esito}</strong> ${T.t("versettoRipeti")}</p>
         <div class="tools">${bottoneInizia(libro)}<button class="btn ghost" data-azione="rifaiVersetto">${T.t("rifallo")}</button></div>`
      : `<div class="chips" ${CONTENUTO}>${g.mostrate.map(i => {
          const usata = g.usate.includes(i);
          return `<button class="chip${usata ? " used" : ""}" data-azione="parola" data-i="${i}" ${usata ? "disabled" : ""}>${esc(g.parole[i])}</button>`;
        }).join("")}</div>
         <div class="tools"><button class="btn ghost" data-azione="iniziaDomande">${T.t("saltaEInizia")}</button></div>`;
    $("qBody").innerHTML = `<div class="verse">
      <div class="qn">${T.t("versettoTitolo")}${rif ? ` · ${esc(rif)}` : ""}</div>
      ${finito ? "" : `<p class="ref">${T.t("versettoIstruzioni")}</p>`}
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
    const testoAvanti = T.t(!ultima ? "avanti" : C.isQuizDiLibro(stato.id) ? "ultimaTappa" : "vediRisultato");
    const lettere = Array.from(T.lettere);
    const bottoni = ordine.map((k, n) => {
      const classe = !risposto ? "" : k === 0 ? " right" : n === stato.scelta ? " wrong" : "";
      return `<button class="opt${classe}" data-azione="rispondi" data-n="${n}" ${risposto ? "disabled" : ""}><b>${lettere[n]}</b><span ${CONTENUTO}>${esc(opz[k])}</span></button>`;
    }).join("");
    const esito = !risposto ? "" : `<div class="fb ${giusta ? "ok" : "ko"}"><div><strong>${testoMessaggio(stato.commento)}</strong>
      ${giusta ? "" : `<div>${T.t("rispostaGiusta", { r: `<span ${CONTENUTO}>${esc(d.giusta)}</span>` })}</div>`}
      <div class="ref">${T.t("riferimento", { r: esc(d.rif) })}</div></div>
      <button class="btn wine" data-azione="avanti">${testoAvanti}</button></div>`;
    $("qBody").innerHTML = `<div class="card">
      ${notaLingua()}
      <div class="qn">${T.t("domandaNumero", { i: stato.corrente + 1, n: stato.domande.length })}</div>
      ${C.isQuizDiLibro(stato.id) ? "" : `<div class="from">${esc(nomeDi(LIBRI[li]))}</div>`}
      <div class="qt" ${CONTENUTO}>${esc(d.testo)}</div>
      <div class="opts">${bottoni}</div>
      ${esito}
    </div>`;
    if (risposto) $("qBody").querySelector("[data-azione=avanti]").focus();
  }

  function schermataRiflessione(libro) {
    const salvata = dati.riflessioni[libro.id];
    $("qBody").innerHTML = `<div class="card open">
      <div class="qn">${T.t("perRiflettere")}</div>
      <h2 ${CONTENUTO}>${esc(libro.riflessione.domanda)}</h2>
      <p class="ref">${T.t("riflessioneNota", { nome: nomeHtml() })}</p>
      <textarea id="rifl" dir="auto" aria-label="${esc(T.t("riflessioneAria"))}" placeholder="${esc(T.t("riflessionePlaceholder"))}"></textarea>
      <div class="saved">${salvata ? esc(T.t("riflessioneSalvata", { data: T.data(salvata.data) })) : ""}</div>
      <details><summary>${T.t("spunti")}</summary><ul ${CONTENUTO}>${libro.riflessione.spunti.map(p => `<li>${esc(p)}</li>`).join("")}</ul></details>
      <div class="tools">
        <button class="btn wine" data-azione="salvaRiflessione">${T.t("salvaERisultato")}</button>
        <button class="btn ghost" data-azione="saltaRiflessione">${T.t("saltaPerOra")}</button>
      </div>
    </div>`;
    $("rifl").value = stato.bozza ?? (salvata ? salvata.testo : "");
  }

  function schermataFine(libro) {
    const giuste = C.contaGiuste(stato);
    const totale = stato.domande.length;
    if (!stato.messaggioFinale) stato.messaggioFinale = scegliMessaggio(C.livelloRisultato(giuste, totale));
    const prossimo = libro ? C.prossimoLibro(LIBRI, libro.id) : null;
    const mia = libro && dati.riflessioni[libro.id];
    const ripasso = stato.domande.map(([li, di], i) => {
      const d = LIBRI[li].domande[di];
      return `<div class="${stato.risposte[i] ? "" : "x"}"><b>${stato.risposte[i] ? "✓" : "✗"}</b> <span ${CONTENUTO}>${esc(d.testo)}<br><span class="ref">${esc(d.giusta)} · ${esc(d.rif)}</span></span></div>`;
    }).join("");
    $("qBody").innerHTML = `<div class="end">
      <div class="big" dir="ltr">${giuste}/${totale}</div>
      <p>${testoMessaggio(stato.messaggioFinale)}</p>
      <div class="tools">
        <button class="btn wine" data-azione="ripeti">${T.t("ripeti")}</button>
        ${prossimo ? `<button class="btn ghost" data-azione="apri" data-id="${prossimo.id}">${esc(T.t("prossimo", { libro: nomeDi(prossimo) }))}</button>` : ""}
        <button class="btn ghost" data-azione="home">${T.t("vaiScaffale")}</button>
      </div>
      ${mia ? `<div class="myref"><small>${esc(T.t("laTuaRiflessione", { data: T.data(mia.data) }))}</small><p dir="auto">${esc(mia.testo)}</p></div>` : ""}
      <div class="review">${ripasso}</div>
    </div>`;
  }

  function schermataDiario() {
    $("qhead").style.setProperty("--c", "var(--wine)");
    $("qTitle").textContent = T.t("diarioTitolo");
    $("steps").hidden = true;
    const libri = LIBRI.filter(l => dati.riflessioni[l.id]);
    $("qSub").textContent = libri.length
      ? T.tn("diarioSotto", libri.length, { nome: dati.nome })
      : T.t("diarioSottoVuoto", { nome: dati.nome });
    $("qBody").innerHTML = `<div class="diary">${libri.length ? libri.map(voceDiario).join("")
      : `<p>${T.t("diarioVuoto")}</p>
         <div class="tools"><button class="btn wine" data-azione="home">${T.t("vaiScaffale")}</button></div>`}</div>`;
  }

  function voceDiario(libro) {
    const r = dati.riflessioni[libro.id];
    return `<article class="entry">
      <h3><span class="dot" style="background:${coloreDi(libro)}"></span>${esc(nomeDi(libro))}</h3>
      <div class="q" ${CONTENUTO}>${esc(libro.riflessione.domanda)}</div>
      <p dir="auto">${esc(r.testo)}</p>
      <div class="ref">${esc(T.data(r.data))}</div>
      <div class="tools"><button class="btn ghost small" data-azione="apri" data-id="${libro.id}">${T.t("rifaiQuiz")}</button></div>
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
    stato.commento = scegliMessaggio(giusta ? "giusta" : "sbagliata");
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
      // La data si salva come "2026-12-17" e si mostra nella lingua scelta.
      dati.riflessioni = { ...dati.riflessioni, [stato.id]: { testo, data: I18N.oggiISO() } };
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
    avviso(T.t("nessunErroreAvviso", { nome: nomeHtml() }));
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

  /** Risposta da tastiera: lettere della lingua (A–D, أ ب ج د), lettere latine o cifre 1–4. */
  function rispostaDaTasto(tasto) {
    const t = tasto.toUpperCase();
    if (t.length !== 1) return -1;
    return [Array.from(T.lettere), Array.from(LETTERE_LATINE), ["1", "2", "3", "4"]]
      .map(serie => serie.indexOf(t)).find(i => i >= 0) ?? -1;
  }

  document.addEventListener("keydown", e => {
    if (!stato || stato.fase !== FASE.DOMANDA || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const n = rispostaDaTasto(e.key);
    if (stato.scelta === null && n >= 0) scegliRisposta(n);
    else if (e.key === "Enter" && stato.scelta !== null && document.activeElement?.dataset.azione !== "avanti") prossimaDomanda();
  });

  document.addEventListener("input", e => {
    if (e.target.id === "rifl" && stato) {
      stato.bozza = e.target.value;
      salvaPerRicarica();
    }
  });

  document.addEventListener("change", e => {
    if (e.target.matches("select.lingua")) cambiaLingua(e.target.value);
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
  // La chiave "quiz" sostituisce la vecchia "stato": le istantanee salvate prima delle lingue vengono ignorate.

  function salvaPerRicarica() {
    window.claude?.hot?.snapshot?.(() => ({ quiz: stato, cerca: $("cerca").value, cambioNome }));
  }

  function avvia(salvato = {}) {
    preparaSceltaLingua();
    applicaLingua();
    if (salvato.cerca) $("cerca").value = salvato.cerca;
    cambioNome = Boolean(salvato.cambioNome);
    const id = decodeURIComponent(location.hash.slice(1));
    if (salvato.quiz && salvato.quiz.id === id) {
      stato = salvato.quiz;
      disegna();
    } else {
      seguiIndirizzo();
    }
  }

  if (window.claude?.hot?.ready) window.claude.hot.ready(d => avvia(d || {}));
  else avvia(window.claude?.hot?.data ?? {});
})();
