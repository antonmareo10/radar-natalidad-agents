/* Radar de natalidad municipal — the radar's figures as tools for AI agents (site actions in
   the open agentic web spec). One definition per tool, shared by the page (site-actions.js),
   by the bridge that other agent sites load (bridge/bridge-actions.js) and by the MCP server
   (mcp-server.js). Every figure an agent can give comes from here, and here it comes from the
   published API files (api/v1/), which the Python model writes. The only arithmetic is the
   classroom equivalence, the same one the page's first screen does. */
import { ForecastCheck } from "./forecast-check.js";
import { METHOD, METHOD_TOPICS } from "./method.js";
import { radarData } from "./radar-data.js";

const AREA = { Capital: "Madrid city", Norte: "North", Sur: "South", Este: "East", Oeste: "West" };
const GROUP = {
  grande: "large (250 or more first-grade pupils in 2018/19)",
  mediano: "medium (50 to 249 first-grade pupils in 2018/19)",
  "pequeño": "small (fewer than 50 first-grade pupils in 2018/19)",
  "Madrid capital": "the city of Madrid, on its own (its interval uses the large municipalities' errors)",
};
const STAGE = {
  first_grade: { key: "primero_primaria", name: "first grade of primary school (children aged 6)", births: "nacidos", lag: 6 },
  preschool_3_5: { key: "infantil_3_5", name: "preschool, ages 3 to 5", births: "nacidos_3_cohortes", lag: null },
};
const FAMILIES = {
  up: "Families with small children are moving in. In municipalities like this the method tends to fall short: the real figure may be near the top of the interval.",
  flat: "The number of small children moves little compared with births.",
  down: "More families with small children leave than arrive.",
};
const REGION_WORDS = /^(?:(?:la |the )?(?:comunidad|region|región)(?: de madrid| of madrid)?|madrid region|toda la region|whole region|comunidad autonoma de madrid)$/;
const HOW_TO_SAY = "A forecast, not a certainty. Give the pupils with both ends of the 80% interval, and say how far the method was off in past school years.";

const int = v => (v == null ? null : Math.round(v));
const sign = v => (v < 0 ? -1 : 1);

/**
 * Builds the action definitions. `data` is a RadarData; `siteUrl` is the folder of index.html,
 * for links the agent can give the visitor.
 */
export class AgentTools {
  /**
   * :param data: The radar's open data.
   * :param siteUrl: The site's public URL, for the links in the results.
   * :param recordTool: Who has the track record where these tools run: the auditor agent on
   *     the site and over the bridge, the get_track_record tool over MCP.
   */
  constructor(data = radarData(), siteUrl = data.base, recordTool = "track_record_auditor") {
    this.data = data;
    this.siteUrl = siteUrl;
    this.recordTool = recordTool;
  }

  /** The read actions, in the order the model sees them. */
  reads() {
    return [
      this.findForecastAction(), this.regionOutlookAction(), this.rankChangesAction(), this.countClassroomsAction(),
      this.trackRecordAction(), this.methodAction(), this.checkAnswerAction(),
    ];
  }

  // ------------------------------------------------------------------ shared pieces

  pageUrl(code) {
    return new URL(`#municipio=${code}`, this.siteUrl).href;
  }

  /** Constants every answer may quote: the interval's level, the courses, the entry age. */
  baseResults() {
    const d = this.data;
    return [{
      interval_percent: 80, interval_quantiles: [10, 90], school_entry_age: 6, classroom_default_pupils: 20,
      last_published_course: d.baseCourse, first_grade_courses: d.firstGradeCourses, preschool_courses: d.preschoolCourses, preschool_ages: [3, 5],
    }];
  }

  /** "2030", "2030/31", "2030-2031" or 2030 → "2030/31"; null when it is not a course. */
  static course(value) {
    const m = String(value ?? "").trim().match(/^(?:20)?(\d{2})(?:\s*[/-]\s*(?:20)?(\d{2}))?$/);
    if (!m) return null;
    const y = Number(m[1]);
    if (m[2] && Number(m[2]) !== (y + 1) % 100) return null;
    return `20${m[1]}/${String((y + 1) % 100).padStart(2, "0")}`;
  }

