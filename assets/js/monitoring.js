/* Error tracking with Sentry. The browser SDK is loaded from the Sentry CDN only when a DSN is configured (see config.js), so local development stays quiet */

(function () {
  "use strict";

  const config = window.APP_CONFIG || {};

  /* Loads the Sentry browser SDK (pinned version) from the Sentry CDN. */
  function caricaSentry() {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://browser.sentry-cdn.com/${config.sentrySdkVersion}/bundle.min.js`;
      script.crossOrigin = "anonymous";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Sentry SDK failed to load"));
      document.head.appendChild(script);
    });
  }

  /* Throws an uncaught error on purpose, to check that the error tracker works */
  /* Open the page with ?sentry-test in the address bar, or call Monitoring.simulaErrore() */
   
  function simulaErrore() {
    setTimeout(() => {
      throw new Error("Sentry test error: intentional, triggered from monitoring.js");
    }, 0);
  }

  function avvia() {
    if (!config.sentryDsn) {
      console.info("[monitoring] Sentry disabled: no DSN configured");
      return;
    }

    caricaSentry()
      .then(() => {
        Sentry.init({
          dsn: config.sentryDsn,
          environment: config.environment,
          release: config.release,
          tracesSampleRate: 0
        });
        console.info(`[monitoring] Sentry enabled (environment: ${config.environment})`);
        if (new URLSearchParams(window.location.search).has("sentry-test")) simulaErrore();
      })
      .catch((errore) => console.warn("[monitoring]", errore.message));
  }

  window.Monitoring = { simulaErrore };
  avvia();
})();
