/* Shared diagnostics for TechRise pages.
   Local diagnostics are redacted and kept in memory. Optional Sentry reporting
   activates only after a public browser DSN is configured in tca-config.js. */
(function (window, document) {
  "use strict";
  if (window.TCARuntime) return;
  const recent = [];
  const redact = value => String(value ?? "Unknown error")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\beyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, "[token]")
    .replace(/(access[_-]?token|refresh[_-]?token|api[_-]?key|password)(\s*[:=]\s*)[^\s,;]+/gi, "$1$2[redacted]")
    .slice(0, 300);
  function report(type, error, details) {
    const item = Object.freeze({
      type: String(type || "application").slice(0, 40),
      message: redact(error && (error.message || error.reason || error)),
      path: window.location.pathname,
      timestamp: new Date().toISOString(),
      details: details && typeof details === "object" ? Object.keys(details).slice(0, 8) : []
    });
    recent.push(item);
    if (recent.length > 30) recent.shift();
    try { console.error("[TechRise diagnostic]", item); } catch (_) {}
    try { window.dispatchEvent(new CustomEvent("tca:diagnostic", { detail: item })); } catch (_) {}
    return item;
  }
  function navigationMetrics() {
    const entry = performance.getEntriesByType("navigation")[0];
    if (!entry) return null;
    return {
      dnsMs: Math.round(entry.domainLookupEnd - entry.domainLookupStart),
      connectMs: Math.round(entry.connectEnd - entry.connectStart),
      responseMs: Math.round(entry.responseStart - entry.requestStart),
      domReadyMs: Math.round(entry.domContentLoadedEventEnd),
      loadMs: Math.round(entry.loadEventEnd),
      transferBytes: Number(entry.transferSize || 0)
    };
  }
  function initSentry() {
    const dsn = String(window.TCA_CONFIG?.sentryDsn || "").trim();
    if (!dsn) return;
    if (!/^https:\/\/[^@\s]+@[^/\s]+\/\d+$/.test(dsn)) {
      report("monitoring.config", "Invalid Sentry DSN format.");
      return;
    }
    const script = document.createElement("script");
    script.src = "https://browser.sentry-cdn.com/11.29.0/bundle.min.js";
    script.integrity = "sha384-frLXAvCvwNIL0frtKTpL0aS6sK+t3J613xMrP+e7Az1+QpnjZBuwHwxYmB+lIpfu";
    script.crossOrigin = "anonymous";
    script.onload = () => {
      if (!window.Sentry) {
        report("monitoring.load", "Sentry SDK did not initialize.");
        return;
      }
      window.Sentry.init({
        dsn,
        environment: "production",
        sendDefaultPii: false,
        sampleRate: 0.25,
        tracesSampleRate: 0,
        beforeSend(event) {
          if (event.message) event.message = redact(event.message);
          if (event.logentry?.message) event.logentry.message = redact(event.logentry.message);
          if (event.exception?.values) {
            event.exception.values.forEach(value => {
              if (value.value) value.value = redact(value.value);
            });
          }
          if (event.request) {
            try {
              const url = new URL(event.request.url || window.location.href);
              event.request.url = url.origin + url.pathname;
            } catch (_) {
              event.request.url = window.location.origin + window.location.pathname;
            }
            delete event.request.headers;
            delete event.request.cookies;
            delete event.request.data;
            delete event.request.query_string;
          }
          delete event.user;
          delete event.breadcrumbs;
          delete event.extra;
          delete event.contexts;
          return event;
        }
      });
      window.__TCA_SENTRY_READY__ = true;
    };
    script.onerror = () => report("monitoring.load", "Sentry SDK could not be loaded.");
    document.head.appendChild(script);
  }
  window.addEventListener("error", event => report("window.error", event.message || event.error));
  window.addEventListener("unhandledrejection", event => report("unhandledrejection", event.reason));
  window.TCARuntime = Object.freeze({
    version: "1.1.0",
    report,
    recent: () => recent.slice(),
    navigationMetrics
  });
  initSentry();
  window.addEventListener("load", () => {
    const metrics = navigationMetrics();
    if (metrics) {
      window.__TCA_NAVIGATION_METRICS__ = metrics;
      try { console.info("[TechRise performance]", metrics); } catch (_) {}
    }
  }, { once: true });
})(window, document);
