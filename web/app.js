/* Radar de natalidad municipal · lógica de la página. Sin librerías: funciona abriendo index.html. */
(function () {
  "use strict";
  if (/[?&]demo(?:[=&]|$)/.test(location.search)) document.documentElement.classList.add("demo");  // letra grande para proyector
  const DEMO = document.documentElement.classList.contains("demo");
  const R = window.RADAR;
  if (!R) {
    document.getElementById("cifras").innerHTML = '<p class="aviso">No se encuentra <code>datos/radar.js</code>. Genéralo con <code>python -m radar web</code>.</p>';
    return;
  }
  const $ = (s, el = document) => el.querySelector(s);
  // dirección pública: la de la página, o la prevista cuando se abre en local o desde un fichero
  const SITIO = location.protocol === "https:" ? location.origin : "https://radar-natalidad-agents.vercel.app";
  const MUN = R.municipios;
  const CAP = R.capital;
  const BASE = R.base_s;
  const CY = R.cursos_y; // cursos con matrícula real (año de inicio)
  const NAC0 = R.nac_desde;
  const SVGNS = "http://www.w3.org/2000/svg";

  // ------------------------------------------------------------------ formato
  // idioma: el de <html lang>, que fija idioma.js antes de este fichero. En inglés cambian la portada, la ficha y los números
  const EN = document.documentElement.lang === "en";
  const T = (es, en) => (EN ? en : es);
  const LOC = EN ? "en-GB" : "es-ES";
  const f0 = new Intl.NumberFormat(LOC, { maximumFractionDigits: 0, useGrouping: "always" });
  const f1 = new Intl.NumberFormat(LOC, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const f2 = new Intl.NumberFormat(LOC, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const f3 = new Intl.NumberFormat(LOC, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const ordinal = s => String(s).replace(/(\d)º/g, "$1.º");  // «1.º», como en las diapositivas
  const MENOS = "−", NBSP = " ", PCT = EN ? "%" : NBSP + "%";
  const ent = v => (v == null || isNaN(v) ? "—" : f0.format(Math.round(v)).replace("-", MENOS));
  const signo = v => (v > 0.0001 ? "+" : v < -0.0001 ? MENOS : "");
  const pct = (v, d = 0) => (v == null || isNaN(v) ? "—" : signo(v) + (d ? f1 : f0).format(Math.abs(d ? v : Math.round(v))) + PCT);
  const pctAbs = (v, d = 0) => (v == null || isNaN(v) ? "—" : (d ? f1 : f0).format(Math.abs(d ? v : Math.round(v))) + PCT);
  const curso = s => `${s}/${String(s + 1).slice(-2)}`;
  const AREAS_EN = { Capital: "Madrid city", Norte: "North", Sur: "South", Este: "East", Oeste: "West" };
  const area = z => (z ? T(z, AREAS_EN[z] || z) : "");
  const cursoCorto = s => `${String(s).slice(-2)}/${String(s + 1).slice(-2)}`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fecha = iso => {
    if (!iso) return "—";
    const d = new Date(iso);
    return isNaN(d) ? iso : d.toLocaleDateString(LOC, { day: "numeric", month: "long", year: "numeric" });
  };

  const fechaCorta = iso => {
    const d = new Date(iso);
    return isNaN(d) ? (iso || "—") : d.toLocaleDateString(LOC, { day: "numeric", month: "short", year: "numeric" });
  };

  function get(obj, ruta) {
    return ruta.split(".").reduce((o, k) => {
      if (o == null) return undefined;
      if (Array.isArray(o) && /^-?\d+$/.test(k)) { const i = +k; return o[i < 0 ? o.length + i : i]; }
      return o[k];
    }, obj);
  }

  // ------------------------------------------------------------------ valores derivados para la prosa
  const nacAnios = Object.keys(R.region.nac).map(Number).sort((a, b) => a - b);
  const ultNac = nacAnios[nacAnios.length - 1];
  const peor = (R.resumen.donde_falla.peores || []).find(p => /Buitrago/.test(p.municipio));
  const fuente = clave => R.fuentes.find(f => f.clave === clave) || {};
  const P1 = R.resumen.proyeccion_1o, ultP1 = P1.region[P1.region.length - 1];
  const alumnosMenos = P1.real_base - ultP1.prevision;  // 1.º de primaria: último curso real menos el último previsto
  const derivados = {
    anio_ancla: BASE + R.cursos_p1.length,  // los de 1.º en 2030/31 cumplen 6 años en 2030: nacieron en 2024
    alumnos_menos: ent(alumnosMenos),
    menos_lo: ent(P1.real_base - ultP1.p90),  // intervalo del 80 % de esa caída, en alumnos
    menos_hi: ent(P1.real_base - ultP1.p10),
    aulas_menos: ent(Math.round(alumnosMenos / 20 / 10) * 10),  // a 20 alumnos por aula, redondeado a decenas («unas 340»)
    nac_ultimo_anio: ultNac,
    nac_ultimo: ent(R.region.nac[ultNac]),
    nac_2008: ent(R.region.nac[2008]),
    curso_inicial: curso(CY[0]),
    peor_error: peor ? pct(peor.error_medio_pct) : "—",
    fecha_primaria: fecha(fuente("primaria_curso").modificado_en_portal),
    fecha_nacidos: fecha(fuente("nacidos").modificado_en_portal),
    generado: fecha(R.generado_utc),
  };
  document.querySelectorAll("[data-r]").forEach(el => {
    const ruta = el.dataset.r;
    let v = ruta in derivados ? derivados[ruta] : get(R, ruta);
    const f = el.dataset.f;
    if (f === "int") v = ent(v);
    else if (f === "pct") v = pct(v);
    else if (f === "pct1") v = pct(v, 1);
    else if (f === "pctabs") v = pctAbs(v);
    else if (f === "pct1abs") v = pctAbs(v, 1);
    else if (f === "dec") v = (v < 0 ? MENOS : "") + f2.format(Math.abs(v));
    else if (f === "dec3") v = f3.format(v);
    el.textContent = v == null ? "—" : v;
  });

  // barras de la portada: error mediano a cinco cursos, a escala del mayor
  (function barras() {
    const els = [...document.querySelectorAll("[data-barra]")], vals = els.map(el => +get(R, el.dataset.barra));
    const max = Math.max(...vals.filter(v => v > 0));
    if (max > 0) els.forEach((el, i) => { if (vals[i] >= 0) el.style.setProperty("--p", (vals[i] / max).toFixed(4)); });
  })();

  // ------------------------------------------------------------------ cifras de cabecera
  (function cifras() {
    const P = R.resumen.proyeccion_1o, ult = P.region[P.region.length - 1], c = P.comprobacion_fuera_de_muestra;
    const bt = R.resumen.backtest_1o.mdape.grande;
    const menos = P.real_base - ult.prevision;
    const html = [
      `<div class="cifra"><span class="cifra-valor">${ent(menos)} <span class="cifra-unidad">${T("alumnos menos", "fewer pupils")}</span></span>
       <span class="cifra-texto">${T(`en 1.º de primaria en ${esc(ult.curso)} que en ${esc(P.base)} (${ent(P.real_base)}), un ${pctAbs(ult.cambio_pct, 1)} menos. Intervalo del 80${NBSP}%: entre ${ent(P.real_base - ult.p90)} y ${ent(P.real_base - ult.p10)} menos.`, `forecast in first grade in ${esc(ult.curso)} compared with ${esc(P.base)} (${ent(P.real_base)}), ${pctAbs(ult.cambio_pct, 1)} fewer. 80% interval: between ${ent(P.real_base - ult.p90)} and ${ent(P.real_base - ult.p10)} fewer.`)}</span></div>`,
      `<div class="cifra"><span class="cifra-valor">${pctAbs(bt[5].radar, 1)} <span class="cifra-unidad">${T("de error mediano", "median error")}</span></span>
       <span class="cifra-texto">${T(`al prever 1.º de primaria con cinco cursos de antelación en los ${R.resumen.backtest_1o.municipios_por_grupo.grande} municipios grandes, contrastado con cursos ya cerrados. Suponer que nada cambia falla un ${pctAbs(bt[5].ingenuo, 1)}.`, `when forecasting first grade five school years ahead in the ${R.resumen.backtest_1o.municipios_por_grupo.grande} large municipalities, checked on school years that have closed. Assuming nothing changes is off by ${pctAbs(bt[5].ingenuo, 1)}.`)}</span></div>`,
      c ? `<div class="cifra"><span class="cifra-valor">${ent(c.previsto)} <span class="cifra-unidad">${T("previstos", "forecast")}</span></span>
       <span class="cifra-texto">${T(`para ${esc(c.curso)} sin usar ese dato. La cifra ${c.provisional ? "provisional " : ""}publicada es ${ent(c.publicado)}: una diferencia del ${pct(c.error_pct, 1)}.`, `for ${esc(c.curso)} without using that figure. The ${c.provisional ? "provisional " : ""}figure since published is ${ent(c.publicado)}: a difference of ${pct(c.error_pct, 1)}.`)}</span></div>` : "",
    ];
    document.getElementById("cifras").innerHTML = html.join("");
  })();

  // ------------------------------------------------------------------ estado
  const estado = { nivel: "p1", modo: "cambio", iP1: R.cursos_p1.length - 1, iPI: R.cursos_pi.length - 1, sel: CAP, orden: { col: "cambio", dir: 1 } };

  const GRUPO_TXT = {
    "Madrid capital": T("su intervalo usa los errores de los municipios grandes", "its interval uses the large municipalities' errors"),
    grande: T("municipio grande: 250 alumnos de 1.º o más en ", "large municipality: 250 or more first-grade pupils in ") + curso(CY[0]),
    mediano: T("municipio mediano: de 50 a 249 alumnos de 1.º en ", "medium municipality: 50 to 249 first-grade pupils in ") + curso(CY[0]),
    pequeño: T("municipio pequeño: menos de 50 alumnos de 1.º en ", "small municipality: fewer than 50 first-grade pupils in ") + curso(CY[0]),
  };

  // valor que colorea el mapa para un municipio y el estado actual
  function dato(m, nivel = estado.nivel) {
    const i = nivel === "p1" ? estado.iP1 : estado.iPI;
    const prev = nivel === "p1" ? m.p1 : m.pi;
    const real = nivel === "p1" ? m.y1 : m.inf;
    if (!prev || !real) return null;
    const p = prev[i], base = real[real.length - 1];
    if (!p || p[0] == null || !base) return null;
    return { p: p[0], lo: p[1], hi: p[2], base, cambio: (p[0] / base - 1) * 100, ancho: (p[2] - p[1]) / p[0] * 100,
      claro: p[2] < base ? "baja" : p[1] > base ? "sube" : null };  // el intervalo del 80 % entero por debajo o por encima
  }

  // ------------------------------------------------------------------ escalas de color
  const DIV = { cortes: [-30, -20, -10, -3, 3, 10, 20, 30],
    colores: ["#8f2a24", "#c2453b", "#e2786b", "#f3b6ab", "#e6e4dd", "#c3dbf7", "#86b6ef", "#3987e5", "#1c5cab"],
    etiquetas: T(["−30 % o más", "−30 a −20", "−20 a −10", "−10 a −3", "±3 %", "+3 a +10", "+10 a +20", "+20 a +30", "+30 % o más"],
      ["−30% or more", "−30 to −20", "−20 to −10", "−10 to −3", "±3%", "+3 to +10", "+10 to +20", "+20 to +30", "+30% or more"]) };
  const ANCHO = { cortes: [20, 40, 80], colores: ["#e3e7ed", "#b3bdca", "#7a889b", "#455269"],
    etiquetas: T(["menos del 20 %", "20 a 40 %", "40 a 80 %", "80 % o más"], ["under 20%", "20 to 40%", "40 to 80%", "80% or more"]) };
  const clase = (v, cortes) => { let i = 0; while (i < cortes.length && v >= cortes[i]) i++; return i; };
  function colorDe(m) {
    const d = dato(m);
    if (!d) return "url(#rayado)";
    return estado.modo === "cambio" ? DIV.colores[clase(d.cambio, DIV.cortes)] : ANCHO.colores[clase(d.ancho, ANCHO.cortes)];
  }

  // ------------------------------------------------------------------ mapa
  const svg = document.getElementById("svg-mapa");
  svg.setAttribute("viewBox", R.mapa.viewBox);
  const defs = document.createElementNS(SVGNS, "defs");
  defs.innerHTML = '<pattern id="rayado" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><rect width="7" height="7" fill="#f1efea"/><line x1="0" y1="0" x2="0" y2="7" stroke="#c8c5bc" stroke-width="2.4"/></pattern>';
  svg.appendChild(defs);
  const capa = document.createElementNS(SVGNS, "g");
  svg.appendChild(capa);
  const caminos = {};
  Object.keys(R.mapa.d).forEach(cm => {
    const p = document.createElementNS(SVGNS, "path");
    p.setAttribute("d", R.mapa.d[cm]);
    p.setAttribute("class", "m");
    p.dataset.cm = cm;
    capa.appendChild(p);
    caminos[cm] = p;
  });
  const halo = document.createElementNS(SVGNS, "path"); halo.setAttribute("class", "sel-halo");
  const marco = document.createElementNS(SVGNS, "path"); marco.setAttribute("class", "sel");
  const encima = document.createElementNS(SVGNS, "path"); encima.setAttribute("class", "hov");  // contorno del municipio bajo el puntero, por encima de los vecinos
  svg.appendChild(halo); svg.appendChild(marco); svg.appendChild(encima);

  const tip = document.getElementById("tooltip");
  const caja = document.getElementById("mapa-caja");
  function textoTip(cm) {
    const m = MUN[cm];
    const d = dato(m);
    const etapa = estado.nivel === "p1" ? T("1.º de primaria", "First grade") : T("Infantil 3-5", "Preschool 3-5");
    const c = estado.nivel === "p1" ? R.cursos_p1[estado.iP1] : R.cursos_pi[estado.iPI];
    if (!d) return `<strong>${esc(m.n)}</strong><span class="t-sec">${m.col ? T("Sin alumnado de infantil de 2.º ciclo", "No preschool pupils (ages 3 to 5)") : T("Sin colegio de primaria", "No primary school")}</span>`;
    return `<strong>${esc(m.n)}</strong>${etapa}, ${esc(c)}: ${ent(d.p)} <span class="t-sec">(${ent(d.lo)}–${ent(d.hi)})</span><br>` +
      (estado.modo === "cambio" ? `${T("Cambio frente a", "Forecast change against")} ${esc(R.base)}: ${pct(d.cambio)}<br><span class="t-sec">${d.claro === "baja" ? T("Bajada clara: todo el intervalo queda por debajo", "Clear fall: the whole interval is below") : d.claro === "sube" ? T("Subida clara: todo el intervalo queda por encima", "Clear rise: the whole interval is above") : T("El intervalo incluye que no cambie", "The interval includes no change")}</span>` : T(`Ancho del intervalo: ${pctAbs(d.ancho)} de la previsión`, `Width of the interval: ${pctAbs(d.ancho)} of the forecast`));
  }
  let tocando = false;
  svg.addEventListener("pointerdown", e => { tocando = e.pointerType === "touch"; });
  svg.addEventListener("pointermove", e => {
    const cm = e.target.dataset && e.target.dataset.cm;
    if (!cm || e.pointerType === "touch") { tip.hidden = true; encima.setAttribute("d", ""); return; }
    if (encima.dataset.cm !== cm) { encima.setAttribute("d", caminos[cm].getAttribute("d")); encima.dataset.cm = cm; }
    tip.innerHTML = textoTip(cm);
    tip.hidden = false;
    const r = caja.getBoundingClientRect();
    let x = e.clientX - r.left + 14, y = e.clientY - r.top + 14;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > r.width) x = e.clientX - r.left - w - 14;
    if (y + h > r.height) y = e.clientY - r.top - h - 14;
    tip.style.left = Math.max(0, x) + "px"; tip.style.top = Math.max(0, y) + "px";
  });
  svg.addEventListener("pointerleave", () => { tip.hidden = true; encima.setAttribute("d", ""); delete encima.dataset.cm; });
  svg.addEventListener("click", e => {
    const cm = e.target.dataset && e.target.dataset.cm;
    if (!cm) return;
    seleccionar(cm, true);
    if (tocando && window.matchMedia("(max-width: 959px)").matches) {
      document.getElementById("ficha").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  function pintarMapa() {
    Object.entries(caminos).forEach(([cm, p]) => {
      const m = MUN[cm], d = dato(m);
      p.setAttribute("fill", colorDe(m));
      p.setAttribute("fill-opacity", estado.modo === "cambio" && d && !d.claro ? "0.42" : "1");
    });
    const sel = caminos[estado.sel];
    halo.setAttribute("d", sel ? sel.getAttribute("d") : "");
    marco.setAttribute("d", sel ? sel.getAttribute("d") : "");
    // leyenda
    const esc_ = estado.modo === "cambio" ? DIV : ANCHO;
    const c = estado.nivel === "p1" ? R.cursos_p1[estado.iP1] : R.cursos_pi[estado.iPI];
    const etapa = estado.nivel === "p1" ? T("1.º de primaria", "first grade") : T("infantil de 3 a 5 años", "preschool (ages 3 to 5)");
    const titulo = estado.modo === "cambio"
      ? T(`Cambio previsto en ${etapa}, ${c} frente a ${R.base}`, `Forecast change in ${etapa}, ${c} against ${R.base}`)
      : T(`Ancho del intervalo del 80 % en ${etapa}, ${c}, en % de la previsión (más oscuro, más incierto)`, `Width of the 80% interval in ${etapa}, ${c}, as a % of the forecast (darker, more uncertain)`);
    document.getElementById("leyenda").innerHTML = `<span class="ley-titulo">${esc(titulo)}</span>` +
      esc_.colores.map((col, i) => `<span class="ley-item"><span class="sw" style="background:${col}"></span>${esc(esc_.etiquetas[i])}</span>`).join("") +
      `<span class="ley-item"><span class="sw rayado"></span>${estado.nivel === "p1" ? T("sin colegio de primaria", "no primary school") : T("sin infantil de 2.º ciclo", "no preschool (ages 3 to 5)")}</span>` +
      (estado.modo === "cambio" ? `<span class="ley-item"><span class="sw" style="background:${DIV.colores[1]};opacity:.42"></span>${T("color atenuado: el intervalo del 80 % incluye que no cambie", "faded colour: the 80% interval includes no change")}</span>` : "");
    const sinCol = Object.values(MUN).filter(m => !dato(m)).length;
    document.getElementById("nota-mapa").textContent = estado.modo === "cambio"
      ? T(`Color lleno: el cambio es claro, porque todo el intervalo del 80 % queda a un lado del curso ${R.base}. Atenuado: el intervalo incluye que no cambie; «Incertidumbre» enseña su ancho. ${sinCol} municipios no tienen ${estado.nivel === "p1" ? "colegio de primaria" : "alumnado de infantil de 2.º ciclo"}; sus niños se escolarizan en los vecinos.`,
        `Full colour: the change is clear, because the whole 80% interval is on one side of school year ${R.base}. Faded: the interval includes no change; “Uncertainty” shows its width. ${sinCol} municipalities have no ${estado.nivel === "p1" ? "primary school" : "preschool pupils (ages 3 to 5)"}; their children go to school in neighbouring ones.`)
      : T("El intervalo sale de los errores reales del pasado en municipios de tamaño parecido y con la misma antelación.", "The interval comes from the method's actual past errors in municipalities of a similar size, the same number of school years ahead.");
    $("#mapa-desc").textContent = titulo + T(". La misma información está en la tabla de municipios, debajo del mapa.", ". The same information is in the table of municipalities, below the map.");
    resumenMapa(c, etapa);
  }

  // resumen en una frase de lo que enseña el mapa: cuántos bajan, en cuántos la bajada es clara, cuánta incertidumbre
  function resumenMapa(c, etapa) {
    const ds = Object.values(MUN).map(m => dato(m)).filter(Boolean), n = ds.length;
    const cuenta = f => ds.filter(f).length, donde = estado.nivel === "p1" ? "con colegio" : "con alumnado de infantil";
    const el = document.getElementById("resumen-mapa");
    if (!el) return;
    el.innerHTML = estado.modo === "cambio"
      ? T(`${esc(etapa[0].toUpperCase() + etapa.slice(1))} en ${esc(c)}: baja en <strong class="baja">${cuenta(d => d.cambio < 0)} de ${n}</strong> municipios ${donde}. ` +
        `La bajada es clara en <strong class="baja">${cuenta(d => d.claro === "baja")}</strong>, porque incluso el extremo alto del intervalo del 80 % queda por debajo de ${esc(R.base)}; la subida es clara en <strong>${cuenta(d => d.claro === "sube")}</strong>.`,
        `${estado.nivel === "p1" ? "First grade" : "Preschool (3 to 5)"} in ${esc(c)}: the forecast falls in <strong class="baja">${cuenta(d => d.cambio < 0)} of ${n}</strong> municipalities ${estado.nivel === "p1" ? "with a primary school" : "with preschool pupils"}. ` +
        `The fall is clear in <strong class="baja">${cuenta(d => d.claro === "baja")}</strong>, where even the top of the 80% interval is below ${esc(R.base)}; the rise is clear in <strong>${cuenta(d => d.claro === "sube")}</strong>.`)
      : T(`Intervalo del 80 % en ${esc(c)}: mide menos del 20 % de la previsión en <strong>${cuenta(d => d.ancho < 20)}</strong> de los ${n} municipios ${donde} y el 80 % o más en <strong>${cuenta(d => d.ancho >= 80)}</strong>. Cuanto más oscuro, más incierto.`,
        `80% interval in ${esc(c)}: it is narrower than 20% of the forecast in <strong>${cuenta(d => d.ancho < 20)}</strong> of the ${n} municipalities ${estado.nivel === "p1" ? "with a primary school" : "with preschool pupils"}, and 80% or wider in <strong>${cuenta(d => d.ancho >= 80)}</strong>. The darker, the more uncertain.`);
  }

  // ------------------------------------------------------------------ controles
  { const f = document.getElementById("controles"); if (f) f.addEventListener("submit", e => e.preventDefault()); }  // antes iba en el HTML; fuera por la política de contenido
  const selCurso = document.getElementById("sel-curso");
  const selMuni = document.getElementById("sel-muni");
  function opcionesCurso() {
    const lista = estado.nivel === "p1" ? R.cursos_p1 : R.cursos_pi;
    const i = estado.nivel === "p1" ? estado.iP1 : estado.iPI;
    selCurso.innerHTML = lista.map((c, k) => `<option value="${k}"${k === i ? " selected" : ""}>${c}</option>`).join("");
  }
  const ordenNombres = Object.keys(MUN).sort((a, b) => MUN[a].n.localeCompare(MUN[b].n, "es"));
  selMuni.innerHTML = ordenNombres.map(cm => `<option value="${cm}">${esc(MUN[cm].n)}${MUN[cm].col ? "" : T(" (sin colegio)", " (no primary school)")}</option>`).join("");
  document.querySelectorAll('input[name="nivel"]').forEach(r => r.addEventListener("change", e => {
    estado.nivel = e.target.value; opcionesCurso(); actualizar();
  }));
  document.querySelectorAll('input[name="modo"]').forEach(r => r.addEventListener("change", e => { estado.modo = e.target.value; actualizar(); }));
  selCurso.addEventListener("change", () => {
    if (estado.nivel === "p1") estado.iP1 = +selCurso.value; else estado.iPI = +selCurso.value;
    actualizar();
  });
  selMuni.addEventListener("change", () => seleccionar(selMuni.value, true));

  function seleccionar(cm, anunciar) {
    if (!MUN[cm]) return;
    estado.sel = cm;
    selMuni.value = cm;
    try { history.replaceState(null, "", "#municipio=" + cm); } catch (e) { /* file:// en algunos navegadores */ }
    pintarMapa();
    ficha();
    reutiliza();
    if (anunciar) document.getElementById("anuncio").textContent = T("Ficha de " + MUN[cm].n + " actualizada.", "Card for " + MUN[cm].n + " updated.");
  }

  let tiempoSync = null;  // el control de tiempo del mapa sigue a los selectores
  function actualizar() { pintarMapa(); ficha(); tablaMunicipios(); if (tiempoSync) tiempoSync(); }

  // ------------------------------------------------------------------ gráfico de líneas con banda
  function pasoBonito(v) {
    const e = Math.pow(10, Math.floor(Math.log10(v))), f = v / e;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
  }
  function grafico(el, cfg) {
    let ancho = 0;
    function dibujar() {
      const W = Math.max(260, el.clientWidth);
      if (W === ancho) return;
      ancho = W;
      const H = Math.round(Math.max(210, Math.min(290, W * 0.56)));
      const mg = { l: DEMO ? 58 : 48, r: cfg.directo ? (DEMO ? 128 : 104) : (DEMO ? 18 : 12), t: cfg.directo ? 26 : 12, b: DEMO ? 32 : 28 };
      const xs = [cfg.x0, cfg.x1];
      let ymax = 0;
      cfg.series.forEach(s => s.pts.forEach(p => { if (p[1] != null) ymax = Math.max(ymax, p[1]); }));
      if (cfg.banda) cfg.banda.pts.forEach(p => { if (p[2] != null) ymax = Math.max(ymax, p[2]); });
      if (ymax <= 0) ymax = 1;
      const paso = Math.max(1, pasoBonito(ymax / 4));
      ymax = Math.ceil(ymax / paso) * paso;
      const sx = x => mg.l + (x - xs[0]) / (xs[1] - xs[0]) * (W - mg.l - mg.r);
      const sy = y => mg.t + (1 - y / ymax) * (H - mg.t - mg.b);
      let s = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(cfg.aria)}">`;
      s += '<g class="rejilla">';
      for (let v = 0; v <= ymax + 1e-9; v += paso) {
        s += `<line x1="${mg.l}" x2="${W - mg.r}" y1="${sy(v)}" y2="${sy(v)}"/><text x="${mg.l - 6}" y="${sy(v) + 4}" text-anchor="end">${ent(v)}</text>`;
      }
      s += "</g>";
      const nx = xs[1] - xs[0];
      const pasoX = W < 420 ? (nx > 20 ? 10 : 4) : (nx > 20 ? 5 : 2);
      s += '<g class="eje">';
      s += `<line x1="${mg.l}" x2="${W - mg.r}" y1="${sy(0)}" y2="${sy(0)}"/>`;
      const marcas = [];
      for (let x = Math.ceil(xs[0] / pasoX) * pasoX; x <= xs[1]; x += pasoX) marcas.push(x);
      if (marcas[marcas.length - 1] !== xs[1]) {  // el último curso siempre lleva etiqueta
        if (marcas.length && sx(xs[1]) - sx(marcas[marcas.length - 1]) < (DEMO ? 46 : 36)) marcas.pop();
        marcas.push(xs[1]);
      }
      marcas.forEach(x => {
        s += `<line x1="${sx(x)}" x2="${sx(x)}" y1="${sy(0)}" y2="${sy(0) + 4}"/><text x="${sx(x)}" y="${H - 8}" text-anchor="middle">${cursoCorto(x)}</text>`;
      });
      s += "</g>";
      if (cfg.hoy != null) {
        const xh = sx(cfg.hoy + 0.5);
        s += cfg.directo
          ? `<line class="hoy" x1="${xh}" x2="${xh}" y1="${mg.t - 12}" y2="${sy(0)}"/><text class="hoy-txt hoy-fuerte" x="${xh - 5}" y="${mg.t - 14}" text-anchor="end">${T("hoy", "today")}</text><text class="hoy-txt" x="${xh + 5}" y="${mg.t - 14}">${T("previsión", "forecast")} →</text>`
          : `<line class="hoy" x1="${xh}" x2="${xh}" y1="${mg.t}" y2="${sy(0)}"/><text class="hoy-txt" x="${xh + 5}" y="${mg.t + 10}">${T("previsión", "forecast")}</text>`;
      }
      if (cfg.banda && cfg.banda.pts.length) {
        const b = cfg.banda.pts.filter(p => p[1] != null);
        const d = "M" + b.map(p => `${sx(p[0])},${sy(p[2])}`).join("L") + "L" + b.slice().reverse().map(p => `${sx(p[0])},${sy(p[1])}`).join("L") + "Z";
        s += `<path class="banda" d="${d}" fill="${cfg.banda.color}" stroke="none"/>`;
      }
      cfg.series.forEach(se => {
        const pts = se.pts.filter(p => p[1] != null);
        if (!pts.length) return;
        s += `<path class="linea" d="M${pts.map(p => `${sx(p[0])},${sy(p[1])}`).join("L")}" stroke="${se.color}"${se.disc ? ' stroke-dasharray="6 4"' : ""}${se.fino ? ' stroke-width="1.5"' : ""}/>`;
        if (se.marc) pts.forEach(p => {
          const hueco = se.huecos && se.huecos.includes(p[0]);
          s += `<circle cx="${sx(p[0])}" cy="${sy(p[1])}" r="${se.fino ? 2.6 : 3.4}" fill="${hueco ? "#fdfdfc" : se.color}" stroke="${hueco ? se.color : "#fdfdfc"}" stroke-width="${hueco ? 1.6 : 1.2}"/>`;
        });
      });
      if (cfg.directo) {
        const prevS = cfg.series.find(se => se.disc), bandaF = cfg.banda && cfg.banda.pts.filter(p => p[1] != null).slice(-1)[0];
        const fin = prevS && prevS.pts.filter(p => p[1] != null).slice(-1)[0];
        if (fin && bandaF && fin[0] === bandaF[0]) {
          const xf = sx(fin[0]), yf = sy(fin[1]);
          s += `<circle cx="${xf}" cy="${yf}" r="4.2" fill="${prevS.color}" stroke="#fdfdfc" stroke-width="1.5"/>`;
          s += `<line class="fin-rango" x1="${xf + 9}" x2="${xf + 9}" y1="${sy(bandaF[2])}" y2="${sy(bandaF[1])}"/>`;
          s += `<text class="fin-valor" x="${xf + 15}" y="${yf + 5}">${ent(fin[1])}</text>`;
          s += `<text class="fin-rango-txt" x="${xf + 15}" y="${yf + 20}">${ent(bandaF[1])}–${ent(bandaF[2])}</text>`;
          s += `<text class="fin-curso" x="${xf + 15}" y="${yf - 12}">${cursoCorto(fin[0])}</text>`;
        }
      }
      s += `<line class="cruz" x1="0" x2="0" y1="${mg.t}" y2="${sy(0)}" visibility="hidden"/>`;
      s += `<rect class="capa-hover" x="${mg.l}" y="${mg.t}" width="${W - mg.l - mg.r}" height="${sy(0) - mg.t}" fill="transparent"/>`;
      s += "</svg>";
      const ley = cfg.series.filter(x => x.nombre).map(se => `<span><i class="${se.disc ? "disc" : ""}" style="border-color:${se.color}"></i>${esc(se.nombre)}</span>`).join("") +
        (cfg.banda ? `<span><i class="banda" style="background:${cfg.banda.color}"></i>${esc(cfg.banda.nombre)}</span>` : "");
      el.innerHTML = (cfg.directo ? T(`<p class="leyenda-fan"><span class="k-azul">Alumnos de 1.º</span>, reales y previstos, con la <span class="k-banda">banda del 80${NBSP}%</span> medida con errores de cursos ya cerrados; <span class="k-gris">en gris, los nacidos seis años antes</span>.</p>`,
        `<p class="leyenda-fan"><span class="k-azul">First-grade pupils</span>, actual and forecast, with the <span class="k-banda">80% band</span> measured with the errors of school years that have closed; <span class="k-gris">in grey, births six years earlier</span>.</p>`) : `<div class="leyenda-graf">${ley}</div>`) + `${s}<div class="tooltip" hidden></div>`;
      const svgEl = el.querySelector("svg"), cruz = el.querySelector(".cruz"), tt = el.querySelector(".tooltip"), capaH = el.querySelector(".capa-hover");
      const mover = e => {
        const r = svgEl.getBoundingClientRect();
        const px = e.clientX - r.left;
        const x = Math.max(xs[0], Math.min(xs[1], Math.round(xs[0] + (px - mg.l) / (W - mg.l - mg.r) * (xs[1] - xs[0]))));
        cruz.setAttribute("x1", sx(x)); cruz.setAttribute("x2", sx(x)); cruz.setAttribute("visibility", "visible");
        let filas = cfg.series.map(se => { const p = se.pts.find(q => q[0] === x && q[1] != null); return p ? `${esc(se.nombreTip || se.nombre)}: ${ent(p[1])}${se.huecos && se.huecos.includes(x) ? " (provisional)" : ""}` : null; }).filter(Boolean);
        if (cfg.banda) { const p = cfg.banda.pts.find(q => q[0] === x && q[1] != null); if (p) filas.push(`${T("Intervalo del 80 %", "80% interval")}: ${ent(p[1])}–${ent(p[2])}`); }
        if (!filas.length) { tt.hidden = true; return; }
        tt.innerHTML = `<strong>${T("Curso", "School year")} ${curso(x)}</strong>${filas.join("<br>")}`;
        tt.hidden = false;
        const top = svgEl.offsetTop;
        let left = sx(x) + 12;
        if (left + tt.offsetWidth > W) left = sx(x) - tt.offsetWidth - 12;
        tt.style.left = Math.max(0, left) + "px"; tt.style.top = top + mg.t + "px";
      };
      capaH.addEventListener("pointermove", mover);
      capaH.addEventListener("pointerdown", mover);
      capaH.addEventListener("pointerleave", () => { tt.hidden = true; cruz.setAttribute("visibility", "hidden"); });
    }
    dibujar();
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => dibujar());
      ro.observe(el);
      el._ro && el._ro.disconnect();
      el._ro = ro;
    }
  }

  // ------------------------------------------------------------------ ficha de municipio
  // ------------------------------------------------------------------ «¿Y si…?»: simulación, no previsión
  // Multiplica el factor del municipio (alumnos de 1.º por nacido) por 1 + s, con s de −20 % a +20 %. Como la previsión es nacidos × factor,
  // los alumnos simulados son la previsión × (1 + s). Con s = 0 coincide con la previsión. El intervalo y la previsión no se tocan.
  let SI = 0, siIr = false;
  try {
    const v = parseInt(new URLSearchParams(location.search).get("si"), 10);
    if (!isNaN(v)) { SI = Math.max(-20, Math.min(20, Math.round(v / 5) * 5)); siIr = true; }
  } catch (e) { /* sin URLSearchParams */ }
  const ORDEN_SI = [3, 6, 14, 15, 10, 18, 1, 12, 8, 17, 5, 2, 19, 7, 11, 0, 13, 9, 16, 4];
  function simulador(m, cm) {
    const caja = document.getElementById("simula");
    if (!caja) return;
    const p = m.p1[m.p1.length - 1], base = m.y1[m.y1.length - 1], ult = R.cursos_p1[R.cursos_p1.length - 1];
    caja.innerHTML = `<h4 id="simula-t">${T("¿Y si llegan más (o menos) familias con niños?", "What if more (or fewer) families with children arrive?")}</h4>
      <p class="simula-aviso">${T("<strong>Simulación, no es la previsión:</strong> qué pasaría si cambiara la llegada o salida de familias con niños. La previsión y su intervalo no cambian.", "<strong>A simulation, not the forecast:</strong> what would happen if the arrival or departure of families with children changed. The forecast and its interval do not change.")}</p>
      <div class="simula-mando"><label for="simula-rango">${T("Factor del municipio", "The municipality's factor")}</label>
        <input type="range" id="simula-rango" min="-20" max="20" step="5" value="${SI}" list="simula-marcas">
        <datalist id="simula-marcas"><option value="-20"></option><option value="-10"></option><option value="0"></option><option value="10"></option><option value="20"></option></datalist>
        <output for="simula-rango" id="simula-valor"></output></div>
      <div class="simula-cuerpo">
        <figure class="simula-fig"><svg class="simula-sillas" id="simula-sillas" viewBox="-6 -4 284 294" role="img" aria-labelledby="simula-sillas-t"></svg>
          <figcaption><span class="simula-ley-vacia">${T("silla vacía", "empty chair")}</span><span class="simula-ley-nueva">${T("silla nueva", "new chair")}</span><span class="simula-ley-cambia">${T("cambia respecto a la previsión", "differs from the forecast")}</span></figcaption></figure>
        <p class="simula-res" id="simula-res" aria-live="polite"></p>
      </div>`;
    const rango = document.getElementById("simula-rango"), valor = document.getElementById("simula-valor");
    const res = document.getElementById("simula-res"), sv = document.getElementById("simula-sillas");
    const sillasDe = c => { const n = Math.min(Math.round(20 * Math.abs(c) / 100), c < 0 ? 20 : 10); return c < 0 ? -n : n; };  // negativo: vacías; positivo: nuevas
    const clase = k => (k < 0 ? T(`${-k} de 20 sillas vacías`, `${-k} of 20 chairs empty`) : k > 0 ? T(`${k} ${k === 1 ? "silla nueva" : "sillas nuevas"} por cada 20`, `${k} new ${k === 1 ? "chair" : "chairs"} for every 20`) : T("las 20 sillas ocupadas", "all 20 chairs taken"));
    const silla = (x, y, cls, cambia) => `<g class="silla${cls ? " " + cls : ""}" transform="translate(${x} ${y})">${cambia ? '<rect class="anillo" x="-4" y="-2" width="48" height="62" rx="8"/>' : ""}<g class="nino"><circle cx="20" cy="11" r="8"/><path d="M5 37C5 26 11 21 20 21S35 26 35 37Z"/></g>${cls === "vacia" ? '<circle class="hueco" cx="20" cy="11" r="8"/>' : ""}<rect class="respaldo" x="3" y="27" width="34" height="15" rx="3"/><rect class="asiento" x="1" y="44" width="38" height="4" rx="2"/><path class="patas" d="M6 48v9M34 48v9"/></g>`;
    function pintar() {
      const k = 1 + SI / 100, ps = p[0] * k, cF = (p[0] / base - 1) * 100, cS = (ps / base - 1) * 100;
      const dif = Math.round(ps) - Math.round(p[0]), cual = dif > 0 ? T("más", "more") : T("menos", "fewer");
      const kF = sillasDe(cF), kS = sillasDe(cS);
      const vF = new Set(ORDEN_SI.slice(0, Math.max(0, -kF))), vS = new Set(ORDEN_SI.slice(0, Math.max(0, -kS)));
      const nF = Math.max(0, kF), nS = Math.max(0, kS), total = 20 + Math.max(nF, nS), filas = Math.ceil(total / 5);
      let h = "";
      for (let i = 0; i < total; i++) {
        const x = 8 + 54 * (i % 5), y = 6 + 72 * Math.floor(i / 5);
        if (i < 20) h += silla(x, y, vS.has(i) ? "vacia" : "", vS.has(i) !== vF.has(i));
        else { const j = i - 20; h += silla(x, y, j < nS ? "nueva" : "fantasma", (j < nS) !== (j < nF)); }
      }
      const e = filas > 4 ? 280 / (72 * filas - 8) : 1;
      sv.innerHTML = `<title id="simula-sillas-t">${T(`Clase simulada de 1.º de primaria en ${esc(m.n)} en ${esc(ult)}: ${clase(kS)}; con la previsión, ${clase(kF)}.`, `Simulated first-grade classroom in ${esc(m.n)} in ${esc(ult)}: ${clase(kS)}; with the forecast, ${clase(kF)}.`)}</title>` +
        (e < 1 ? `<g transform="translate(${((272 - 272 * e) / 2).toFixed(1)} 0) scale(${e.toFixed(4)})">${h}</g>` : h);
      valor.textContent = SI === 0 ? T("0" + NBSP + "%: la previsión", "0%: the forecast") : pct(SI);
      rango.setAttribute("aria-valuetext", SI === 0 ? T("0 %, la previsión", "0%, the forecast") : pct(SI) + T(" sobre el factor medido", " on the measured factor"));
      const a = Math.abs(dif) / 20;
      const nAulas = ent(a >= 50 ? Math.round(a / 10) * 10 : Math.round(a));
      const aulas = a < 0.5 ? "" : a < 1.5 ? T(` · un aula ${cual}`, ` · about one classroom ${cual}`) : T(` · unas ${nAulas} aulas ${cual}`, ` · about ${nAulas} classrooms ${cual}`);
      res.innerHTML = SI === 0
        ? T(`Con el factor medido (${f3.format(m.f)}): <strong>${ent(p[0])}</strong> alumnos de 1.º en ${esc(ult)}, que es la previsión (${pct(cF)} frente a ${esc(R.base)}). En la clase: ${clase(kF)}. Mueve el control para simular.`,
          `With the measured factor (${f3.format(m.f)}): <strong>${ent(p[0])}</strong> first-grade pupils in ${esc(ult)}, which is the forecast (${pct(cF)} against ${esc(R.base)}). In the classroom: ${clase(kF)}. Move the slider to simulate.`)
        : T(`Si el factor fuera ${f3.format(m.f * k)} (${pct(SI)}): unos <strong>${ent(ps)}</strong> alumnos de 1.º en ${esc(ult)}, <strong>${ent(Math.abs(dif))} ${cual}</strong> que la previsión (${ent(p[0])})${aulas}. Frente a ${esc(R.base)} (${ent(base)}): ${pct(cS)}; la previsión es ${pct(cF)}, entre ${ent(p[1])} y ${ent(p[2])} alumnos. En la clase: ${clase(kS)}; con la previsión, ${clase(kF)}.`,
          `If the factor were ${f3.format(m.f * k)} (${pct(SI)}): about <strong>${ent(ps)}</strong> first-grade pupils in ${esc(ult)}, <strong>${ent(Math.abs(dif))} ${cual}</strong> than the forecast (${ent(p[0])})${aulas}. Against ${esc(R.base)} (${ent(base)}): ${pct(cS)}; the forecast is ${pct(cF)}, 80% interval ${ent(p[1])} to ${ent(p[2])} pupils. In the classroom: ${clase(kS)}; with the forecast, ${clase(kF)}.`);
      caja.dataset.sim = String(Math.round(ps)); caja.dataset.prev = String(Math.round(p[0]));
      caja.classList.toggle("simulando", SI !== 0);
    }
    rango.addEventListener("input", () => {
      SI = +rango.value; pintar();
      try {
        const u = new URL(location.href);
        u.searchParams.set("m", cm);
        if (SI) u.searchParams.set("si", SI); else u.searchParams.delete("si");
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      } catch (e) { /* file:// en algunos navegadores */ }
    });
    pintar();
    if (siIr) {  // ?m=Fuenlabrada&si=10 abre la ficha en el escenario
      siIr = false;
      const ir = () => { const c = document.getElementById("simula"); if (c) c.scrollIntoView({ block: "center" }); };
      if (document.readyState === "complete") setTimeout(ir, 150); else window.addEventListener("load", () => setTimeout(ir, 150));
    }
  }

  function ficha() {
    const cm = estado.sel, m = MUN[cm];
    const el = document.getElementById("ficha");
    const partes = [];
    const AREA_EN = { Capital: "Madrid city", Norte: "North area", Sur: "South area", Este: "East area", Oeste: "West area" };
    const meta = [m.z ? T(m.z === "Capital" ? "Área Capital" : "Área " + m.z, AREA_EN[m.z] || m.z) : null, m.pob ? `${ent(m.pob)} ${T("habitantes", "inhabitants")} (${R.anio_pob})` : null,
      m.g ? GRUPO_TXT[m.g] : null].filter(Boolean).join(" · ");
    partes.push(`<h3 id="ficha-titulo">${esc(m.n)}</h3><p class="meta">${esc(meta)}</p>`);
    if (!m.col) {
      const n = m.nac[m.nac.length - 1];
      partes.push(`<div class="aviso"><p>${T(`No tiene colegio de primaria: sus niños se escolarizan en municipios vecinos y cuentan en las previsiones de esos municipios. En ${ultNac} nacieron aquí ${ent(n)} niños.`, `It has no primary school: its children go to school in neighbouring municipalities and count in those forecasts. ${ent(n)} children were born here in ${ultNac}.`)}</p></div>`);
      partes.push(`<h4>${T("Nacimientos por año", "Births by year")}</h4><div class="grafico" id="g-nac"></div>`);
      el.innerHTML = partes.join("");
      grafico(document.getElementById("g-nac"), {
        x0: NAC0 + 6, x1: ultNac + 6, aria: T(`Nacidos en ${m.n} por año, desplazados al curso en que entrarían en 1.º de primaria`, `Births in ${m.n} by year, moved to the school year in which they would start first grade`),
        series: [{ nombre: T("Nacidos seis años antes (curso en que entrarían en 1.º)", "Births six years earlier (the school year in which they would start first grade)"), nombreTip: T("Nacidos seis años antes", "Births six years earlier"), color: "#6f6c64", marc: true, fino: true, pts: m.nac.map((v, k) => [NAC0 + k + 6, v]) }],
      });
      return;
    }
    const d1 = dato(m, "p1"), di = dato(m, "pi");
    const kpi = (etq, d, base, cursoTxt) => d ? `<div class="kpi"><span class="kpi-etq">${esc(etq)} · ${esc(cursoTxt)}</span><span class="kpi-valor">${ent(d.p)}</span>
      <span class="kpi-rango">${T(`entre ${ent(d.lo)} y ${ent(d.hi)} (intervalo del 80${NBSP}%)`, `forecast; 80% interval ${ent(d.lo)} to ${ent(d.hi)}`)}</span>
      <span class="kpi-cambio ${d.cambio < -0.5 ? "baja" : d.cambio > 0.5 ? "sube" : ""}">${pct(d.cambio)} ${T("frente a", "against")} ${esc(R.base)} (${ent(base)})</span></div>` : "";
    partes.push(`<div class="kpis">${kpi(T("1.º de primaria", "First grade of primary"), d1, d1 && d1.base, R.cursos_p1[estado.iP1])}${kpi(T("Infantil de 3 a 5 años", "Preschool, ages 3 to 5"), di, di && di.base, R.cursos_pi[estado.iPI])}</div>`);
    if (m.g === "pequeño") {
      const md = R.resumen.backtest_1o.mdape["pequeño"];
      partes.push(`<div class="aviso"><p>${T(`Municipio pequeño: con tan pocos alumnos, dos o tres familias cambian mucho el porcentaje. En este grupo el error mediano del método va del ${pctAbs(md[1].radar, 1)} al ${pctAbs(md[6].radar, 1)}, y por eso el intervalo es ancho. Conviene leerlo junto a los municipios de su zona.`, `Small municipality: with so few pupils, two or three families change the percentage a lot. In this size group the method's median error goes from ${pctAbs(md[1].radar, 1)} to ${pctAbs(md[6].radar, 1)}, which is why the interval is wide. Read it together with the municipalities around it.`)}</p></div>`);
    }
    const propios = (m.bt || []).filter(r => r[1] >= 2 && r[2] > 0 && r[3] != null).map(r => (r[3] / r[2] - 1) * 100);
    if (propios.length >= 3) {
      const abs = propios.map(Math.abs).sort((a, b) => a - b), med = abs.length % 2 ? abs[(abs.length - 1) / 2] : (abs[abs.length / 2 - 1] + abs[abs.length / 2]) / 2;
      const media = propios.reduce((a, b) => a + b, 0) / propios.length;
      if (med > 15) partes.push(`<div class="aviso"><p>${T(`Aquí el radar ha fallado bastante en el pasado: error mediano del ${pctAbs(med, 1)} en sus ${propios.length} previsiones hechas con dos o más cursos de antelación, y en media ${media < 0 ? "se quedó corto" : "se pasó"} (${pct(media, 1)}). El intervalo es el de su grupo de tamaño y no recoge ese sesgo propio: tómalo con cautela.`, `The radar has missed by a lot here in the past: a median error of ${pctAbs(med, 1)} in its ${propios.length} forecasts made two or more years ahead, and on average it was ${media < 0 ? "too low" : "too high"} (${pct(media, 1)}). The interval is the one of its size group and does not capture that: treat it with caution.`)}</p></div>`);
    }
    if (cm === CAP) partes.push(`<p class="no-informe">${T("No se puede bajar a los distritos: el catálogo regional no publica nacimientos por distrito, aunque sí el alumnado.", "It cannot go down to districts: the regional catalogue publishes pupils by district, but not births.")}</p>`);
    partes.push(`<h4>${T("1.º de primaria: alumnos y nacidos seis años antes", "First grade: pupils, and births six years earlier")}</h4><div class="grafico" id="g-1o"></div>
      <details class="desplegable-mini"><summary>${T("Ver los datos en una tabla", "See the data in a table")}</summary><div class="tabla-scroll" id="t-1o"></div></details>`);
    partes.push(`<p>${T(`Factor del municipio: ${f3.format(m.f)} alumnos de 1.º por cada niño nacido aquí, medido en su matrícula de infantil de ${R.base}. Por encima de 1, el municipio escolariza a más niños de los que nacen en él.`, `The municipality's factor: ${f3.format(m.f)} first-grade pupils per child born here, measured in its preschool enrolment of ${R.base}. Above 1, the municipality schools more children than are born in it.`)}</p>`);
    if (m.f && m.p1 && m.p1.length && m.p1[m.p1.length - 1][0] != null && m.y1 && m.y1[m.y1.length - 1]) partes.push(`<div class="simula no-informe" id="simula"></div>`);
    // backtest del municipio
    const bt = (m.bt || []).filter(r => r[0] + r[1] === BASE && r[2] > 0).sort((a, b) => a[0] - b[0]);
    if (bt.length) {
      const g = m.g === "Madrid capital" ? "Madrid capital" : m.g;
      const mdg = R.resumen.backtest_1o.mdape[g];
      const filas = bt.map(r => {
        const er = (r[3] / r[2] - 1) * 100, en = (r[4] / r[2] - 1) * 100;
        return `<tr><td>${curso(r[0])}</td><td>${r[1]}</td><td>${ent(r[3])}</td><td>${pct(er, 1)}</td><td>${ent(r[4])}</td><td>${pct(en, 1)}</td></tr>`;
      }).join("");
      const G_EN = { "Madrid capital": "the city of Madrid", grande: "large municipalities", mediano: "medium municipalities", "pequeño": "small municipalities" };
      partes.push(`<h4 id="ficha-acierto">${T("¿Cómo habría acertado?", "How would it have done?")}</h4><p>${T(`Previsiones para ${curso(BASE)}, cuando hubo ${ent(bt[0][2])} alumnos de 1.º, hechas en cursos anteriores con los datos de cada momento.`, `Forecasts for ${curso(BASE)}, when there were ${ent(bt[0][2])} first-grade pupils, made in earlier school years with only the data of the time.`)}</p>
        <div class="tabla-scroll"><table class="tabla compacta"><thead><tr><th>${T("Hecha en", "Made in")}</th><th>${T("Cursos antes", "Years ahead")}</th><th>Radar</th><th>Error</th><th>${T("Nada cambia", "Nothing changes")}</th><th>Error</th></tr></thead><tbody>${filas}</tbody></table></div>
        <p class="nota">${T(`En el grupo de ${g === "Madrid capital" ? "la capital" : "municipios " + g + "s"}, el error mediano del radar a 3 y 5 cursos es del ${pctAbs(mdg[3].radar, 1)} y el ${mdg[5] ? pctAbs(mdg[5].radar, 1) : "—"}; suponiendo que nada cambia, del ${pctAbs(mdg[3].ingenuo, 1)} y el ${mdg[5] ? pctAbs(mdg[5].ingenuo, 1) : "—"}.`, `In ${G_EN[g] || g}, the radar's median error 3 and 5 years ahead is ${pctAbs(mdg[3].radar, 1)} and ${mdg[5] ? pctAbs(mdg[5].radar, 1) : "—"}; assuming nothing changes, ${pctAbs(mdg[3].ingenuo, 1)} and ${mdg[5] ? pctAbs(mdg[5].ingenuo, 1) : "—"}.`)}</p>`);
    }
    if (m.cen != null) {
      let lectura = T("La población infantil se mueve poco respecto a los nacimientos.", "The number of small children moves little compared with births.");
      if (m.cen >= 105) lectura = T("Llegan familias con niños pequeños. En municipios así el método tiende a quedarse corto: el dato real puede acercarse al extremo alto del intervalo.", "Families with small children are moving in. In municipalities like this the method tends to fall short: the real figure may be near the top of the interval.");
      else if (m.cen <= 95) lectura = T("Se van más familias con niños pequeños de las que llegan.", "More families with small children leave than arrive.");
      partes.push(`<h4 class="no-informe">${T("Señal de llegada de familias", "Are young families moving in?")}</h4><p class="no-informe">${T(`A 1 de enero de ${R.anio_censo} vivían aquí ${ent(m.cen_n)} niños de 0 a 4 años: ${ent(m.cen)} por cada 100 nacidos en el municipio en ${R.anio_censo - 5}-${R.anio_censo - 1}.`, `On 1 January ${R.anio_censo}, ${ent(m.cen_n)} children aged 0 to 4 lived here: ${ent(m.cen)} for every 100 born in the municipality in ${R.anio_censo - 5}-${R.anio_censo - 1}.`)} ${lectura}</p>`);
    }
    if (m.pi) {
      partes.push(`<h4 class="no-informe">${T("Infantil de 3 a 5 años", "Preschool, ages 3 to 5")}</h4><div class="grafico no-informe" id="g-inf"></div>
        <details class="desplegable-mini"><summary>${T("Ver los datos en una tabla", "See the data in a table")}</summary><div class="tabla-scroll" id="t-inf"></div></details>`);
      if (m.gi === "pequeño") partes.push(`<p class="nota no-informe">${T("En infantil, en los municipios pequeños, el método no mejora a suponer que nada cambia: tómalo como orientativo.", "In preschool, in small municipalities, the method does no better than assuming nothing changes: take it as a rough guide.")}</p>`);
    }
    partes.push(`<p class="ficha-imprimir"><button type="button" class="boton boton-sec boton-imprimir">${T("Imprimir informe de", "Print the report for")} ${esc(m.n)}</button> <span class="nota">${T("una página con la previsión, su intervalo, el acierto pasado y las fuentes", "one page with the forecast, its interval, the past record and the sources (in Spanish)")}</span></p>`);
    const enlace = `${SITIO}/?m=${cm}`;
    partes.unshift(`<p class="solo-informe informe-cabecera">Radar de natalidad municipal · Informe de ${esc(m.n)} · previsión de alumnos de 1.º de primaria hasta ${esc(R.cursos_p1[R.cursos_p1.length - 1])}</p>`);
    partes.push(`<div class="solo-informe informe-pie"><p><strong>Cómo leerlo.</strong> La previsión multiplica los nacidos en el municipio seis años antes por su factor, medido en su matrícula de infantil. El intervalo del 80${NBSP}% sale de los errores reales del método en cursos ya cerrados, en municipios de tamaño parecido.</p>
      <p><strong>Fuentes.</strong> ${[...new Set(["nacidos", "primaria_curso", "ensenanzas_titularidad"].map(k => fuente(k)).filter(f => f.titulo).map(f => `${f.titulo} (${f.editor})`))].map(esc).join("; ")}. Catálogo de datos abiertos de la Comunidad de Madrid, datos.comunidad.madrid, licencia CC BY 4.0. Datos generados el ${esc(fecha(R.generado_utc))}.</p>
      <p><strong>En línea:</strong> ${esc(enlace)}</p></div>`);
    el.innerHTML = partes.join("");
    simulador(m, cm);

    // gráfico 1.º
    const x0 = NAC0 + 6, x1 = BASE + R.cursos_p1.length;
    const reales = CY.map((s, k) => [s, m.y1[k]]);
    const prev = m.p1.map((p, k) => [BASE + 1 + k, p[0], p[1], p[2]]);
    grafico(document.getElementById("g-1o"), {
      x0, x1, hoy: BASE, aria: T(`Alumnos de 1.º de primaria en ${m.n}: reales de ${curso(CY[0])} a ${curso(BASE)} y previstos hasta ${curso(x1)}, junto a los nacidos seis años antes`, `First-grade pupils in ${m.n}: actual from ${curso(CY[0])} to ${curso(BASE)} and forecast up to ${curso(x1)}, next to births six years earlier`),
      series: [
        { nombre: T("Nacidos seis años antes", "Births six years earlier"), color: "#8a877e", fino: true, marc: true, pts: m.nac.map((v, k) => [NAC0 + k + 6, v]) },
        { nombre: T("Alumnos de 1.º", "First-grade pupils"), color: "#2a78d6", marc: true, pts: reales },
        { nombre: T("Previsión", "Forecast"), color: "#2a78d6", disc: true, pts: [[BASE, m.y1[m.y1.length - 1]]].concat(prev.map(p => [p[0], p[1]])), nombreTip: T("Previsión", "Forecast") },
      ],
      banda: { nombre: T("Intervalo del 80 %", "80% interval"), color: "rgba(42,120,214,0.2)", pts: prev.map(p => [p[0], p[2], p[3]]) }, directo: true,
    });
    const filasT = [];
    for (let s = x0; s <= x1; s++) {
      const k = s - CY[0], j = s - BASE - 1, n = m.nac[s - 6 - NAC0];
      filasT.push(`<tr><td>${curso(s)}</td><td>${ent(n)}</td><td>${k >= 0 && k < CY.length ? ent(m.y1[k]) : ""}</td><td>${j >= 0 ? ent(m.p1[j][0]) : ""}</td><td>${j >= 0 ? ent(m.p1[j][1]) + "–" + ent(m.p1[j][2]) : ""}</td></tr>`);
    }
    document.getElementById("t-1o").innerHTML = `<table class="tabla compacta"><thead><tr><th>${T("Curso", "School year")}</th><th>${T("Nacidos 6 años antes", "Births 6 years earlier")}</th><th>${T("Alumnos de 1.º", "First-grade pupils")}</th><th>${T("Previsión", "Forecast")}</th><th>${T("Intervalo del 80 %", "80% interval")}</th></tr></thead><tbody>${filasT.join("")}</tbody></table>`;

    if (m.pi) {
      const xi1 = BASE + R.cursos_pi.length;
      const coh = s => { const a = [s - 5, s - 4, s - 3].map(y => m.nac[y - NAC0]); return a.some(v => v == null) ? null : a.reduce((x, y) => x + y, 0); };
      const realesI = CY.map((s, k) => [s, m.inf[k]]);
      const prevI = m.pi.map((p, k) => [BASE + 1 + k, p[0], p[1], p[2]]);
      const cohs = []; for (let s = CY[0]; s <= xi1; s++) cohs.push([s, coh(s)]);
      grafico(document.getElementById("g-inf"), {
        x0: CY[0], x1: xi1, hoy: BASE, aria: T(`Alumnos de infantil de 3 a 5 años en ${m.n}, reales y previstos`, `Preschool pupils aged 3 to 5 in ${m.n}, actual and forecast`),
        series: [
          { nombre: T("Nacidos de las tres cohortes", "Births in the three cohorts"), color: "#8a877e", fino: true, marc: true, pts: cohs },
          { nombre: T("Alumnos de infantil 3-5", "Preschool pupils, 3 to 5"), color: "#2a78d6", marc: true, pts: realesI },
          { nombre: T("Previsión", "Forecast"), color: "#2a78d6", disc: true, pts: [[BASE, m.inf[m.inf.length - 1]]].concat(prevI.map(p => [p[0], p[1]])) },
        ],
        banda: { nombre: T("Intervalo del 80 %", "80% interval"), color: "rgba(42,120,214,0.16)", pts: prevI.map(p => [p[0], p[2], p[3]]) },
      });
      const ft = [];
      for (let s = CY[0]; s <= xi1; s++) {
        const k = s - CY[0], j = s - BASE - 1;
        ft.push(`<tr><td>${curso(s)}</td><td>${ent(coh(s))}</td><td>${k < CY.length ? ent(m.inf[k]) : ""}</td><td>${j >= 0 ? ent(m.pi[j][0]) : ""}</td><td>${j >= 0 ? ent(m.pi[j][1]) + "–" + ent(m.pi[j][2]) : ""}</td></tr>`);
      }
      document.getElementById("t-inf").innerHTML = `<table class="tabla compacta"><thead><tr><th>${T("Curso", "School year")}</th><th>${T("Nacidos de las tres cohortes", "Births in the three cohorts")}</th><th>${T("Alumnos", "Pupils")}</th><th>${T("Previsión", "Forecast")}</th><th>${T("Intervalo del 80 %", "80% interval")}</th></tr></thead><tbody>${ft.join("")}</tbody></table>`;
    }
  }

  // ------------------------------------------------------------------ tabla de municipios
  function tablaMunicipios() {
    const t = document.getElementById("tabla-municipios");
    const etapa = estado.nivel === "p1" ? T("1.º de primaria", "first grade") : T("infantil de 3 a 5 años", "preschool (ages 3 to 5)");
    const c = estado.nivel === "p1" ? R.cursos_p1[estado.iP1] : R.cursos_pi[estado.iPI];
    $("#tabla-caption").textContent = T(`${etapa[0].toUpperCase() + etapa.slice(1)}: alumnos en ${R.base} y previsión para ${c}. Municipios con alumnado.`, `${etapa[0].toUpperCase() + etapa.slice(1)}: pupils in ${R.base} and forecast for ${c}. Municipalities with pupils.`);
    const cols = [["nombre", T("Municipio", "Municipality")], ["zona", T("Área", "Area")], ["base", T(`Alumnos ${R.base}`, `Pupils ${R.base}`)], ["p", T(`Previsión ${c}`, `Forecast ${c}`)], ["int", T("Intervalo del 80 %", "80% interval")], ["cambio", T("Cambio", "Change")]];
    const o = estado.orden;
    t.tHead.innerHTML = "<tr>" + cols.map(([k, n]) => {
      const ordenable = k !== "int";
      const aria = o.col === k ? ` aria-sort="${o.dir > 0 ? "ascending" : "descending"}"` : "";
      return `<th scope="col"${aria} class="${k === "nombre" || k === "zona" ? "txt" : ""}">${ordenable ? `<button type="button" class="orden" data-col="${k}">${esc(n)}</button>` : esc(n)}</th>`;
    }).join("") + "</tr>";
    const filas = Object.entries(MUN).map(([cm, m]) => ({ cm, m, d: dato(m) })).filter(x => x.d);
    const val = (x, k) => k === "nombre" ? x.m.n : k === "zona" ? (x.m.z || "") : x.d[k];
    filas.sort((a, b) => {
      const va = val(a, o.col), vb = val(b, o.col);
      return (typeof va === "string" ? va.localeCompare(vb, "es") : va - vb) * o.dir;
    });
    t.tBodies[0].innerHTML = filas.map(x => `<tr><td class="txt"><button type="button" class="ir" data-cm="${x.cm}">${esc(x.m.n)}</button>${x.m.g === "pequeño" ? ` <span class="nota">${T("(pequeño)", "(small)")}</span>` : ""}</td><td class="txt">${esc(area(x.m.z))}</td><td>${ent(x.d.base)}</td><td class="destacado">${ent(x.d.p)}</td><td>${ent(x.d.lo)}–${ent(x.d.hi)}</td><td class="${x.d.cambio < -0.5 ? "baja" : x.d.cambio > 0.5 ? "sube" : ""}">${pct(x.d.cambio)}</td></tr>`).join("");
  }
  document.getElementById("ficha").addEventListener("click", e => {  // «Imprimir informe»: una página con la ficha, sus fuentes y su enlace
    if (!e.target.closest(".boton-imprimir")) return;
    const raiz = document.documentElement, quitar = () => raiz.classList.remove("informe");
    raiz.classList.add("informe");
    window.addEventListener("afterprint", quitar, { once: true });
    window.print();
    setTimeout(quitar, 1000);
  });
  document.getElementById("tabla-municipios").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.col) {
      const k = b.dataset.col;
      estado.orden = { col: k, dir: estado.orden.col === k ? -estado.orden.dir : 1 };
      tablaMunicipios();
      const nb = document.querySelector(`#tabla-municipios button[data-col="${k}"]`);
      nb && nb.focus();
    } else if (b.dataset.cm) {
      seleccionar(b.dataset.cm, true);
      document.getElementById("mapa").scrollIntoView({ behavior: "smooth" });
    }
  });

  // ------------------------------------------------------------------ región
  (function region() {
    const G = R.region;
    const ys = Object.keys(G.y1).map(Number).sort((a, b) => a - b);
    const prev = G.p1.map((p, k) => [BASE + 1 + k, p[1], p[2], p[3]]);
    const x0 = ys[0], x1 = BASE + G.p1.length;
    grafico(document.getElementById("graf-region"), {
      x0, x1, hoy: BASE, aria: T(`Alumnos de 1.º de primaria en la Comunidad de Madrid de ${curso(x0)} a ${curso(BASE)}, previsión hasta ${curso(x1)} y nacidos seis años antes`, `First-grade pupils in the Madrid region from ${curso(x0)} to ${curso(BASE)}, forecast up to ${curso(x1)} and births six years earlier`),
      series: [
        { nombre: T("Nacidos seis años antes", "Births six years earlier"), color: "#8a877e", fino: true, marc: true, pts: Object.keys(G.nac).map(Number).filter(a => a + 6 >= x0).map(a => [a + 6, G.nac[a]]) },
        { nombre: T("Alumnos de 1.º (hueco: provisional)", "First-grade pupils (hollow: provisional)"), nombreTip: T("Alumnos de 1.º", "First-grade pupils"), color: "#2a78d6", marc: true, huecos: G.provisionales, pts: ys.map(s => [s, G.y1[s]]) },
        { nombre: T("Previsión", "Forecast"), color: "#2a78d6", disc: true, pts: [[BASE, G.suma_municipios_base]].concat(prev.map(p => [p[0], p[1]])) },
      ],
      banda: { nombre: T("Intervalo del 80 %", "80% interval"), color: "rgba(42,120,214,0.16)", pts: prev.map(p => [p[0], p[2], p[3]]) },
    });
    const filas = [];
    for (let s = x0; s <= x1; s++) {
      const j = s - BASE - 1;
      filas.push(`<tr><td>${curso(s)}</td><td>${ent(G.nac[s - 6])}</td><td>${G.y1[s] != null ? ent(G.y1[s]) + (G.provisionales.includes(s) ? " (prov.)" : "") : ""}</td><td>${j >= 0 ? ent(prev[j][1]) : ""}</td><td>${j >= 0 ? ent(prev[j][2]) + "–" + ent(prev[j][3]) : ""}</td></tr>`);
    }
    document.getElementById("tabla-region").innerHTML = `<table class="tabla compacta"><thead><tr><th>${T("Curso", "School year")}</th><th>${T("Nacidos 6 años antes", "Births 6 years earlier")}</th><th>${T("Alumnos de 1.º", "First-grade pupils")}</th><th>${T("Previsión", "Forecast")}</th><th>${T("Intervalo del 80 %", "80% interval")}</th></tr></thead><tbody>${filas.join("")}</tbody></table>`;
    const nombreA = n => Object.keys(MUN).find(cm => MUN[cm].n === n);
    const item = r => { const cm = nombreA(r.municipio); return `<li><button type="button" data-cm="${cm}">${esc(r.municipio)}</button> <span class="rk-cifra">${ent(r.base)} → ${ent(r.prevision)} (${pct(r.cambio_pct)})</span></li>`; };
    document.getElementById("rk-caen").innerHTML = R.resumen.ranking.mas_caen.map(item).join("");
    document.getElementById("rk-suben").innerHTML = R.resumen.ranking.mas_suben.map(item).join("");
    document.querySelectorAll(".lista-rk").forEach(l => l.addEventListener("click", e => {
      const b = e.target.closest("button[data-cm]");
      if (!b) return;
      seleccionar(b.dataset.cm, true);
      document.getElementById("mapa").scrollIntoView({ behavior: "smooth" });
    }));
  })();

  // ------------------------------------------------------------------ tabla de error
  (function tablaError() {
    const M = R.resumen.backtest_1o.mdape;
    const hs = [1, 2, 3, 4, 5, 6];
    const nombres = { "Madrid capital": T("Madrid capital", "City of Madrid"), grande: T("Grandes", "Large"), mediano: T("Medianos", "Medium"), pequeño: T("Pequeños", "Small") };
    const nmun = R.resumen.backtest_1o.municipios_por_grupo;
    let h = `<thead><tr><th scope="col">${T("Grupo y método", "Group and method")}</th>${hs.map(x => `<th scope="col">${x} ${x === 1 ? T("curso", "year ahead") : T("cursos", "years ahead")}</th>`).join("")}</tr></thead><tbody>`;
    Object.keys(nombres).forEach(g => {
      if (!M[g]) return;
      h += `<tr class="grupo-fila"><th colspan="7" scope="rowgroup">${nombres[g]}${nmun[g] ? ` (${nmun[g]} ${nmun[g] === 1 ? T("municipio", "municipality") : T("municipios", "municipalities")})` : ""}</th></tr>`;
      [["radar", "Radar"], ["ingenuo", T("Nada cambia", "Nothing changes")], ["nacidos", T("Solo nacidos", "Births alone")]].forEach(([k, n]) => {
        h += `<tr><th scope="row" class="txt" style="font-weight:${k === "radar" ? 650 : 400}">${n}</th>${hs.map(x => `<td class="${k === "radar" ? "destacado" : ""}">${M[g][x] ? pctAbs(M[g][x][k], 1) : "—"}</td>`).join("")}</tr>`;
      });
    });
    document.getElementById("tabla-error").innerHTML = h + "</tbody>";
  })();

  // ------------------------------------------------------------------ fuentes
  (function fuentes() {
    // para qué sirve cada fichero, en inglés; el título y el editor se dejan como los publica el catálogo
    const USO_EN = {
      nacidos: "Birth cohorts by municipality (1985-2024): the children who will start school.",
      primaria_curso: "First-grade pupils by municipality (school years 2018/19 to 2024/25): what is forecast and checked.",
      ensenanzas_titularidad: "Preschool pupils (ages 3 to 5) by municipality: the model's factor and the second forecast.",
      primaria_region: "First grade in the whole region, 1999/00 to 2025/26: the long backtest across migration cycles, and the 2025/26 figure the model does not see.",
      censo_edad: "Children aged 0 to 4 in the census against births: the sign of families arriving or leaving.",
      padron: "Inhabitants of each municipality (context on the card).",
      limites: "Municipal boundaries (shapefile) for the map. The districts of the city of Madrid are merged into one.",
    };
    const uso = f => T(ordinal(f.uso), USO_EN[f.clave] || ordinal(f.uso));
    const h = `<thead><tr><th scope="col" class="txt">Dataset</th><th scope="col" class="txt">${T("Editor", "Publisher")}</th><th scope="col" class="txt">${T("Para qué", "Used for")}</th><th scope="col" class="txt">${T("Descarga", "Download")}</th><th scope="col" class="txt">${T("Licencia", "Licence")}</th></tr></thead><tbody>` +
      R.fuentes.map(f => `<tr><td class="txt"><a href="${esc(f.pagina)}">${esc(f.titulo)}</a>${f.recurso && f.recurso !== f.titulo ? `<br><span class="nota">${esc(f.recurso)}</span>` : ""}</td><td class="txt">${esc(f.editor)}</td><td class="txt">${esc(uso(f))}</td><td class="txt"><a href="${esc(f.url)}" aria-label="${/\.zip$/i.test(f.url) ? "ZIP" : "CSV"}: ${T("descargar el fichero oficial", "download the official file")} ${esc(f.recurso || f.titulo)}">${/\.zip$/i.test(f.url) ? "ZIP" : "CSV"}</a><br><span class="nota">${esc(fechaCorta(f.fecha_descarga_utc))}</span></td><td class="txt"><abbr title="${esc(f.licencia_titulo || "")}">${/attribution/i.test(f.licencia_titulo || "") ? "CC BY" : esc(f.licencia_titulo || "")}</abbr></td></tr>`).join("") + "</tbody>";
    document.getElementById("tabla-fuentes").innerHTML = h;
  })();

  // ------------------------------------------------------------------ reutiliza: API abierta y MCP
  const API_URL = SITIO + "/api/v1/";
  const respuesta = document.getElementById("respuesta"), respEstado = document.getElementById("respuesta-estado");
  let respuestaActiva = false;  // se activa al llegar a la sección; desde entonces sigue al municipio elegido
  function reutiliza() {
    if (!respuesta) return;
    const cm = estado.sel, ruta = `municipios/${cm}.json`;
    $("#cod-curl").textContent = `curl ${API_URL}${ruta}`;
    $("#ruta-municipio").setAttribute("href", "api/v1/" + ruta);
    $("#respuesta-abrir").setAttribute("href", "api/v1/" + ruta);
    $("#probar-nombre").textContent = MUN[cm].n;
    if (respuestaActiva && respuesta.dataset.cm !== cm) cargarRespuesta();
  }
  async function cargarRespuesta() {
    const cm = estado.sel, ruta = `api/v1/municipios/${cm}.json`;
    respuestaActiva = true;
    respuesta.setAttribute("aria-busy", "true");
    try {
      const r = await fetch(ruta, { headers: { Accept: "application/json" } });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const txt = await r.text();
      JSON.parse(txt);
      if (cm !== estado.sel) return;  // llegó tarde: ya se eligió otro municipio
      respuesta.textContent = txt;
      respuesta.dataset.cm = cm;
      respuesta.hidden = false;
      respuesta.scrollTop = 0;
      respEstado.textContent = T(`HTTP ${r.status}, ${f1.format(new Blob([txt]).size / 1024)} KB: el fichero tal cual lo recibe cualquier programa. Cambia al elegir otro municipio en el mapa.`, `HTTP ${r.status}, ${f1.format(new Blob([txt]).size / 1024)} KB: the file exactly as any program receives it, with its field names in Spanish. It changes when you choose another municipality on the map.`);
    } catch (e) {
      respuesta.hidden = true;
      delete respuesta.dataset.cm;
      respEstado.innerHTML = T(`No se ha podido leer <code>${esc(ruta)}</code> desde esta copia de la web (${esc(e.message)}). ` +
        `Si la has abierto como fichero local, el navegador bloquea la lectura: <a href="${API_URL}municipios/${cm}.json">ábrela en la web publicada</a>.`,
        `<code>${esc(ruta)}</code> could not be read from this copy of the website (${esc(e.message)}). ` +
        `If you opened it as a local file, the browser blocks the read: <a href="${API_URL}municipios/${cm}.json">open it on the published website</a>.`);
    } finally {
      respuesta.removeAttribute("aria-busy");
    }
  }
  if (respuesta) {
    const sec = document.getElementById("reutiliza");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); cargarRespuesta(); } }, { rootMargin: "300px 0px" });
      io.observe(sec);
    } else cargarRespuesta();
  }
  document.querySelectorAll(".copiar").forEach(b => b.addEventListener("click", async () => {
    const el = document.getElementById(b.dataset.copia);
    let ok = false;
    try { await navigator.clipboard.writeText(el.textContent); ok = true; } catch (e) {
      const r = document.createRange(); r.selectNodeContents(el);
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      try { ok = document.execCommand("copy"); } catch (e2) { ok = false; }
    }
    b.textContent = ok ? T("Copiado", "Copied") : T("Selecciónalo y cópialo", "Select it and copy it");
    document.getElementById("anuncio").textContent = ok ? T("Copiado al portapapeles.", "Copied to the clipboard.") : T("No se pudo copiar: el texto queda seleccionado.", "It could not be copied: the text is left selected.");
    clearTimeout(b._t);
    b._t = setTimeout(() => { b.textContent = T("Copiar", "Copy"); }, 2200);
  }));
  // ejemplo de respuesta de prevision_municipio, con las mismas cifras y el mismo formato que el servidor MCP
  (function ejemploMcp() {
    const el = document.getElementById("ejemplo-mcp"), cm = "28058", m = MUN[cm];
    if (!el || !m || !m.p1) return;
    // la respuesta del servidor está en español: también sus números, sea cual sea el idioma de la página
    const n0 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" }), n1 = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const ent = v => n0.format(Math.round(v)).replace("-", MENOS), pct = v => signo(v) + n1.format(Math.abs(v)) + NBSP + "%";
    const base = m.y1[m.y1.length - 1], c = v => pct((v / base - 1) * 100);
    const linea = k => { const p = m.p1[k]; return `- ${R.cursos_p1[k]}: ${ent(p[0])} alumnos (${ent(p[1])}–${ent(p[2])}); frente a ${R.base}, ${c(p[0])} (${c(p[1])} a ${c(p[2])}).`; };
    el.textContent = [`${m.n} (código INE ${cm}, área ${m.z}) · 1.º de primaria.`,
      `Último curso con matrícula publicada: ${R.base}, con ${ent(base)} alumnos.`, "",
      "Previsión del radar (entre paréntesis, el intervalo del 80 %):", linea(0), "…", linea(m.p1.length - 1)].join("\n");
  })();

  // ------------------------------------------------------------------ portada: mapa resumen y accesos directos
  const ESCRITORIO = window.matchMedia("(min-width: 960px)");
  function irA(cm, destino) {  // elige el municipio y lleva a su ficha (o a su tabla de acierto)
    seleccionar(cm, true);
    const objetivo = destino === "acierto" ? document.getElementById("ficha-acierto")
      : ESCRITORIO.matches ? document.querySelector(".rejilla-mapa") : document.getElementById("ficha");  // en escritorio, mapa y ficha a la vez
    (objetivo || document.getElementById("mapa")).scrollIntoView({ behavior: "smooth", block: "start" });
  }
  document.querySelectorAll("[data-ir]").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    irA(a.dataset.ir, a.dataset.destino);
  }));
  (function portada() {
    const sv = document.getElementById("svg-portada");
    if (!sv) return;
    sv.setAttribute("viewBox", R.mapa.viewBox);
    const g = document.createElementNS(SVGNS, "g"), cajas = {};
    sv.appendChild(g);
    const nivelP1 = { iP1: R.cursos_p1.length - 1 };
    Object.keys(R.mapa.d).forEach(cm => {
      const p = document.createElementNS(SVGNS, "path"), m = MUN[cm];
      const pr = m.p1 && m.p1[nivelP1.iP1], base = m.y1 && m.y1[m.y1.length - 1];
      p.setAttribute("d", R.mapa.d[cm]);
      p.setAttribute("class", "m");
      p.dataset.cm = cm;
      if (pr && pr[0] != null && base) {
        const cambio = (pr[0] / base - 1) * 100, claro = pr[2] < base || pr[1] > base;
        p.setAttribute("fill", DIV.colores[clase(cambio, DIV.cortes)]);
        if (!claro) p.setAttribute("fill-opacity", "0.42");
      } else p.setAttribute("fill", "url(#rayado-p)");
      const t = document.createElementNS(SVGNS, "title");
      t.textContent = m.n + (pr && base ? T(`: ${pct((pr[0] / base - 1) * 100)} en 1.º de primaria`, `: ${pct((pr[0] / base - 1) * 100)} in first grade`) : "");
      p.appendChild(t);
      g.appendChild(p);
      cajas[cm] = p;
    });
    const defsP = document.createElementNS(SVGNS, "defs");
    defsP.innerHTML = '<pattern id="rayado-p" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)"><rect width="7" height="7" fill="#f1efea"/><line x1="0" y1="0" x2="0" y2="7" stroke="#c8c5bc" stroke-width="2.4"/></pattern>';
    sv.insertBefore(defsP, g);
    const hov = document.createElementNS(SVGNS, "path"); hov.setAttribute("class", "hov");
    sv.appendChild(hov);
    sv.addEventListener("pointermove", e => {
      const cm = e.target.dataset && e.target.dataset.cm;
      hov.setAttribute("d", cm && e.pointerType !== "touch" ? R.mapa.d[cm] : "");
    });
    sv.addEventListener("pointerleave", () => hov.setAttribute("d", ""));
    sv.addEventListener("click", e => {
      const cm = e.target.closest("[data-cm]");
      if (cm) irA(cm.dataset.cm, "ficha");
    });
    // etiquetas directas: la capital, el área Sur y Fuenlabrada
    const centro = cms => {
      let x = 0, y = 0, n = 0;
      cms.forEach(cm => { const b = cajas[cm].getBBox(); if (!b.width) return; x += b.x + b.width / 2; y += b.y + b.height / 2; n++; });
      return n ? [x / n, y / n] : null;
    };
    const etiquetas = document.createElementNS(SVGNS, "g");
    etiquetas.setAttribute("class", "etiquetas");
    etiquetas.setAttribute("aria-hidden", "true");
    const texto = (x, y, l1, l2, ancla_, cls, cm) =>
      `<text x="${x}" y="${y}" text-anchor="${ancla_}" class="${cls || ""}"${cm ? ` data-cm="${cm}"` : ""}><tspan class="e-nombre" x="${x}">${esc(l1)}</tspan>${l2 ? `<tspan class="e-cifra" x="${x}" dy="1.05em">${esc(l2)}</tspan>` : ""}</text>`;
    const P = R.resumen.proyeccion_1o;
    const cCap = centro([CAP]), cSur = centro(Object.keys(MUN).filter(cm => MUN[cm].z === "Sur" && cajas[cm])), cFue = centro(["28058"]);
    let h = "";
    if (cCap) h += texto(cCap[0] + 6, cCap[1] - 8, T("Capital", "Madrid city"), pct(P.capital.cambio_pct, 1), "middle");
    if (cSur) h += texto(cSur[0] + 70, cSur[1] + 175, T("Sur", "South"), pct(P.por_area_cambio_pct.Sur, 1), "start");
    if (cFue && MUN["28058"]) {
      h += `<circle class="e-punto" cx="${cFue[0]}" cy="${cFue[1]}" r="9" data-cm="28058"/>`;
      h += texto(cFue[0] - 18, cFue[1] + 10, "Fuenlabrada", "", "end", "e-fue", "28058");
    }
    etiquetas.innerHTML = h;
    sv.appendChild(etiquetas);
  })();

  // ------------------------------------------------------------------ el mapa en el tiempo: de 2024/25 a 2030/31, año a año
  (function tiempo() {
    const caja_ = document.getElementById("tiempo");
    if (!caja_) return;
    const boton = document.getElementById("tiempo-play"), rango = document.getElementById("tiempo-rango");
    const cursoTxt = document.getElementById("tiempo-curso"), totalTxt = document.getElementById("tiempo-total");
    const P = R.resumen.proyeccion_1o, N = R.cursos_p1.length;  // 0 = 2024/25 (real); 1..N = cursos previstos
    const QUIETO = window.matchMedia("(prefers-reduced-motion: reduce)");
    const NEUTRO = DIV.colores[clase(0, DIV.cortes)];
    let reloj = null, propio = false, tocado = false;
    const icono = boton.querySelector(".tiempo-icono");

    function rotulo(v) {
      const r = v > 0 ? P.region[v - 1] : null;
      cursoTxt.textContent = v > 0 ? R.cursos_p1[v - 1] : R.base;
      totalTxt.textContent = r ? T(`${ent(r.prevision)} alumnos de 1.º previstos en la región (${pct(r.cambio_pct, 1)})`, `${ent(r.prevision)} first-grade pupils forecast in the region (${pct(r.cambio_pct, 1)})`) : T(`${ent(P.real_base)} alumnos de 1.º en la región: el último dato real`, `${ent(P.real_base)} first-grade pupils in the region: the last actual figure`);
      rango.value = String(v);
      rango.setAttribute("aria-valuetext", v > 0 ? R.cursos_p1[v - 1] : R.base + T(", dato real", ", actual figure"));
    }
    const resumenEl = document.getElementById("resumen-mapa");
    function fijarAlto() { if (resumenEl && !resumenEl.style.minHeight) resumenEl.style.minHeight = resumenEl.offsetHeight + "px"; }  // la frase de arriba no mueve el mapa
    function fotograma(v) {
      fijarAlto();
      propio = true;
      if (estado.nivel !== "p1" || estado.modo !== "cambio") {  // el tiempo se cuenta en 1.º de primaria y en cambio previsto
        estado.nivel = "p1"; estado.modo = "cambio";
        document.querySelector('input[name="nivel"][value="p1"]').checked = true;
        document.querySelector('input[name="modo"][value="cambio"]').checked = true;
      }
      estado.iP1 = Math.max(0, v - 1);
      opcionesCurso();
      pintarMapa();
      if (v === 0) {  // punto de partida: el curso real, sin cambio en ningún municipio
        Object.entries(caminos).forEach(([cm, p]) => { if (dato(MUN[cm])) { p.setAttribute("fill", NEUTRO); p.setAttribute("fill-opacity", "1"); } });
        if (resumenEl) resumenEl.innerHTML = T(`1.º de primaria en ${esc(R.base)}: el último curso con matrícula publicada, punto de partida de la previsión.`, `First grade in ${esc(R.base)}: the last school year with published enrolment, where the forecast starts.`);
      }
      rotulo(v);
      propio = false;
    }
    function parar(final) {
      if (reloj) { clearTimeout(reloj); reloj = null; }
      svg.classList.remove("anima");
      icono.textContent = "▶";
      boton.setAttribute("aria-label", T("Reproducir el mapa de 2025 a 2030", "Play the map from 2025 to 2030"));
      if (final) {  // la ficha solo se redibuja si alguien la abrió a mitad de la animación (así no se cierran sus desplegables)
        const k = document.querySelector("#ficha .kpi-etq");
        propio = true;
        if (k && k.textContent.indexOf(R.cursos_p1[estado.iP1]) < 0) ficha();
        tablaMunicipios();
        propio = false;
      }
    }
    function reproducir() {
      parar(false);
      svg.classList.add("anima");
      icono.textContent = "❚❚";
      boton.setAttribute("aria-label", T("Pausar", "Pause"));
      let v = +rango.value >= N ? 0 : +rango.value;
      fotograma(v);
      const paso = () => {
        v++;
        fotograma(v);
        if (v >= N) { reloj = null; setTimeout(() => parar(true), 600); return; }
        reloj = setTimeout(paso, 800);
      };
      reloj = setTimeout(paso, v === 0 ? 1000 : 800);
    }
    boton.addEventListener("click", () => { tocado = true; if (reloj) parar(true); else reproducir(); });
    rango.addEventListener("input", () => { tocado = true; parar(false); fotograma(+rango.value); });
    rango.addEventListener("change", () => { propio = true; ficha(); tablaMunicipios(); propio = false; });
    tiempoSync = () => {  // si alguien cambia el curso, la etapa o el modo a mano, el control lo refleja
      if (propio) return;
      parar(false);
      const enP1 = estado.nivel === "p1" && estado.modo === "cambio";
      caja_.classList.toggle("tiempo-fuera", !enP1);
      rotulo(estado.iP1 + 1);
      if (!enP1) cursoTxt.textContent = estado.nivel === "p1" ? R.cursos_p1[estado.iP1] : R.cursos_pi[estado.iPI];
    };
    rotulo(N);
    // con scroll guiado (movimiento.js, pantallas anchas) el curso avanza al bajar; ahí no se reproduce solo
    const GUIADO = document.documentElement.classList.contains("mov-pin");
    window.radarTiempo = { N, fotograma, libre: () => !tocado && !reloj && estado.nivel === "p1" && estado.modo === "cambio", anima: si => svg.classList.toggle("anima", si), fin: () => parar(true) };
    // se reproduce solo una vez, al llegar al mapa (nunca en ?demo ni con movimiento reducido)
    if (!GUIADO && !DEMO && !QUIETO.matches && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(ents => {
        if (!ents.some(e => e.isIntersecting)) return;
        io.disconnect();
        if (!tocado && estado.nivel === "p1" && estado.modo === "cambio" && estado.iP1 === N - 1) { rango.value = "0"; reproducir(); }
      }, { threshold: 0.55 });
      io.observe(svg);
    }
  })();

  // ------------------------------------------------------------------ ¿Y en tu municipio?: la clase de 20 sillas, redibujada
  let aula = () => false;  // redibuja la clase con un municipio; lo usan también los agentes (RadarPage)
  const deM = (function tuMunicipio() {
    const sv = document.querySelector(".aula-sillas"), form = document.getElementById("tm");
    if (!sv || !form) return null;
    const campo = document.getElementById("tm-buscar"), texto = document.getElementById("tm-texto"), enlace = document.getElementById("tm-ficha");
    const ley = document.getElementById("tm-ley"), titulo = document.getElementById("aula-titulo");
    const ultimo = R.cursos_p1[R.cursos_p1.length - 1];
    const norma = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
    const d2030 = m => {  // siempre el último curso previsto, aunque el mapa muestre otro
      const p = m.p1 && m.p1[m.p1.length - 1], base = m.y1 && m.y1[m.y1.length - 1];
      if (!p || p[0] == null || !base) return null;
      return { p: p[0], lo: p[1], hi: p[2], base, cambio: (p[0] / base - 1) * 100, claro: p[2] < base || p[1] > base };
    };
    const conColegio = ordenNombres.filter(cm => MUN[cm].col && d2030(MUN[cm]));
    document.getElementById("tm-lista").innerHTML = conColegio.map(cm => `<option value="${esc(MUN[cm].n)}"></option>`).join("");
    titulo.remove();
    const inicial = { html: texto.innerHTML, ley: ley.innerHTML, titulo: titulo.textContent, sillas: sv.innerHTML };
    sv.prepend(titulo);
    // orden en que se vacían (o se marcan) las sillas: las cuatro primeras son las de la portada
    const ORDEN = [3, 6, 14, 15, 10, 18, 1, 12, 8, 17, 5, 2, 19, 7, 11, 0, 13, 9, 16, 4];
    const MAX_NUEVAS = 10;
    const silla = (x, y, cls, i) => `<g class="silla${cls ? " " + cls : ""}"${i != null ? ` style="--i:${i}"` : ""} transform="translate(${x} ${y})"><g class="nino"><circle cx="20" cy="11" r="8"/><path d="M5 37C5 26 11 21 20 21S35 26 35 37Z"/></g>${cls === "vacia" ? '<circle class="hueco" cx="20" cy="11" r="8"/>' : ""}<rect class="respaldo" x="3" y="27" width="34" height="15" rx="3"/><rect class="asiento" x="1" y="44" width="38" height="4" rx="2"/><path class="patas" d="M6 48v9M34 48v9"/></g>`;

    function buscar(q) {
      const t = norma(q);
      if (!t) return null;
      if (/^\d{5}$/.test(t)) return MUN[t] ? t : null;
      const exacto = Object.keys(MUN).find(cm => norma(MUN[cm].n) === t);
      if (exacto) return exacto;
      const empieza = conColegio.filter(cm => norma(MUN[cm].n).startsWith(t));
      if (empieza.length) return empieza[0];
      const contiene = conColegio.filter(cm => norma(MUN[cm].n).includes(t));
      return contiene.length ? contiene[0] : null;
    }

    function aulasTxt(dif) {  // a 20 alumnos por aula, como en la portada
      const n = Math.abs(dif) / 20, cual = dif < 0 ? T("menos", "fewer") : T("más", "more");
      if (n < 0.5) return "";
      if (n < 1.5) return T(` · un aula ${cual}`, ` · about one classroom ${cual}`);
      return T(` · unas ${ent(n >= 50 ? Math.round(n / 10) * 10 : Math.round(n))} aulas ${cual}`, ` · about ${ent(n >= 50 ? Math.round(n / 10) * 10 : Math.round(n))} classrooms ${cual} at 20 pupils each`);
    }

    function pintar(cm, alCargar) {
      const m = MUN[cm];
      if (!m || !m.col) {
        sv.innerHTML = inicial.sillas; sv.prepend(titulo); sv.classList.add("re");
        texto.innerHTML = m ? `<strong>${esc(m.n)}</strong> ${T("no tiene colegio de primaria: sus niños se escolarizan en municipios vecinos.", "has no primary school: its children go to school in neighbouring municipalities.")}` : inicial.html;
        ley.className = "ley-vacia"; ley.innerHTML = inicial.ley; titulo.textContent = inicial.titulo;
        if (m) { enlace.hidden = false; enlace.href = "#municipio=" + cm; enlace.dataset.cm = cm; } else enlace.hidden = true;
        return;
      }
      const d = d2030(m);
      const n = Math.min(Math.round(20 * Math.abs(d.cambio) / 100), d.cambio < 0 ? 20 : MAX_NUEVAS);
      const baja = d.cambio < 0, claro = !!d.claro;
      const cls = baja ? (claro ? "vacia" : "duda-menos") : (claro ? "nueva" : "duda-mas");
      const total = baja ? 20 : 20 + n, filas = Math.ceil(total / 5);
      const marcadas = new Map((baja ? ORDEN.slice(0, n) : Array.from({ length: n }, (_, k) => 20 + k)).map((p, k) => [p, k]));
      let h = "";
      for (let p = 0; p < total; p++) {
        const x = 8 + 54 * (p % 5), y = 6 + 72 * Math.floor(p / 5);
        h += marcadas.has(p) ? silla(x, y, cls, marcadas.get(p)) : silla(x, y, "", null);
      }
      // con sillas nuevas la clase crece hacia atrás: se encoge para caber en el mismo hueco (sin mover la página)
      const s = filas > 4 ? 280 / (72 * filas - 8) : 1;
      sv.innerHTML = s < 1 ? `<g transform="translate(${((272 - 272 * s) / 2).toFixed(1)} 0) scale(${s.toFixed(4)})">${h}</g>` : h;
      sv.prepend(titulo);
      sv.classList.toggle("re", !alCargar);
      const recortado = !baja && Math.round(20 * d.cambio / 100) > MAX_NUEVAS;
      const sillasTxt = n === 0 ? T("las 20 sillas siguen ocupadas", "all 20 chairs stay taken")
        : baja ? T(`${n} de cada 20 sillas ${claro ? "vacías" : "podrían quedar vacías"}`, `${n} of every 20 chairs ${claro ? "empty" : "may be empty"}`)
        : T(`${n}${recortado ? " o más" : ""} sillas nuevas por cada 20${claro ? "" : ", si se cumple"}`, `${n}${recortado ? " or more" : ""} new chairs for every 20${claro ? "" : ", if the forecast holds"}`);
      titulo.textContent = T(`Clase de 1.º de primaria en ${m.n} en ${ultimo}: ${sillasTxt}, por un cambio previsto del ${pct(d.cambio)}.`, `A first-grade classroom in ${m.n} in ${ultimo}: ${sillasTxt}, for a forecast change of ${pct(d.cambio)}.`);
      const tipo = baja ? (claro ? "ley-vacia" : "ley-duda") : (claro ? "ley-nueva" : "ley-duda-mas");
      ley.className = tipo;
      ley.innerHTML = `<span>${baja ? (claro ? T("una silla vacía en ", "a chair forecast empty in ") + esc(ultimo) : T("una silla quizá vacía", "a chair that may be empty")) : (claro ? T("una silla nueva en ", "a new chair in ") + esc(ultimo) : T("una silla quizá nueva", "a chair that may be new"))}</span>`;
      const cola = claro ? aulasTxt(d.p - d.base) : ` · <span class="tm-incierto">${T("incierto: el intervalo incluye que no cambie", "uncertain: the interval includes no change")}</span>`;
      texto.innerHTML = T(`<strong>${esc(m.n)}</strong>: de ${ent(d.base)} alumnos de 1.º en ${esc(R.base)} a unos ${ent(d.p)} en ${esc(ultimo)} (<strong>${pct(d.cambio)}</strong>), entre ${ent(d.lo)} y ${ent(d.hi)}${cola}.`,
        `<strong>${esc(m.n)}</strong>: from ${ent(d.base)} first-grade pupils in ${esc(R.base)} to about ${ent(d.p)} in ${esc(ultimo)} (<strong>${pct(d.cambio)}</strong>), 80% interval ${ent(d.lo)} to ${ent(d.hi)}${cola}.`) +
        (recortado ? T(` En el dibujo, ${MAX_NUEVAS} sillas nuevas como máximo.`, ` The drawing shows ${MAX_NUEVAS} new chairs at most.`) : "");
      enlace.hidden = false; enlace.href = "#municipio=" + cm; enlace.dataset.cm = cm;
    }

    function elegir(cm, alCargar) {
      pintar(cm, alCargar);
      if (!alCargar) {
        try {
          const u = new URL(location.href);
          if (cm) u.searchParams.set("m", cm); else u.searchParams.delete("m");
          history.replaceState(null, "", u.pathname + u.search + u.hash);
        } catch (e) { /* file:// en algunos navegadores */ }
      }
    }

    form.addEventListener("submit", e => {
      e.preventDefault();
      const q = campo.value;
      if (!norma(q)) { elegir(null); return; }
      const cm = buscar(q);
      if (cm) { campo.value = MUN[cm].n; elegir(cm); }
      else texto.innerHTML = T(`No encuentro «${esc(q.trim())}» entre los ${conColegio.length} municipios con colegio de primaria. Prueba con otro nombre o elige uno de la lista.`, `I cannot find “${esc(q.trim())}” among the ${conColegio.length} municipalities with a primary school. Try another name or pick one from the list.`);
    });
    campo.addEventListener("input", () => {  // al elegir una sugerencia de la lista, sin pulsar «Ver»
      const t = norma(campo.value);
      if (!t) { elegir(null); return; }
      const cm = conColegio.find(c => norma(MUN[c].n) === t);
      if (cm) elegir(cm);
    });
    enlace.addEventListener("click", e => {
      if (!enlace.dataset.cm) return;
      e.preventDefault();
      irA(enlace.dataset.cm, "ficha");
    });

    aula = cm => { if (!MUN[cm]) return false; campo.value = MUN[cm].n; elegir(cm); return true; };

    // ?m=28058 o ?m=Fuenlabrada abre la portada directamente en ese municipio
    let q = null;
    try { q = new URLSearchParams(location.search).get("m"); } catch (e) { /* sin URLSearchParams */ }
    const cm0 = q ? buscar(q) : null;
    if (cm0) { campo.value = MUN[cm0].n; pintar(cm0, true); }
    return cm0;
  })();

  // ------------------------------------------------------------------ arranque
  const m = /municipio=(\d{5})/.exec(location.hash);
  if (m && MUN[m[1]]) estado.sel = m[1];
  else if (deM) estado.sel = deM;
  opcionesCurso();
  selMuni.value = estado.sel;
  actualizar();
  reutiliza();
  document.documentElement.classList.add("listo");

  // ------------------------------------------------------------------ al llegar con el scroll: revelar, una sola vez, lo que aún no se ha visto
  (function revelar() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const formato = (v, dec) => new Intl.NumberFormat("es-ES", { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: "always" }).format(v);
    function contar(el, retraso) {  // cuenta de 0 a la cifra que ya está escrita; el ancho queda fijo para no mover nada
      const final = el.textContent, m = /\d[\d.]*(,\d+)?/.exec(final);
      if (!m) return;
      const dec = m[1] ? m[1].length - 1 : 0, v = parseFloat(m[0].replace(/\./g, "").replace(",", "."));
      if (!(v > 0)) return;
      el.style.display = "inline-block"; el.style.minWidth = el.getBoundingClientRect().width + "px";
      const antes = final.slice(0, m.index), despues = final.slice(m.index + m[0].length);
      el.textContent = antes + formato(0, dec) + despues;
      setTimeout(() => {
        const t0 = performance.now(), dur = 600;
        const paso = t => {
          const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          el.textContent = k < 1 ? antes + formato(v * e, dec) + despues : final;
          if (k < 1) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
      }, retraso);
    }
    const piezas = [
      { el: document.querySelector(".flujo"), contar: [[".paso:nth-child(1) .paso-num [data-r]", 0], [".paso:nth-child(3) .paso-num [data-r]", 520]] },
      { el: document.querySelector(".barras"), contar: [[".bf:nth-of-type(1) .bf-num", 0], [".bf:nth-of-type(2) .bf-num", 450]] },
      { el: document.querySelector(".tramo-mapa"), contar: [['.frase [data-r="aulas_menos"]', 0]] },
    ].filter(p => p.el);
    const svgP = document.getElementById("svg-portada");
    if (svgP) {  // el color del mapa de portada baja de norte a sur
      const caja = svgP.getBoundingClientRect();
      svgP.querySelectorAll("path.m").forEach(p => {
        const b = p.getBoundingClientRect(), y = caja.height ? (b.top + b.height / 2 - caja.top) / caja.height : 0;
        p.style.setProperty("--d", Math.max(0, Math.min(1, y)).toFixed(3));
      });
    }
    const io = new IntersectionObserver(ents => ents.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const p = piezas.find(x => x.el === e.target);
      p.contar.forEach(([sel, ms]) => { const el = p.el.querySelector(sel); if (el) contar(el, ms); });
      p.el.classList.remove("por-ver");
      p.el.classList.add("visto");
    }), { threshold: 0.3 });
    piezas.forEach(p => {
      if (p.el.getBoundingClientRect().top < window.innerHeight) return;  // ya a la vista al cargar: se queda como está
      p.el.classList.add("por-ver");
      io.observe(p.el);
    });
  })();
  // ------------------------------------------------------------------ lo que los agentes pueden pedirle a la página (site-actions.js)
  // Las mismas operaciones que hace el visitante con la portada, el mapa y la ficha. No mueven el foco.
  window.RadarPage = {
    lang: () => (EN ? "en" : "es"),
    state: () => ({ municipality: estado.sel, stage: estado.nivel === "p1" ? "first_grade" : "preschool_3_5", course: estado.nivel === "p1" ? R.cursos_p1[estado.iP1] : R.cursos_pi[estado.iPI] }),
    show(cm, view) {
      if (!MUN[cm]) return { ok: false, reason: "Unknown municipality." };
      const lleva = el => { if (el) el.scrollIntoView({ behavior: document.documentElement.classList.contains("mov") ? "smooth" : "auto", block: "start" }); };
      if (view === "classroom") {
        if (!aula(cm)) return { ok: false, reason: "The first screen's classroom is not on this page." };
        seleccionar(cm, true);
        lleva(document.querySelector(".cabecera"));
        return { ok: true, view: "classroom" };
      }
      if (!MUN[cm].col && view === "track_record") view = "card";
      aula(cm);
      seleccionar(cm, true);
      const tabla = view === "track_record" ? document.getElementById("ficha-acierto") : null;
      lleva(tabla || (ESCRITORIO.matches ? document.querySelector(".rejilla-mapa") : document.getElementById("ficha")));
      return { ok: true, view: tabla ? "track_record" : "card" };
    },
  };

  window.addEventListener("hashchange", () => {  // enlaces internos del tipo #municipio=28058
    const h = /municipio=(\d{5})/.exec(location.hash);
    if (h && MUN[h[1]] && h[1] !== estado.sel) seleccionar(h[1], true);
  });
})();
