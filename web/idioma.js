/* Idioma de la página: español o inglés. Se decide antes de pintar nada: ?lang=en|es, después lo
   elegido la última vez y, si no, el idioma del navegador. en.js pone los textos en inglés. */
(function () {
  "use strict";
  var m = /[?&]lang=(en|es)(?:&|$)/.exec(location.search), lang = m ? m[1] : null;
  try {
    if (lang) localStorage.setItem("radar-idioma", lang);
    else lang = localStorage.getItem("radar-idioma");
  } catch (err) { /* sin almacenamiento */ }
  if (lang !== "en" && lang !== "es") lang = /^(es|ca|gl|eu)\b/i.test(navigator.language || "") ? "es" : "en";
  document.documentElement.lang = lang;
})();
