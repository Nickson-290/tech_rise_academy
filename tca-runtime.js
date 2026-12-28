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


/* Simplified four-destination navigation shared by every learner page. */
(function(){
 function mountNavigation(){
  if(document.getElementById("tca-primary-navigation")) return;
  const body=document.body;
  if(!body){window.setTimeout(mountNavigation,0);return;}
  const style=document.createElement("style");
  style.textContent=`
    .top nav,.top .nav,.top>a:not(.brand),header nav,header .nav,header>a:not(.brand),header a:not(.brand):not(.tca-brand){display:none!important}
    #tca-primary-navigation{position:sticky;top:0;z-index:40;background:#101C3A;border-bottom:1px solid #385078;color:#fff}
    #tca-primary-navigation .tca-nav-inner{max-width:1120px;margin:auto;padding:10px 20px;display:flex;align-items:center;justify-content:space-between;gap:16px}
    #tca-primary-navigation .tca-brand{font-weight:900;letter-spacing:-.04em;color:#fff;text-decoration:none}
    #tca-primary-navigation .tca-brand span{color:#00CFFF}
    #tca-primary-navigation .tca-bell{position:relative;border:1px solid #385078;border-radius:12px;background:#17264A;color:#fff;min-width:44px;min-height:44px;font-size:20px;cursor:pointer}
    #tca-notification-panel{position:absolute;right:max(16px,calc((100vw - 1120px)/2));top:58px;width:min(320px,calc(100vw - 28px));background:#17264A;border:1px solid #385078;border-radius:14px;padding:16px;box-shadow:0 16px 40px #0006;color:#fff}
    #tca-notification-panel[hidden]{display:none}
    #tca-bottom-navigation{position:fixed;z-index:60;left:0;right:0;bottom:0;background:#101C3A;border-top:1px solid #385078;padding:7px max(10px,env(safe-area-inset-right)) calc(7px + env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
    #tca-bottom-navigation a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:52px;border-radius:10px;color:#DCE7F5;text-decoration:none;font-size:12px;font-weight:700}
    #tca-bottom-navigation a[aria-current=page]{background:#1C315B;color:#00CFFF}
    #tca-bottom-navigation .tca-nav-icon{font-size:19px;line-height:1.1}
    body{padding-bottom:82px!important}
    @media(min-width:760px){#tca-bottom-navigation{left:50%;right:auto;transform:translateX(-50%);width:min(520px,calc(100vw - 32px));border:1px solid #385078;border-bottom:0;border-radius:16px 16px 0 0}}
    @media(max-width:700px){#tca-primary-navigation .tca-nav-inner{padding:8px 14px}.wrap{padding-left:14px!important;padding-right:14px!important}#tca-bottom-navigation{display:none!important}#tca-mobile-menu-button{display:flex!important}}
    #tca-mobile-menu-details{position:relative}
    #tca-mobile-menu-button{display:none;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:8px 12px;border:1px solid #64748B;border-radius:10px;background:#1E3A5F;color:#fff;font:inherit;font-size:22px;cursor:pointer;list-style:none}
    #tca-mobile-menu-button::-webkit-details-marker{display:none}
    #tca-mobile-menu{position:absolute;top:calc(100% + 8px);left:auto;right:0;z-index:70;min-width:190px;gap:6px;padding:10px;background:#fff;border:1px solid #CBD5E1;border-radius:14px;box-shadow:0 16px 40px #0F1E3D2b}
    #tca-mobile-menu{display:none!important}
    #tca-mobile-menu:not([hidden]){display:grid!important}
    #tca-mobile-menu-details[open] #tca-mobile-menu{display:grid!important}
    #tca-mobile-menu a{display:flex;align-items:center;min-height:48px;padding:10px 14px;border-radius:9px;color:#0F1E3D;text-decoration:none;font-size:16px;font-weight:700}
    #tca-mobile-menu a[aria-current=page]{background:#EFF6FF;color:#2563EB}
    @media(min-width:701px){#tca-mobile-menu-details{display:none!important}}
  `;
  document.head.appendChild(style);
  const header=document.createElement("div");
  header.id="tca-primary-navigation";
  header.innerHTML='<div class="tca-nav-inner"><a class="tca-brand" href="index.html">TECH<span>RISE</span></a><div style="display:flex;align-items:center;gap:8px"><details id="tca-mobile-menu-details"><summary id="tca-mobile-menu-button" aria-label="Open navigation menu" aria-expanded="false">☰</summary><nav id="tca-mobile-menu" aria-label="Mobile navigation"></nav></details><button class="tca-bell" type="button" aria-label="Notifications" aria-expanded="false" aria-controls="tca-notification-panel">♧</button></div></div><section id="tca-notification-panel" hidden><strong>Notifications</strong><p style="margin:8px 0 0;color:#DCE7F5">You are all caught up. New learning updates will appear here.</p></section>';
  body.insertBefore(header,body.firstChild);
  const routes=[["index.html","Home","⌂"],["curriculum.html","Learning","▤"],["coding.html","Coding","⌘"],["profile.html","Profile","◉"]];
  const current=location.pathname.split("/").pop()||"index.html";
  const active=current==="tutor-v2.html"?"curriculum.html":current==="coding-lab.html"||current==="community-challenge.html"||current==="project-showcase.html"||current==="learner-pilot.html"?"coding.html":current==="certificate.html"?"profile.html":current;
  const nav=document.createElement("nav");nav.id="tca-bottom-navigation";nav.setAttribute("aria-label","Main navigation");
  nav.innerHTML=routes.map(([href,label,icon])=>'<a href="'+href+'" '+(active===href?'aria-current="page"':'')+'><span class="tca-nav-icon" aria-hidden="true">'+icon+'</span><span>'+label+'</span></a>').join("");
  const mobileMenu=header.querySelector("#tca-mobile-menu"),menuButton=header.querySelector("#tca-mobile-menu-button");
  mobileMenu.innerHTML=routes.map(([href,label])=>'<a href="'+href+'" '+(active===href?'aria-current="page"':'')+'>'+label+'</a>').join("");
  const menuDetails=header.querySelector("#tca-mobile-menu-details");
  function setMobileMenuOpen(open){menuDetails.open=Boolean(open);mobileMenu.hidden=!open;mobileMenu.style.display=open?"grid":"none";menuButton.setAttribute("aria-expanded",String(Boolean(open)));menuButton.setAttribute("aria-label",open?"Close navigation menu":"Open navigation menu");menuButton.textContent=open?"×":"☰";}
  menuButton.addEventListener("click",event=>{event.preventDefault();setMobileMenuOpen(!menuDetails.open);});
  menuDetails.addEventListener("toggle",()=>setMobileMenuOpen(menuDetails.open));
  body.appendChild(nav);
  const bell=header.querySelector(".tca-bell"),panel=header.querySelector("#tca-notification-panel");
  bell.addEventListener("click",()=>{const open=panel.hidden;panel.hidden=!open;bell.setAttribute("aria-expanded",String(open));});
  document.addEventListener("click",e=>{if(!header.contains(e.target)){panel.hidden=true;bell.setAttribute("aria-expanded","false");menuDetails.open=false;menuButton.setAttribute("aria-expanded","false");menuButton.setAttribute("aria-label","Open navigation menu");menuButton.textContent="☰";}});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){menuDetails.open=false;mobileMenu.hidden=true;mobileMenu.style.display="none";menuButton.setAttribute("aria-expanded","false");menuButton.setAttribute("aria-label","Open navigation menu");menuButton.textContent="☰";panel.hidden=true;bell.setAttribute("aria-expanded","false");}});
 }
 if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",mountNavigation,{once:true});
 else mountNavigation();
})();
