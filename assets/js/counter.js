(function () { 
  "use strict";

  const MIN = 0;
  const MAX = 999;
  const PASSI_AMMESSI = [1, 5, 10];
  const NOME_PREDEFINITO = "Countries Visited in the Last Year";
  const LUNGHEZZA_MAX_NOME = 48;

  /* Traveler ranks: minimum value → title */
  const GRADI = [
    { da: 0,  titolo: "Traveler work in progress" },
    { da: 1,  titolo: "Ready to go" },
    { da: 5,  titolo: "Tourist" },
    { da: 10, titolo: "Explorer" },
    { da: 25, titolo: "Globetrotter" }
  ];

  const stato = {
    valore: 0,
    passo: 1,
    nome: NOME_PREDEFINITO
  };

  /*  Utilities  */

  function limita(numero) {
    return Math.min(MAX, Math.max(MIN, numero));
  }

  /*  Reading the state  */

  function leggi() {
    return { ...stato };
  }

  function puoIncrementare() {
    return stato.valore < MAX;
  }

  function puoDecrementare() {
    return stato.valore > MIN;
  }

  function grado() {
    let trovato = GRADI[0];
    for (const g of GRADI) {
      if (stato.valore >= g.da) trovato = g;
    }
    return trovato.titolo;
  }

  /*  Changing the state  */

  function incrementa() {
    stato.valore = limita(stato.valore + stato.passo);
  }

  function decrementa() {
    stato.valore = limita(stato.valore - stato.passo);
  }

  function azzera() {
    stato.valore = 0;
  }

  function impostaPasso(passo) {
    if (PASSI_AMMESSI.includes(passo)) stato.passo = passo;
  }

  function impostaNome(nome) {
    stato.nome = String(nome).trim().slice(0, LUNGHEZZA_MAX_NOME) || NOME_PREDEFINITO;
  }

  /* Restores a saved state, validating every field. */
  function ripristina(salvato) {
    if (!salvato || typeof salvato !== "object") return;
    if (Number.isFinite(salvato.valore)) stato.valore = limita(Math.trunc(salvato.valore));
    if (PASSI_AMMESSI.includes(salvato.passo)) stato.passo = salvato.passo;
    if (typeof salvato.nome === "string") impostaNome(salvato.nome);
  }

  window.Counter = {
    PASSI_AMMESSI, MIN, MAX, LUNGHEZZA_MAX_NOME,
    leggi, grado, puoIncrementare, puoDecrementare,
    incrementa, decrementa, azzera,
    impostaPasso, impostaNome, ripristina
  };
})();