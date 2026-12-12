(function () { 
  "use strict";

  /* Redraws the view and saves the state. */
  function aggiornaTutto(conAnimazione = false) {
    const stato = Counter.leggi();
    UI.aggiorna(stato, Counter.grado(), Counter.puoDecrementare(), Counter.puoIncrementare(), conAnimazione);
    Storage2.salva(stato);
  }

  /* Runs an action on the counter, then updates. */
  function azione(funzione, conAnimazione = true) {
    return () => {
      funzione();
      aggiornaTutto(conAnimazione);
    };
  }

  function gestisciTastiera(evento) {
    if (evento.target.tagName === "INPUT") return; 
    switch (evento.key) {
      case "+": case "ArrowUp":   azione(Counter.incrementa)(); break;
      case "-": case "ArrowDown": azione(Counter.decrementa)(); break;
      case "0":                   azione(Counter.azzera)();      break;
    }
  }

  function avvia() {
    Counter.ripristina(Storage2.carica());

    UI.monta(document.getElementById("app"), Counter.PASSI_AMMESSI, {
      incrementa:  azione(Counter.incrementa),
      decrementa:  azione(Counter.decrementa),
      azzera:      azione(Counter.azzera),
      cambiaPasso: (p) => { Counter.impostaPasso(p); aggiornaTutto(); },
      cambiaNome:  (n) => { Counter.impostaNome(n);  Storage2.salva(Counter.leggi()); }
    });

    aggiornaTutto();
    document.addEventListener("keydown", gestisciTastiera);
  }

  document.addEventListener("DOMContentLoaded", avvia);
})();