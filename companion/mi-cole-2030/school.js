// Mi cole en 2030: the sheet's logic, with no page and no network, so tests can run it.
// The arithmetic is deliberately simple and is printed on the sheet: the school keeps its
// present share of the town's first-grade pupils. Nothing here is a forecast of its own.

const fold = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();

export class SchoolPlan {
  static fold = fold;

  /**
   * Find a town in the radar's open index by its name. Accents and case do not matter, and
   * "Álamo, El" matches "El Álamo".
   *
   * :param index: The radar's api/v1/index.json.
   * :param name: The town's name as written.
   * :return: The index entry, or null when no town or more than one town matches.
   */
  static town(index, name) {
    let q = fold(name).replace(/^(?:ayuntamiento|municipio|town|city) (?:de |of )?/, "");
    if (!q) return null;
    const flipped = q.match(/^(.*) (el|la|los|las)$/);
    if (flipped) q = `${flipped[2]} ${flipped[1]}`;
    const all = index.municipios;
    const bare = m => fold(m.municipio).replace(/^(?:el|la|los|las) /, "");
    const exact = all.filter(m => fold(m.municipio) === q || bare(m) === q);
    if (exact.length === 1) return exact[0];
    const starts = all.filter(m => m.tiene_colegio && (fold(m.municipio).startsWith(q) || bare(m).startsWith(q)));
    return starts.length === 1 ? starts[0] : null;
  }

  /** "2030", "2030/31" or "2030-2031" → "2030/31"; null when it is not a school year. */
  static course(value) {
    const m = String(value ?? "").trim().match(/^(20\d\d)(?:\s*[/\-–]\s*(?:20)?(\d\d))?$/);
    if (!m) return null;
    const y = Number(m[1]);
    if (m[2] && Number(m[2]) !== (y + 1) % 100) return null;
    return `${y}/${String((y + 1) % 100).padStart(2, "0")}`;
  }

  /**
   * The radar's own figures for a town and a school year, from its open file.
   *
   * :param file: The radar's api/v1/municipios/<code>.json.
   * :param course: The school year, such as "2030/31".
   * :return: The figures as whole pupils, or null when the radar has no forecast for that year.
   */
  static radarRow(file, course) {
    const block = file.primero_primaria;
    const p = block && block.prevision.find(x => x.curso === course);
    if (!p) return null;
    // How far the method was off at this distance, in municipalities of this size: the radar
    // publishes it next to the forecast, so the sheet's action can quote it without a model.
    const cell = file.fiabilidad && file.fiabilidad.error_mediano_grupo_pct && file.fiabilidad.error_mediano_grupo_pct[String(p.h)];
    return {
      past_error: cell ? { years_ahead: p.h, radar: cell.radar, assuming_nothing_changes: cell.ingenuo } : null,
      town: file.municipio, code: file.cmun, course,
      last_published: { course: file.base, pupils: block.alumnos_base },
      forecast: Math.round(p.prevision), interval_80: [Math.round(p.p10), Math.round(p.p90)],
      courses: block.prevision.map(x => x.curso),
    };
  }

  /**
   * The radar's measured error for a row, as a sentence an agent quotes word for word.
   *
   * :param row: The radar's figures (radarRow).
   * :return: The sentence, or null when the radar publishes no error for that distance.
   */
  static pastErrorSentence(row) {
    const e = row.past_error;
    if (!e) return null;
    return `In school years that have already closed, the radar's forecasts made ${e.years_ahead} ${e.years_ahead === 1 ? "year" : "years"} ahead for municipalities of this size were off by a median of ${e.radar}%, against ${e.assuming_nothing_changes}% when assuming nothing changes.`;
  }

  /**
   * Compare the figures an agent passed with the radar's open data.
   *
   * :return: The names of the figures that differ; empty when all four match.
   */
  static differences(given, row) {
    const want = {
      town_last_published_pupils: row.last_published.pupils,
      town_forecast_pupils: row.forecast,
      interval_low: row.interval_80[0],
      interval_high: row.interval_80[1],
    };
    return Object.keys(want).filter(k => Number(given[k]) !== want[k]);
  }

  /**
   * The sheet: the town's forecast applied to the school's present share.
   *
   * :param own: The school's first-grade pupils in the last published school year.
   * :param perGroup: The most pupils in one group.
   * :param row: The radar's figures (radarRow).
   * :return: The school's expected pupils and groups, each with its range.
   */
  static compute(own, perGroup, row) {
    const base = row.last_published.pupils;
    const share = own / base;
    const groups = n => Math.max(n > 0 ? 1 : 0, Math.ceil(n / perGroup));
    const pupils = Math.round(share * row.forecast);
    const range = [Math.round(share * row.interval_80[0]), Math.round(share * row.interval_80[1])];
    return {
      share_percent: Math.round(share * 1000) / 10,
      pupils_now: own,
      groups_now: groups(own),
      expected_pupils: pupils,
      expected_pupils_range: range,
      expected_groups: groups(pupils),
      expected_groups_range: [groups(range[0]), groups(range[1])],
      pupils_per_group: perGroup,
    };
  }
}