  /** Resolve the municipality argument: a record, or a refusal the model can pass on. */
  async resolve(query) {
    await this.data.load();
    const raw = String(query || "").trim();
    const folded = raw.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    if (REGION_WORDS.test(folded)) {
      return { refusal: { ok: false, reason: "That is the whole region, not a municipality. Read the regional totals instead (the regional outlook).", scope: "region" } };
    }
    const found = this.data.search(raw);
    if (!found.length) {
      return { refusal: { ok: false, reason: `No municipality of the Comunidad de Madrid matches "${raw.slice(0, 60)}". The radar covers only the 179 municipalities of the Madrid region. Ask the visitor for the name as it is written in Spanish.` } };
    }
    const m = await this.data.municipality(found[0].cmun);
    return { m, others: found.slice(1, 5).map(o => o.municipio) };
  }

  place(m) {
    return {
      code: m.cmun,
      name: m.municipio,
      ...(m.zona ? { area: AREA[m.zona] || m.zona } : {}),
      inhabitants: m.poblacion?.habitantes ?? null,
      ...(m.cmun === "28079" ? { note: "This is the city of Madrid, not the whole region." } : {}),
    };
  }

  noSchool(m) {
    const born = m.nacidos?.at(-1);
    return {
      ok: true,
      municipality: { ...this.place(m), has_primary_school: false },
      forecast: null,
      warnings: [{ type: "no_primary_school", text: `${m.municipio} has no primary school: its children go to school in neighbouring municipalities and count in those forecasts.${born ? ` ${born.nacidos} children were born here in ${born.anio}.` : ""}` }],
      page: this.pageUrl(m.cmun),
    };
  }

  /** The warnings of the municipality's page, in English, for one stage. */
  warnings(m, stage) {
    const f = m.fiabilidad || {}, out = [];
    for (const a of f.avisos || []) {
      if (a.tipo === "municipio_pequeno" && stage === "first_grade") {
        const e = f.error_mediano_grupo_pct || {};
        const all = Object.values(e).map(x => x.radar).filter(x => x != null);
        out.push({ type: "small_municipality", text: `Small municipality: with so few pupils, two or three families change the percentage a lot. In this size group the method's median error goes from ${Math.min(...all)}% to ${Math.max(...all)}%, which is why the interval is wide. Read it together with the municipalities around it.` });
      }
      if (a.tipo === "error_propio_alto" && stage === "first_grade") {
        const p = f.error_propio;
        out.push({ type: "poor_record_here", text: `The radar has missed by a lot here in the past: a median error of ${p.mediana_abs_pct}% in its ${p.n} forecasts made two or more years ahead (on average it was ${p.media_pct > 0 ? "too high" : "too low"}, ${p.media_pct > 0 ? "+" : ""}${p.media_pct}%). The interval is the one of its size group and does not capture that: treat it with caution.` });
      }
      if (a.tipo === "infantil_pequeno" && stage === "preschool_3_5") {
        out.push({ type: "small_municipality_preschool", text: "In preschool, in small municipalities, the method does no better than assuming nothing changes: take it as a rough guide." });
      }
    }
    return out;
  }

  forecastRow(p) {
    return {
      course: p.curso,
      years_ahead: p.h,
      pupils: int(p.prevision),
      interval_80: [int(p.p10), int(p.p90)],
      change_percent: p.cambio_pct,
      change_interval_80: [p.cambio_p10, p.cambio_p90],
    };
  }

  static reading(p, base, baseCourse) {
    if (p.p90 < base) return `A clear fall: even the top of the 80% interval is below the ${baseCourse} figure.`;
    if (p.p10 > base) return `A clear rise: even the bottom of the 80% interval is above the ${baseCourse} figure.`;
    return `Uncertain direction: the 80% interval includes no change from ${baseCourse}.`;
  }

  // ------------------------------------------------------------------ find_forecast

