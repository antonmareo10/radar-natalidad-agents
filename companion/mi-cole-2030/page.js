// Mi cole en 2030: the page. The form is the visitor's; the sheet is written only by the
// plan action (site-actions.js), after it has checked the town's figures.
const en = () => document.documentElement.lang === "en";
const T = (es, english) => (en() ? english : es);
const fmt = n => new Intl.NumberFormat(en() ? "en-GB" : "es-ES", { maximumFractionDigits: 1, useGrouping: "always" }).format(n);
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export class SchoolPage {
  static EXAMPLE = { town: "Fuenlabrada", own: 52, perGroup: 25 };

  /** What the visitor wrote. Numbers that are missing or not valid come back as null. */
  static form() {
    const whole = (sel, min, max) => {
      const v = Number($(sel).value);
      return $(sel).value.trim() !== "" && Number.isInteger(v) && v >= min && v <= max ? v : null;
    };
    return {
      town: $("#f-town").value.trim(),
      own: whole("#f-own", 1, 2000),
      perGroup: whole("#f-group", 10, 30) ?? 25,
      course: $("#f-course").value,
    };
  }

  /** The groups as small squares: one per group, the uncertain ones dashed. */
  static groups(low, mid, high) {
    let out = "";
    for (let i = 1; i <= Math.max(high, mid); i += 1) {
      out += `<i class="${i <= low ? "sure" : i <= mid ? "likely" : "maybe"}"></i>`;
    }
    return out;
  }

  /** Write the sheet. Called only by the plan action. */
  static draw({ row, sheet, source }) {
    const s = sheet, range = s.expected_pupils_range, g = s.expected_groups_range;
    const groupsText = g[0] === g[1] ? fmt(s.expected_groups) : `${fmt(g[0])}–${fmt(g[1])}`;
    $("#sheet").hidden = false;
    $("#sheet-empty").hidden = true;
    $("#sheet-body").innerHTML = `
      <p class="sheet-town">${esc(row.town)} · ${T("1.º de primaria", "first grade")}</p>
      <div class="sheet-cols">
        <div class="sheet-col">
          <span class="sheet-when">${esc(row.last_published.course)} · ${T("publicado", "published")}</span>
          <span class="sheet-n">${fmt(s.pupils_now)}</span>
          <span class="sheet-what">${T("alumnos en tu colegio", "pupils at your school")}</span>
          <span class="sheet-groups" aria-hidden="true">${SchoolPage.groups(s.groups_now, s.groups_now, s.groups_now)}</span>
          <span class="sheet-g">${fmt(s.groups_now)} ${T(s.groups_now === 1 ? "grupo" : "grupos", s.groups_now === 1 ? "group" : "groups")}</span>
        </div>
        <div class="sheet-arrow" aria-hidden="true">→</div>
        <div class="sheet-col sheet-then">
          <span class="sheet-when">${esc(row.course)} · ${T("previsión", "forecast")}</span>
          <span class="sheet-n">${T("unos", "about")} ${fmt(s.expected_pupils)}</span>
          <span class="sheet-what">${T(`entre ${fmt(range[0])} y ${fmt(range[1])} alumnos`, `between ${fmt(range[0])} and ${fmt(range[1])} pupils`)}</span>
          <span class="sheet-groups" aria-hidden="true">${SchoolPage.groups(g[0], s.expected_groups, g[1])}</span>
          <span class="sheet-g">${groupsText} ${T("grupos", "groups")} ${T(`de hasta ${fmt(s.pupils_per_group)}`, `of up to ${fmt(s.pupils_per_group)}`)}</span>
        </div>
      </div>
      <table class="sheet-table">
        <caption>${T("Las cuentas, a la vista", "The arithmetic, in full")}</caption>
        <tbody>
          <tr><th>${T("El municipio, según el Radar de natalidad", "The town, according to the Radar de natalidad")}</th><td>${fmt(row.last_published.pupils)} → ${T("unos", "about")} ${fmt(row.forecast)} (${T("intervalo del 80 %", "80% interval")}: ${fmt(row.interval_80[0])}–${fmt(row.interval_80[1])})</td></tr>
          <tr><th>${T("Tu parte del municipio hoy", "Your share of the town today")}</th><td>${fmt(s.pupils_now)} / ${fmt(row.last_published.pupils)} = ${fmt(s.share_percent)}${T(" %", "%")}</td></tr>
          <tr><th>${T("Si mantienes esa parte", "If you keep that share")}</th><td>${fmt(s.share_percent)}${T(" %", "%")} × ${fmt(row.forecast)} ≈ ${fmt(s.expected_pupils)} (${fmt(range[0])}–${fmt(range[1])})</td></tr>
        </tbody>
      </table>
      <p class="sheet-check"><b>✓ ${T("Comprobado por código", "Checked by code")}</b> ${T("Las cifras del municipio coinciden con los datos abiertos del radar:", "The town's figures match the radar's open data:")} <a href="${esc(source)}">${esc(source.replace(/^https?:\/\//, ""))}</a></p>
      <p class="sheet-caveat">${T("Es una previsión, no una certeza. Supone que tu colegio mantiene su parte de los alumnos del municipio. Un colegio varía más que su municipio: el rango real es más ancho que el que ves. No dice si un grupo debe abrirse o cerrarse.", "A forecast, not a certainty. It assumes your school keeps its share of the town's pupils. One school varies more than its town: the real range is wider than the one shown. It does not say whether a group should open or close.")}</p>`;
    $("#sheet").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  static clear() {
    $("#sheet").hidden = true;
    $("#sheet-empty").hidden = false;
    $("#sheet-body").innerHTML = "";
  }

  static wire() {
    $("#example").addEventListener("click", () => {
      $("#f-town").value = SchoolPage.EXAMPLE.town;
      $("#f-own").value = SchoolPage.EXAMPLE.own;
      $("#f-group").value = SchoolPage.EXAMPLE.perGroup;
      SchoolPage.clear();
    });
    // A sheet written for other numbers would mislead: any change clears it.
    $("#school-form").addEventListener("input", () => SchoolPage.clear());
    $("#school-form").addEventListener("submit", e => e.preventDefault());
  }
}

if (typeof window !== "undefined") {
  window.SchoolPage = SchoolPage;
  SchoolPage.wire();
}
