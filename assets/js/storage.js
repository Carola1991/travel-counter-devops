(function () {
  "use strict";

  const CHIAVE = "travels-counter.v1";

  function salva(stato) {
    try {
      localStorage.setItem(CHIAVE, JSON.stringify(stato));
    } catch (errore) {
      console.warn("Unable to save data:", errore);
    }
  }

  function carica() {
    try {
      const grezzo = localStorage.getItem(CHIAVE);
      return grezzo ? JSON.parse(grezzo) : null;
    } catch (errore) {
      console.warn("Unable to read saved data:", errore);
      return null;
    }
  }

  window.Storage2 = { salva, carica };
})();