  findForecastAction() {
    return {
      name: "find_forecast",
      description: "Find a municipality of the Comunidad de Madrid by name (or 5-digit INE code) and read the radar's forecast of pupils there for one school year, with its 80% interval, the last published figure and the change. Stage: first grade of primary school (to 2030/31) or preschool ages 3 to 5 (to 2027/28). Returns any warning about that municipality and the link to its page. It does not return how accurate the method has been. Call it before giving any figure about a municipality, in each turn that needs one.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["municipality"],
        properties: {
          municipality: { type: "string", minLength: 1, maxLength: 80, description: "The municipality's name as the visitor wrote it, or its 5-digit code." },
          course: { type: "string", maxLength: 12, description: "School year, such as 2030/31 (\"in 2030\" means 2030/31). Leave out for the furthest one." },
          stage: { type: "string", enum: ["first_grade", "preschool_3_5"], description: "Leave out for first grade of primary school." },
        },
      },
      execute: args => this.findForecast(args),
    };
  }

  async findForecast({ municipality, course, stage = "first_grade" }) {
    const r = await this.resolve(municipality);
    if (r.refusal) return r.refusal;
    const { m, others } = r;
    if (!m.tiene_colegio) return this.noSchool(m);
    const S = STAGE[stage], block = m[S.key];
    if (!block) return { ok: false, reason: `The radar has no ${S.name} forecast for ${m.municipio}.` };
    const rows = block.prevision;
    let wanted = rows.at(-1).curso;
    if (course != null && String(course).trim()) {
      wanted = AgentTools.course(course);
      if (!wanted || !rows.some(p => p.curso === wanted)) {
        return { ok: false, reason: `The radar forecasts ${S.name} only for these school years: ${rows.map(p => p.curso).join(", ")}. "${String(course).slice(0, 20)}" is not one of them.`, municipality: this.place(m) };
      }
    }
    const p = rows.find(x => x.curso === wanted);
    const base = block.alumnos_base;
    return {
      ok: true,
      // First, so that a model reads it before the figures.
      ...(stage === "first_grade" ? { track_record: this.recordPointer(m.municipio, p.curso) } : {}),
      municipality: { ...this.place(m), has_primary_school: true, size_group: GROUP[block.grupo] || block.grupo },
      stage: S.name,
      last_published: { course: m.base, pupils: base },
      forecast: {
        ...this.forecastRow(p),
        ...(S.lag ? { these_children_were_born_in: p.t - S.lag, births_that_year: p[S.births] } : { births_in_the_three_cohorts: p[S.births] }),
      },
      reading: AgentTools.reading(p, base, m.base),
      other_courses: rows.filter(x => x !== p).map(x => ({ course: x.curso, pupils: int(x.prevision), interval_80: [int(x.p10), int(x.p90)] })),
      warnings: this.warnings(m, stage),
      page: this.pageUrl(m.cmun),
      ...(others.length ? { other_matches: others } : {}),
      how_to_say_it: HOW_TO_SAY,
    };
  }

  /**
   * What a forecast's result says about its track record: that it is not there, and who has
   * it. The forecast and its measured error are kept apart on purpose (two agents on the
   * site, two tools over MCP), and this line is what makes a model go and get the other half.
   */
  recordPointer(name, course) {
    return `MISSING from this result: how far the method was off in past school years. Call ${this.recordTool} now for ${name}, ${course}, and answer only after it replies. Do not send the visitor to ask for it.`;
  }

  // ------------------------------------------------------------------ get_region_outlook

  regionOutlookAction() {
    return {
      name: "get_region_outlook",
      description: "Read the radar's totals for the whole Comunidad de Madrid: first-grade pupils in the last published school year and the forecast for each year to 2030/31 with its 80% interval, the change in the city of Madrid, in the rest and in each area, how many municipalities fall, the one figure the model never saw (2025/26), preschool totals and recent births. Call it for questions about the region, in each turn that needs it.",
      effect: "read",
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
      execute: () => this.regionOutlook(),
    };
  }

  async regionOutlook() {
    await this.data.load();
    const R = this.data.region, P = R.primero_primaria, last = P.prevision.at(-1), c = P.comprobacion_fuera_de_muestra;
    const row = p => ({
      course: p.curso, years_ahead: p.h, pupils: int(p.prevision), interval_80: [int(p.p10), int(p.p90)], change_percent: p.cambio_pct,
    });
    return {
      ok: true,
      scope: "region",
      region: "Comunidad de Madrid",
      stage: STAGE.first_grade.name,
      last_published: { course: R.base, pupils: P.real_base },
      forecast: { ...row(last), pupils_change: int(last.prevision) - P.real_base, pupils_change_interval_80: [int(last.p10) - P.real_base, int(last.p90) - P.real_base] },
      other_courses: P.prevision.slice(0, -1).map(row),
      by_area_change_percent: Object.fromEntries(Object.entries(P.por_area_cambio_pct).map(([k, v]) => [AREA[k] || k, v])),
      city_of_madrid: { last_published: P.capital.base, forecast_pupils: P.capital.prevision, change_percent: P.capital.cambio_pct },
      rest_of_the_region: { last_published: P.resto.base, forecast_pupils: P.resto.prevision, change_percent: P.resto.cambio_pct },
      municipalities_with_a_primary_school: P.municipios_con_colegio,
      municipalities_where_first_grade_falls: P.municipios_que_caen,
      check_on_a_figure_the_model_never_saw: {
        course: c.curso, forecast_made: c.previsto, published: c.publicado, published_figure_is_provisional: c.provisional,
        error_percent: c.error_pct, inside_the_interval: c.dentro_intervalo,
      },
      preschool_3_5: {
        last_published: R.infantil_3_5.real_base,
        forecast: R.infantil_3_5.prevision.map(p => ({ course: p.curso, pupils_no_interval: p.prevision, change_percent_no_interval: p.cambio_pct })),
        note: "The radar gives no interval for the regional preschool total; preschool intervals are by municipality.",
      },
      births_in_the_region: R.nacidos.slice(-7).map(n => ({ year: n.anio, births: n.nacidos })),
      how_to_say_it: HOW_TO_SAY,
    };
  }

  // ------------------------------------------------------------------ rank_changes

  rankChangesAction() {
    return {
      name: "rank_changes",
      description: "List the municipalities where first-grade pupils are forecast to fall most, or to rise most, from the last published school year to 2030/31, each with its forecast, its 80% interval and its change. Only municipalities with 100 or more first-grade pupils are ranked, because the others are too uncertain to order. Call it for questions about where it falls or rises most.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          direction: { type: "string", enum: ["falls", "rises"], description: "Leave out for the largest falls." },
          limit: { type: "integer", minimum: 1, maximum: 10, description: "How many to list. Leave out for 5." },
          area: { type: "string", enum: Object.values(AREA), description: "Only when the visitor names one area of the region. Leave out for the whole Madrid region; \"Madrid city\" is the capital alone." },
        },
      },
      execute: args => this.rankChanges(args),
    };
  }

  async rankChanges({ direction = "falls", limit = 5, area } = {}) {
    await this.data.load();
    const K = this.data.region.ranking_1o;
    let rows = K.municipios.filter(m => !area || AREA[m.zona] === area);
    rows = direction === "rises" ? rows.filter(m => m.cambio_pct > 0).reverse() : rows.filter(m => m.cambio_pct < 0);
    const first = rows[0];
    return {
      ok: true,
      course: K.curso,
      compared_with: this.data.baseCourse,
      ranked: "Municipalities with 100 or more first-grade pupils in the last published school year.",
      direction,
      ...(area ? { area } : {}),
      municipalities_in_the_ranking: K.municipios.length,
      list: rows.slice(0, limit).map(m => ({
        code: m.cmun, name: m.municipio, area: AREA[m.zona] || m.zona,
        last_published_pupils: m.alumnos_base, pupils: int(m.prevision), interval_80: [int(m.p10), int(m.p90)],
        change_percent: m.cambio_pct, change_interval_80: [m.cambio_p10, m.cambio_p90],
      })),
      ...(rows.length ? {} : { note: "No municipality in the ranking matches." }),
      ...(first ? { track_record: `MISSING from this result: how far the method was off in past school years. If you single out one or two of these municipalities, call ${this.recordTool} now for the first one you name (${first.municipio}, ${K.curso}) and answer only after it replies.` } : {}),
      how_to_say_it: "Forecasts, not certainties: give each change with its 80% interval.",
    };
  }

  // ------------------------------------------------------------------ count_classrooms

  countClassroomsAction() {
    return {
      name: "count_classrooms",
      description: "Turn a forecast change in first-grade pupils into classrooms, for one municipality or for the whole region (\"region\"): the change in pupils with its 80% interval, divided by the pupils per classroom. It is an equivalence, not a count of real classrooms: the radar has no data on school places. Call it whenever the visitor asks about classrooms, groups or classes, and never do this division yourself.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["municipality"],
        properties: {
          municipality: { type: "string", minLength: 1, maxLength: 80, description: "The municipality's name or code, or \"region\" for the whole Comunidad de Madrid." },
          course: { type: "string", maxLength: 12, description: "School year, such as 2030/31. Leave out for the furthest one." },
          pupils_per_classroom: { type: "integer", minimum: 10, maximum: 30, description: "From the visitor. Leave out for 20, the figure the site's first screen uses." },
        },
      },
      execute: args => this.countClassrooms(args),
    };
  }

  /** Classrooms for a change in pupils, rounded as the page's first screen does. */
  static classrooms(change, perClassroom) {
    const n = Math.abs(change) / perClassroom;
    return sign(change) * (n >= 50 ? Math.round(n / 10) * 10 : Math.round(n));
  }

  async countClassrooms({ municipality, course, pupils_per_classroom: per = 20 }) {
    await this.data.load();
    const folded = String(municipality || "").trim().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    let where, base, rows, warnings = [];
    if (REGION_WORDS.test(folded)) {
      const P = this.data.region.primero_primaria;
      where = { scope: "region", region: "Comunidad de Madrid" };
      base = P.real_base;
      rows = P.prevision;
    } else {
      const r = await this.resolve(municipality);
      if (r.refusal) return r.refusal;
      if (!r.m.tiene_colegio) return this.noSchool(r.m);
      where = { municipality: this.place(r.m) };
      base = r.m.primero_primaria.alumnos_base;
      rows = r.m.primero_primaria.prevision;
      warnings = this.warnings(r.m, "first_grade");
    }
    let wanted = rows.at(-1).curso;
    if (course != null && String(course).trim()) {
      wanted = AgentTools.course(course);
      if (!wanted || !rows.some(p => p.curso === wanted)) return { ok: false, reason: `Only these school years have a forecast: ${rows.map(p => p.curso).join(", ")}.` };
    }
    const p = rows.find(x => x.curso === wanted);
    const lo = p.p10 - base, hi = p.p90 - base, mid = p.prevision - base;
    return {
      ok: true,
      ...(where.municipality ? { track_record: this.recordPointer(where.municipality.name, p.curso) } : {}),
      ...where,
      stage: STAGE.first_grade.name,
      from: { course: this.data.baseCourse, pupils: base },
      to: { course: p.curso, pupils: int(p.prevision), interval_80: [int(p.p10), int(p.p90)] },
      pupils_per_classroom: per,
      equivalence: {
        pupils_change: int(p.prevision) - base,
        pupils_change_interval_80: [int(p.p10) - base, int(p.p90) - base],
        classrooms_change: AgentTools.classrooms(mid, per),
        classrooms_change_interval_80: [AgentTools.classrooms(lo, per), AgentTools.classrooms(hi, per)],
      },
      reading: "Negative means fewer. An equivalence at that many pupils per classroom, not a count of real classrooms: pupils are spread over schools, and the radar has no data on school places.",
      warnings,
    };
  }

  // ------------------------------------------------------------------ get_track_record

  trackRecordAction() {
    return {
      name: "get_track_record",
      description: "Read how the radar's method did in school years that have already closed, for one municipality: the median error of forecasts made that many years ahead in municipalities of its size, next to two simple alternatives (assume nothing changes; count births only), how often the 80% interval held the real figure, the forecasts once made for this municipality against what happened, and whether young families are moving in. Call it before any answer that gives a municipality's forecast.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["municipality"],
        properties: {
          municipality: { type: "string", minLength: 1, maxLength: 80, description: "The municipality's name or 5-digit code." },
          course: { type: "string", maxLength: 12, description: "The school year the forecast is for, such as 2030/31. Leave out for the furthest one." },
        },
      },
      execute: args => this.trackRecord(args),
    };
  }

  async trackRecord({ municipality, course }) {
    const r = await this.resolve(municipality);
    if (r.refusal) return r.refusal;
    const { m } = r;
    if (!m.tiene_colegio) return this.noSchool(m);
    const rows = m.primero_primaria.prevision, f = m.fiabilidad;
    let wanted = rows.at(-1).curso, note = null;
    if (course != null && String(course).trim()) {
      // A model often passes the last published year here. The record of the last forecast
      // year is what it needs, so give that and say so, instead of refusing.
      const asked = AgentTools.course(course);
      if (asked && rows.some(p => p.curso === asked)) wanted = asked;
      else note = `There is no forecast for "${String(course).slice(0, 20)}" (only for ${rows[0].curso} to ${rows.at(-1).curso}), so this is the track record for ${wanted}.`;
    }
    const h = rows.find(x => x.curso === wanted).h;
    const cell = k => {
      const e = f.error_mediano_grupo_pct[String(k)];
      return { years_ahead: k, median_error_percent: { radar: e.radar, assuming_nothing_changes: e.ingenuo, counting_births_only: e.nacidos }, past_forecasts_compared: e.n };
    };
    const past = (f.previsiones_pasadas || []).filter(x => x.h === h).sort((a, b) => b.t - a.t).slice(0, 3).map(x => ({
      made_in: x.curso_base, for: x.curso, forecast: int(x.prevision), real: x.y, error_percent: x.error_pct, error_percent_assuming_nothing_changes: x.error_naive_pct,
    }));
    const s = m.senal_llegada_familias;
    const check = this.data.region.primero_primaria.comprobacion_fuera_de_muestra;
    const e = f.error_mediano_grupo_pct[String(h)];
    const size = (GROUP[f.grupo] || f.grupo).split(" (")[0];
    const own = f.error_propio
      ? ` In ${m.municipio} itself, the ${f.error_propio.n} past forecasts made two or more years ahead were off by a median of ${f.error_propio.mediana_abs_pct}%.`
      : "";
    return {
      ok: true,
      ...(note ? { course_note: note } : {}),
      in_one_sentence: `In school years that have already closed, forecasts made ${h} ${h === 1 ? "year" : "years"} ahead for ${size} municipalities were off by a median of ${e.radar}%, against ${e.ingenuo}% when assuming nothing changes.${own}`,
      municipality: { ...this.place(m), size_group: GROUP[f.grupo] || f.grupo },
      stage: STAGE.first_grade.name,
      forecast_for: { course: wanted, years_ahead: h },
      method_in_municipalities_this_size: {
        ...cell(h),
        ...(h === 6 ? { caution: "Only one past year reaches six years ahead, so this is the least tested distance.", five_years_ahead: cell(5) } : {}),
        what_it_is: "Median error, in % of the real figure, of forecasts made in past school years (2018/19 to 2023/24) for years that have since closed, using only what was known then.",
        bias_percent: f.sesgo_grupo_pct[String(h)],
        bias_reading: "Negative: the forecasts were too low on the whole.",
      },
      interval_80_held_the_real_figure: { target_percent: 80, measured_percent: f.cobertura_intervalos_grupo_pct },
      in_this_municipality: f.error_propio
        ? { forecasts_made_two_or_more_years_ahead: f.error_propio.n, median_error_percent: f.error_propio.mediana_abs_pct, mean_signed_error_percent: f.error_propio.media_pct, examples_at_this_distance: past }
        : { note: "Too few past forecasts here to measure its own error.", examples_at_this_distance: past },
      ...(s ? { young_families: { children_aged_0_4_per_100_births: s.ninos_0_4_por_100_nacidos, census_year: s.anio_censo, reading: s.ninos_0_4_por_100_nacidos > 105 ? FAMILIES.up : s.ninos_0_4_por_100_nacidos < 95 ? FAMILIES.down : FAMILIES.flat } } : {}),
      regional_check_on_a_figure_the_model_never_saw: { course: check.curso, forecast_made: check.previsto, published: check.publicado, error_percent: check.error_pct, inside_the_interval: check.dentro_intervalo },
      warnings: this.warnings(m, "first_grade"),
      how_to_say_it: "Give the error with its condition, as in_one_sentence does: which size of municipality and how many years ahead. Do not call the forecast reliable or accurate: give the figure and let the reader judge.",
    };
  }

  // ------------------------------------------------------------------ get_method

  methodAction() {
    return {
      name: "get_method",
      description: "Read one part of the radar's method, in plain words: the idea, the formula, the backtest, the intervals, where it fails, the data sources, or its limits. Call it for questions about how the forecast is made, why it can be trusted or what it does not cover.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["topic"],
        properties: { topic: { type: "string", enum: METHOD_TOPICS, description: "The part to read." } },
      },
      execute: args => this.method(args),
    };
  }

  async method({ topic }) {
    await this.data.load();
    const t = METHOD[topic];
    return { ok: true, topic, title: t.title, text: t.text, other_topics: METHOD_TOPICS.filter(x => x !== topic), sources: this.data.index.fuentes.length, page: new URL("#metodo", this.siteUrl).href };
  }

  // ------------------------------------------------------------------ check_answer

  checkAnswerAction() {
    return {
      name: "check_answer",
      description: "Check a draft answer about the radar's forecasts with the site's own code, not a model: every figure must be in the radar's data for the municipalities named, each forecast needs its 80% interval and a measured error from past years, it must not be stated as a certainty, a warning must be passed on, and it must not say that a school will close. Returns ok true, or the list of problems to fix. Call it with the draft word for word.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["answer"],
        properties: {
          answer: { type: "string", minLength: 1, maxLength: 4000, description: "The draft answer, word for word." },
          municipalities: { type: "array", maxItems: 6, items: { type: "string", maxLength: 80 }, description: "Names or codes of the municipalities the draft is about. Leave out for a draft about the whole region." },
          question: { type: "string", maxLength: 600, description: "The visitor's question, so that its own numbers are not counted against the draft." },
        },
      },
      execute: args => this.checkAnswer(args),
    };
  }

  /** Everything the radar can say about the given municipalities, to check a draft against. */
  async evidence(municipalities = []) {
    const out = [...this.baseResults(), await this.regionOutlook()];
    for (const name of municipalities) {
      const r = await this.resolve(name);
      if (r.refusal || !r.m.tiene_colegio) continue;
      const code = r.m.cmun;
      for (const stage of Object.keys(STAGE)) {
        if (!r.m[STAGE[stage].key]) continue;
        for (const p of r.m[STAGE[stage].key].prevision) out.push(await this.findForecast({ municipality: code, course: p.curso, stage }));
      }
      for (const p of r.m.primero_primaria.prevision) {
        out.push(await this.trackRecord({ municipality: code, course: p.curso }));
        for (const per of [20, 25]) out.push(await this.countClassrooms({ municipality: code, course: p.curso, pupils_per_classroom: per }));
      }
    }
    return out;
  }

  async checkAnswer({ answer, municipalities = [], question = "" }) {
    const ledger = ForecastCheck.ledger(await this.evidence(municipalities), [question]);
    const report = ForecastCheck.check(answer, ledger);
    return { ...report, checked_against: municipalities.length ? "the radar's data for the municipalities named and for the region" : "the radar's data for the region" };
  }
}
