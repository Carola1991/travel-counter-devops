(function () { 
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  /* References to the elements that change over time */
  const el = {};

  /* DOM helpers */

  /* Creates an HTML element with attributes and children. */
  function crea(tag, attributi = {}, ...figli) {
    const nodo = document.createElement(tag);
    for (const [chiave, valore] of Object.entries(attributi)) {
      if (chiave === "classe") nodo.className = valore;
      else if (chiave === "testo") nodo.textContent = valore;
      else nodo.setAttribute(chiave, valore);
    }
    nodo.append(...figli);
    return nodo;
  }

  /* Creates an SVG element  */
  function creaSvg(tag, attributi = {}, ...figli) {
    const nodo = document.createElementNS(SVG_NS, tag);
    for (const [chiave, valore] of Object.entries(attributi)) {
      if (chiave === "testo") nodo.textContent = valore;
      else nodo.setAttribute(chiave, valore);
    }
    nodo.append(...figli);
    return nodo;
  }

  function dataDiOggi() {
    return new Date()
      .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
      .toUpperCase();
  }

  /* Passport stamp  */

  function costruisciTimbro() {
    const filtroInchiostro = creaSvg("filter", { id: "inchiostro", x: "-5%", y: "-5%", width: "110%", height: "110%" },
      creaSvg("feTurbulence", { type: "fractalNoise", baseFrequency: "0.8", numOctaves: "2", seed: "7", result: "rumore" }),
      creaSvg("feColorMatrix", {
        in: "rumore", type: "matrix", result: "maschera",
        values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 0 0 0 -0.8"
      }),
      creaSvg("feComposite", { in: "SourceGraphic", in2: "maschera", operator: "in" })
    );

    const defs = creaSvg("defs", {},
      creaSvg("path", { id: "arco-alto",  d: "M32,110 A78,78 0 0,1 188,110" }),
      creaSvg("path", { id: "arco-basso", d: "M22,110 A88,88 0 0,0 198,110" }),
      filtroInchiostro
    );

    el.valore = creaSvg("text", { class: "valore", x: "110", y: "134", "text-anchor": "middle" });
    el.valore.addEventListener("animationend", () => el.valore.classList.remove("scatto"));

    const inchiostro = creaSvg("g", { filter: "url(#inchiostro)" },
      // outer rings
      creaSvg("circle", { cx: "110", cy: "110", r: "104", "stroke-width": "4" }),
      creaSvg("circle", { cx: "110", cy: "110", r: "98",  "stroke-width": "1.5" }),
      // curved text
      creaSvg("text", { class: "arco", "text-anchor": "middle" },
        creaSvg("textPath", { href: "#arco-alto", startOffset: "50%"}, "PASSPORT CONTROL")),
      creaSvg("text", { class: "arco", "text-anchor": "middle" },
        creaSvg("textPath", { href: "#arco-basso", startOffset: "50%" }, "WORLD TRAVELER")),
      // side separators
      creaSvg("circle", { cx: "26",  cy: "110", r: "3", class: "pieno" }),
      creaSvg("circle", { cx: "194", cy: "110", r: "3", class: "pieno" }),
      // inner dashed ring
      creaSvg("circle", { cx: "110", cy: "110", r: "70", "stroke-width": "1.5", "stroke-dasharray": "3 3" }),
      // small plane
      creaSvg("path", {
        class: "pieno", transform: "translate(96 48) scale(.28)",
        d: "M50 6 C55 6 57 14 57 24 L57 40 L92 62 L92 70 L57 58 L57 78 L68 88 L68 94 L50 89 L32 94 L32 88 L43 78 L43 58 L8 70 L8 62 L43 40 L43 24 C43 14 45 6 50 6 Z"
      }),
      // number
      el.valore,
      // date band
      creaSvg("rect", { x: "62", y: "142", width: "96", height: "19", rx: "3", "stroke-width": "2" }),
      creaSvg("text", { class: "data", x: "110", y: "155", "text-anchor": "middle" }, dataDiOggi())
    );

    return creaSvg("svg", {
      class: "timbro", viewBox: "0 0 220 220", role: "img",
      "aria-label": "Passport stamp with the number of countries visited"
    }, defs, inchiostro);
  }

  /*  Barcode  */

  /* Draws a barcode whose bars depend on the counter value. */
  function disegnaBarcode(seme) {
    let s = ((seme + 7) * 2654435761) >>> 0;
    const barre = [];
    let x = 0;
    for (let i = 0; i < 38; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const larghezza = 1 + ((s >>> 24) % 4);
      if (i % 2 === 0) barre.push(creaSvg("rect", { x, y: 0, width: larghezza, height: 40 }));
      x += larghezza;
    }
    el.barcode.setAttribute("viewBox", `0 0 ${x} 40`);
    el.barcode.replaceChildren(...barre);
  }

  /*  Interface building  */

  function costruisciIntestazione() {
    const logo = crea("img", { src: "assets/img/compass.jpg", alt: "", width: "40", height: "40" });
    const titoli = crea("div", { classe: "marchio" },
      crea("h1", { classe: "titolo", testo: "Travels Counter" })
    );
    const badge = crea("span", { classe: "badge", testo: "Admit one" });
    return crea("header", { classe: "ticket-testa" }, logo, titoli, badge);
  }

  function costruisciNomeMeta(alCambio) {
    el.nome = crea("input", {
      classe: "nome-meta", id: "nome-contatore", type: "text",
      maxlength: String(Counter.LUNGHEZZA_MAX_NOME)
    });
    el.nome.addEventListener("input", () => alCambio(el.nome.value));
    return crea("div", { classe: "campo" },
      crea("label", { classe: "etichetta", for: "nome-contatore", testo: "Counter" }),
      el.nome
    );
  }

  function costruisciGrado() {
    el.grado = crea("p", { classe: "grado" });
    return crea("div", { classe: "campo campo-grado" },
      crea("span", { classe: "etichetta", testo: "Rank" }),
      el.grado
    );
  }

  function costruisciComandi(alMeno, alPiu) {
    el.meno = crea("button", { classe: "btn-conta meno", type: "button", "aria-label": "Remove a country", testo: "−" });
    el.piu  = crea("button", { classe: "btn-conta piu",  type: "button", "aria-label": "Add a country",    testo: "+" });
    el.meno.addEventListener("click", alMeno);
    el.piu.addEventListener("click", alPiu);
    return crea("div", { classe: "comandi" }, el.meno, el.piu);
  }

  function costruisciOpzioni(passi, alPasso, alAzzera) {
    el.passi = passi.map((p) => {
      const bottone = crea("button", { type: "button", testo: "×" + p });
      bottone.dataset.passo = p;
      bottone.addEventListener("click", () => alPasso(p));
      return bottone;
    });
    const gruppoPasso = crea("div", { classe: "passo", role: "group", "aria-label": "Counting step" },
      crea("span", { testo: "Step" }), ...el.passi);

    const azzera = crea("button", { classe: "azzera", type: "button", testo: "Reset" });
    azzera.addEventListener("click", alAzzera);

    return crea("div", { classe: "opzioni" }, gruppoPasso, azzera);
  }

  function costruisciCodice() {
    el.barcode = creaSvg("svg", { class: "barcode", preserveAspectRatio: "none", "aria-hidden": "true" });
    el.numeroBiglietto = crea("span", { classe: "numero-biglietto" });
    return crea("div", { classe: "codice" }, el.barcode, el.numeroBiglietto);
  }

  /* Mounts the whole interface inside the container.*/
  /* callback: { incrementa, decrementa, azzera, cambiaPasso, cambiaNome }.*/
  function monta(contenitore, passi, callback) {
    const principale = crea("section", { classe: "ticket-principale" },
      costruisciIntestazione(),
      crea("div", { classe: "striscia" }),
      crea("div", { classe: "ticket-corpo" },
        costruisciNomeMeta(callback.cambiaNome),
        costruisciTimbro(),
        costruisciGrado(),
        costruisciComandi(callback.decrementa, callback.incrementa)
      )
    );

    const tagliando = crea("footer", { classe: "ticket-tagliando" },
      costruisciOpzioni(passi, callback.cambiaPasso, callback.azzera),
      costruisciCodice(),
      crea("p", { classe: "suggerimento", testo: "Keyboard: + or ↑ adds, − or ↓ removes, 0 resets." })
    );

    contenitore.replaceChildren(crea("div", { classe: "ticket" }, principale, tagliando));
  }

  /*  View updates  */

  function mostraValore(valore, conAnimazione) {
    el.valore.textContent = valore;
    if (conAnimazione) {
      el.valore.classList.remove("scatto");
      void el.valore.getBoundingClientRect(); // restarts the animation
      el.valore.classList.add("scatto");
    }
  }

  /* Aligns the view with the current state. */
  function aggiorna(stato, grado, puoDec, puoInc, conAnimazione = false) {
    mostraValore(stato.valore, conAnimazione);
    el.grado.textContent = grado;
    el.meno.disabled = !puoDec;
    el.piu.disabled = !puoInc;
    if (document.activeElement !== el.nome) el.nome.value = stato.nome;
    el.passi.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.passo) === stato.passo)));
    disegnaBarcode(stato.valore);
    el.numeroBiglietto.textContent = `No. ${String(stato.valore).padStart(4, "0")}-TC`;
    document.title = `${stato.valore} · Travels Counter`;
  }

  window.UI = { monta, aggiorna };
})();