/* Shared, privacy-preserving diagnostics foundation for TechRise pages.
   Events stay in this browser session; no learner data is sent to a third party. */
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
  window.addEventListener("error", event => report("window.error", event.message || event.error));
  window.addEventListener("unhandledrejection", event => report("unhandledrejection", event.reason));
  window.TCARuntime = Object.freeze({
    version: "1.0.0",
    report,
    recent: () => recent.slice(),
    navigationMetrics
  });
  window.addEventListener("load", () => {
    const metrics = navigationMetrics();
    if (metrics) {
      window.__TCA_NAVIGATION_METRICS__ = metrics;
      try { console.info("[TechRise performance]", metrics); } catch (_) {}
    }
  }, { once: true });
})(window, document);
