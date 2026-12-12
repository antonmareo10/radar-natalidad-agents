/* Page language: ?lang=en|es, then the last choice, then the browser's. English text sits in
   data-en attributes and is applied when the document has loaded. */
(function () {
  "use strict";
  var m = /[?&]lang=(en|es)(?:&|$)/.exec(location.search), lang = m ? m[1] : null;
  try {
    if (lang) localStorage.setItem("micole-lang", lang);
    else lang = localStorage.getItem("micole-lang");
  } catch (err) { /* no storage */ }
  if (lang !== "en" && lang !== "es") lang = /^(es|ca|gl|eu)\b/i.test(navigator.language || "") ? "es" : "en";
  document.documentElement.lang = lang;
  document.addEventListener("DOMContentLoaded", function () {
    var link = document.getElementById("lang");
    if (lang !== "en") return;
    document.querySelectorAll("[data-en]").forEach(function (el) { el.innerHTML = el.getAttribute("data-en"); });
    document.querySelectorAll("[data-en-placeholder]").forEach(function (el) { el.placeholder = el.getAttribute("data-en-placeholder"); });
    document.title = "Mi cole en 2030 · what the town's forecast means for your school";
    if (link) { link.textContent = "ES"; link.href = "?lang=es"; link.lang = "es"; link.hreflang = "es"; link.setAttribute("aria-label", "Leer esta página en español"); }
  });
})();
