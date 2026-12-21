/* Radar de natalidad municipal — the forecast check for answers written by AI agents.
   Deterministic code, no model. It compares an answer with what the radar's tools returned
   and applies the rules a forecast has to keep to be worth reading:

   1. Every figure in the answer is in the tool results (or in the visitor's question).
      Rounding a decimal is fine; a count of pupils must match exactly. A figure the model
      worked out by itself (a difference, a percentage, a sum) fails.
   2. No number without its interval: a forecast comes with both ends of its 80% interval.
   3. No forecast without its track record: an answer about one or two municipalities, or
      about the region, states an error measured on school years that have already closed.
   4. A forecast is not a certainty: no "will definitely", no "exactly", and some word that
      says it is a forecast.
   5. A warning the tools gave (a small municipality, a poor record there) is passed on.
   6. No verdicts on schools: the data has no school places, so nothing here can say that a
      school or a classroom should close.

   Known limits (README): it reads numbers and words, not meaning. A real figure used for the
   wrong thing inside one answer passes, and so does an invented number that happens to equal
   a real one. */

// A number as written: grouped (1.150, 1,150, 1 150 with a no-break space) or plain, with decimals.
const NUMBER = /(?<![\p{L}\p{N}_/])(\d{1,3}(?:[.,  ]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?)(\s?(?:k|K|mil|thousand)(?![\p{L}]))?(?![\p{N}])/gu;
const MULTIPLIER = { k: 1e3, K: 1e3, mil: 1e3, thousand: 1e3 };
// Pairs of keys that make an object a forecast: the central figure and its interval.
const FORECAST_KEYS = [
  ["pupils", "interval_80", "count"],
  ["change_percent", "change_interval_80", "percent"],
  ["pupils_change", "pupils_change_interval_80", "count"],
  ["classrooms_change", "classrooms_change_interval_80", "count"],
];
// What follows a number decides what it can be: "26%" is not a count of pupils, "6 years" is not either.
const AFTER_PERCENT = /^\s*(?:%|percent|per cent|por ciento|points|puntos)/i;
// A count of the method's own past forecasts ("its 15 past forecasts") is not a forecast of pupils,
// even when it happens to equal one, as in a small town.
const AFTER_NOT_COUNT = /^\s*(?:%|percent|per cent|por ciento|points|puntos|years?|school years?|courses?|cursos?|años?|times|veces|cohorts?|cohortes?|(?:past|earlier|previous|prior) forecasts?|forecasts? made|pron[oó]sticos? (?:pasados|anteriores|hechos)|previsiones? (?:pasadas|anteriores|hechas)|predicciones? (?:pasadas|anteriores|hechas))/i;
// Keys whose values are errors measured on closed school years.
const ERROR_KEYS = new Set(["median_error_percent", "error_percent", "mean_signed_error_percent", "bias_percent", "measured_percent"]);

const NEGATION = /\b(?:no|not|ni|nor|never|nunca|sin|without|cannot|can't|can not|doesn't|don't|isn't|aren't|won't|does not|do not|is not|are not|will not|neither|none|nadie|ningun[ao]?|tampoco)\b/i;
const NO_DOUBT = /\b(?:there is |there's )?no doubt\b|\bwithout (?:a |any )?doubt\b|\bsin (?:ninguna |lugar a )?dudas?\b|\bno cabe duda\b|\bdo(?:es)? not lie\b|\bno mienten?\b/gi;
const CERTAIN = /\b(?:definitely|certainly|for sure|for certain|guaranteed?|undoubtedly|no doubt|without (?:a |any )?doubt|sin (?:ninguna )?duda|no cabe duda|inevitabl[ey]|it is certain|is certain to|(?:is|are) (?:very |highly |quite |fully )?(?:reliable|accurate|precise|trustworthy)|(?:es|son) (?:muy |bastante |totalmente )?(?:fiables?|precis[oa]s?|exact[oa]s?)|will exactly|exactly \d|precisely \d|con (?:total |toda )?(?:seguridad|certeza)|sin (?:ninguna |lugar a )?dudas?|seguro que|exactamente \d|justo \d|inevitable(?:mente)?|garantizad[oa]s?|es seguro)\b/i;
const FORECAST_WORDS = /forecast|expected|expects?|estimate|projected|projection|about|around|roughly|approximately|likely|some \d|interval|range|between|previs|prevé|estima|proyec|unos |unas |alrededor|aproximad|se espera|intervalo|entre /i;
const TRACK_WORDS = /track record|backtest|past (?:forecast|school year|course|year)|closed (?:school )?(?:year|course)|in the past|median error|error|missed|was off|off by|accura|how (?:well|it) did|historial|(?:cursos?|años) (?:ya )?(?:cerrados?|pasados?)|pron[oó]sticos? (?:pasados|anteriores)|previsiones? (?:pasadas|anteriores)|en el pasado|fall(?:[oó]|aron|an\b|aba|ado)|acert|se equivoc|se desvi[oó]|sesgo|cobertura|coverage|bias/i;
const WARNING_WORDS = /small|few pupils|wide|uncertain|unreliable|less reliable|not reliable|caution|careful|with care|poor record|rough guide|warning|no primary school|does not have a (?:primary )?school|peque[ñn]|pocos alumnos|ancho|inciert|poco fiable|menos fiable|cautela|cuidado|orientativ|aviso|no tiene colegio|sin colegio/i;
// A verdict is a sentence that says a school or a classroom should or will close: a modal or a
// recommendation, then the closing. "School closures are for the authorities to decide" is not one.
const VERDICT = new RegExp([
  String.raw`\b(?:should|must|ought to|needs? to|ha(?:s|ve) to|will|would|is going to|are going to|recommend\w*|advis\w*|suggest\w*)\b[^.;:!?]{0,60}?\b(?:close[sd]?(?! to\b| enough\b)|closing|closure|shut(?:s|ting)?(?: down)?|merge[sd]?|lay ?offs?)\b`,
  String.raw`\b(?:surplus|excess|too many) (?:of )?(?:school )?(?:places|seats|teachers|schools|classrooms)\b`,
  String.raw`(?<![\p{L}])(?:deb(?:e|en|er[áa]n?|er[íi]an?)|habr[áí]a? que|hay que|tendr[áí]an? que|conviene|recomiend\p{L}*|se recomienda|van? a)(?![\p{L}])[^.;:!?]{0,60}?(?<![\p{L}])(?:cerrar(?:se)?|cierre|clausurar|suprimir|fusionar|despedir)(?![\p{L}])`,
  String.raw`(?<![\p{L}])(?:se )?cerrar[áa]n?(?![\p{L}])`,
  String.raw`(?<![\p{L}])sobran? (?:plazas|colegios|aulas|profesores|maestros)(?![\p{L}])`,
].join("|"), "iu");
// "A school year that has closed" is the backtest's own vocabulary, not a verdict on a school.
const CLOSED_YEAR = /(?:school years?|courses?|years?|cursos?|años?)(?: that have| which have| already| ya)*(?: already| ya)? (?:closed|cerrados?)|closed (?:school )?(?:years?|courses?)|cursos? (?:ya )?cerrados?/gi;

export class ForecastCheck {
  /**
   * Build a ledger from tool results: every number the answer may use, each forecast with
   * its interval, the measured errors and whether a warning came with them. Visitor texts
   * add only their own numbers.
   */
  static ledger(results = [], visitorTexts = []) {
    const ledger = { values: [], exact: new Set(), forecasts: [], errors: [], headline: [], warned: new Set(), places: new Set(), regional: false };
    const seen = new Set();
    const add = v => {
      if (typeof v !== "number" || !Number.isFinite(v)) return;
      const key = String(v);
      if (seen.has(key)) return;
      seen.add(key);
      ledger.values.push(Math.abs(v));
    };
    const addText = s => {
      if (/:\/\//.test(s)) return; // links carry codes, not facts
      for (const m of s.matchAll(/\d+(?:[.,]\d+)?/g)) {
        ledger.exact.add(m[0].replace(/^0+(?=\d)/, ""));
        add(Number(m[0].replace(",", ".")));
      }
    };
    const walk = (node, place, key) => {
      if (node == null) return;
      if (typeof node === "number") {
        if (ERROR_KEYS.has(key)) ledger.errors.push(Math.abs(node));
        return add(node);
      }
      if (typeof node === "string") return addText(node);
      if (Array.isArray(node)) return node.forEach(n => walk(n, place, key));
      if (typeof node !== "object") return;
      const code = typeof node.code === "string" && /^\d{5}$/.test(node.code) ? node.code
        : node.municipality && typeof node.municipality.code === "string" ? node.municipality.code : null;
      const here = code || (node.scope === "region" ? "region" : place);
      if (here === "region") ledger.regional = true;
      else if (here) ledger.places.add(here);
      const pairs = FORECAST_KEYS.filter(([c, i]) => typeof node[c] === "number" && Array.isArray(node[i]) && node[i].length === 2)
        .map(([c, i, kind]) => ({ central: node[c], lo: node[i][0], hi: node[i][1], kind }));
      if (pairs.length) ledger.forecasts.push({ place: here || null, pairs });
      if (Array.isArray(node.warnings) && node.warnings.length && here) ledger.warned.add(here);
      // The error that applies to a forecast: the one measured at its distance, in municipalities
      // of its size. A town's own past error is an extra, not a replacement.
      const group = node.method_in_municipalities_this_size;
      const groupError = group && group.median_error_percent && group.median_error_percent.radar;
      if (typeof groupError === "number") {
        ledger.headline.push({
          place: here || null, value: Math.abs(groupError),
          years_ahead: node.forecast_for && node.forecast_for.years_ahead,
          size: node.municipality && node.municipality.size_group,
        });
      }
      for (const [k, v] of Object.entries(node)) {
        // A field's name is the tools' own vocabulary: "children aged 0 to 4", "80% interval".
        for (const m of k.matchAll(/\d+/g)) add(Number(m[0]));
        walk(v, here, ERROR_KEYS.has(key) && typeof v === "number" ? key : k);
      }
    };
    results.forEach(r => walk(r, null, null));
    for (const text of visitorTexts) {
      for (const tok of ForecastCheck.numbers(String(text || ""))) tok.readings.forEach(r => add(r.value));
    }
    return ledger;
  }

  /** Remove links, code and list numbering: they are not figures the answer states. */
  static prose(text) {
    return String(text || "")
      .replace(/\]\([^)]*\)/g, "]")
      .replace(/<?https?:\/\/[^\s)>\]]+>?/g, " ")
      .replace(/`[^`]*`/g, " ")
      .replace(/^\s*(?:\d+[.)]|[-*•])\s+/gm, "")
      .replace(/[*_#]+/g, "");
  }

  /** The numbers in a text, each with its possible readings (Spanish or English separators). */
  static numbers(text) {
    const out = [];
    for (const m of String(text).matchAll(NUMBER)) {
      const raw = m[1], suffix = (m[2] || "").trim();
      const after = text.slice(m.index + m[0].length, m.index + m[0].length + 3);
      if (/^(?:st|nd|rd|th|º|ª|\.º|\.ª)/i.test(after)) continue; // ordinals: 1st, 1.º
      const mult = MULTIPLIER[suffix] || 1;
      const readings = [];
      const push = (s, decimals) => {
        const v = Number(s);
        if (Number.isFinite(v)) readings.push({ value: v * mult, decimals, mult });
      };
      const plain = raw.replace(/[  ]/g, "");
      const dots = (plain.match(/\./g) || []).length, commas = (plain.match(/,/g) || []).length;
      if (dots && commas) {
        const dec = plain.lastIndexOf(".") > plain.lastIndexOf(",") ? "." : ",";
        const grp = dec === "." ? "," : ".";
        const s = plain.split(grp).join("").replace(dec, ".");
        push(s, s.split(".")[1]?.length || 0);
      } else if (dots || commas) {
        const sep = dots ? "." : ",";
        const parts = plain.split(sep);
        // "26,300" and "1.150" are thousands, never 26.3 or 1.15: three digits after the only
        // separator read as a decimal only after a zero ("0.125").
        if (parts.length === 2 && !(parts[1].length === 3 && parts[0] !== "0")) push(parts.join("."), parts[1].length);
        if (parts.slice(1).every(p => p.length === 3)) push(parts.join(""), 0);
      } else {
        push(plain, 0);
      }
      if (readings.length) out.push({ text: m[0].trim(), index: m.index, readings, exactText: plain.replace(/^0+(?=\d)/, "") });
    }
    return out;
  }

  /** Does a reading match a ledger value: exactly, or as a rounding of a decimal value? */
  static matches(reading, v) {
    const eps = 1e-9 * Math.max(1, Math.abs(v));
    if (Math.abs(reading.value - v) <= eps) return true;
    if (Number.isInteger(v) && reading.mult === 1) return false; // counts must be exact
    const half = 0.5 * Math.pow(10, -reading.decimals) * reading.mult;
    return Math.abs(reading.value - v) <= half + eps;
  }

  static traced(tok, ledger) {
    if (ledger.exact.has(tok.exactText)) return true;
    return tok.readings.some(r => ledger.values.some(v => ForecastCheck.matches(r, v)));
  }

  static sentences(text) {
    return String(text).split(/(?<=[.!?;])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  }

  /**
   * Check an answer against a ledger. Returns plain data: the verdict, what was traced, and
   * one sentence for each problem, written so that a model can fix it.
   */
  static check(answer, ledger) {
    const text = ForecastCheck.prose(answer);
    const toks = ForecastCheck.numbers(text);
    const untraced = [...new Set(toks.filter(t => !ForecastCheck.traced(t, ledger)).map(t => t.text))];
    const problems = [];
    if (untraced.length) {
      problems.push(`Figures not found in any tool result: ${untraced.join(", ")}. Use only figures from tool results, as given or rounded; do not work out new ones.`);
    }

    // Rule 2. A forecast is stated when its central figure appears; it is complete when both
    // ends of one of its intervals appear as other numbers.
    const is = (t, v) => t.readings.some(r => ForecastCheck.matches(r, Math.abs(v)));
    const sentenceOf = t => {
      const from = Math.max(text.lastIndexOf(".", t.index - 1), text.lastIndexOf("\n", t.index - 1)) + 1;
      const to = text.slice(t.index + t.text.length).search(/[.!?;\n](?:\s|$)/);
      return text.slice(from, to < 0 ? text.length : t.index + t.text.length + to);
    };
    // A number can be a forecast's central figure only where it reads as one: a count is not
    // followed by "%" or "years", a change is; and an error quoted as the method's past error
    // ("off by a median of 6.5%") is not a forecast even when a change happens to equal it.
    const reads = (t, kind) => {
      const after = text.slice(t.index + t.text.length, t.index + t.text.length + 14);
      if (kind === "percent" ? !AFTER_PERCENT.test(after) : AFTER_NOT_COUNT.test(after)) return false;
      return !(ledger.errors.some(e => is(t, e)) && TRACK_WORDS.test(sentenceOf(t)));
    };
    const stated = [], completeByText = new Map();
    for (const f of ledger.forecasts) {
      const central = f.pairs.filter(p => p.central !== 0).map(p => toks.find(t => is(t, p.central) && reads(t, p.kind))).find(Boolean);
      if (!central) continue;
      const complete = f.pairs.some(p => {
        const lo = toks.find(t => t !== central && is(t, p.lo));
        const hi = lo && toks.find(t => t !== central && t !== lo && is(t, p.hi));
        return Boolean(lo && hi);
      });
      stated.push(f);
      // Several forecasts can share a central figure (the same pupils in two courses): one
      // complete statement of that figure covers it.
      completeByText.set(central.text, completeByText.get(central.text) || complete);
    }
    const missing = [...completeByText].filter(([, done]) => !done).map(([t]) => t);
    const forecastStated = stated.length > 0;
    if (missing.length) {
      problems.push(`A forecast is given without its 80% interval (${missing.join(", ")}). Give both ends of the interval next to each forecast.`);
    }

    // Rule 3. Which places are the stated forecasts about?
    const places = new Set(stated.map(f => f.place).filter(Boolean));
    const needsRecord = forecastStated && places.size <= 2;
    const errorQuoted = ledger.errors.some(e => toks.some(t => is(t, e)));
    const recordStated = errorQuoted && TRACK_WORDS.test(text);
    // The record that counts is the error at this distance for municipalities of this size.
    // An answer that gives only the town's own (often smaller) figure has not stated it.
    // (A record read at several distances is stated when one of its figures is given.)
    const due = ledger.headline.filter(h => !h.place || places.has(h.place));
    const quoted = h => toks.some(t => is(t, h.value));
    const unquoted = [...new Set(due.map(h => h.place))].filter(pl => !due.some(h => h.place === pl && quoted(h)));
    const dueStated = unquoted.length === 0;
    const dueMissing = recordStated && !dueStated ? due.find(h => h.place === unquoted[0]) : null;
    if (needsRecord && recordStated && dueMissing) {
      const where = [dueMissing.size ? `${dueMissing.size} municipalities` : "municipalities of this size",
        dueMissing.years_ahead ? `${dueMissing.years_ahead} years ahead` : "at this distance"].join(", ");
      problems.push(`The answer quotes an error figure but leaves out the one that applies to this forecast: ${dueMissing.value}%, the median error for ${where}. State that figure with its condition; the municipality's own past error may follow it, never replace it.`);
    }
    if (needsRecord && !recordStated) {
      problems.push(ledger.errors.length
        ? "The forecast comes without its track record. Say how far the method was off in school years that have already closed, with the error figure from the tools."
        : "The forecast comes without its track record, and no track record was read for this answer. Read it and state the measured error.");
    }

    // Rule 4.
    const sentences = ForecastCheck.sentences(text);
    // "No doubt" and "without a doubt" deny nothing: they are the certainty itself.
    const certain = sentences.filter(s => CERTAIN.test(s) && !NEGATION.test(s.replace(NO_DOUBT, " ")));
    const hedged = !forecastStated || FORECAST_WORDS.test(text);
    if (certain.length) problems.push(`Stated as a certainty: "${certain[0].slice(0, 120)}". Delete that sentence, or reword it without calling the forecast or the method certain, reliable or accurate: give the error figure and let the reader judge.`);
    if (!hedged) problems.push("The answer does not say that the figure is a forecast. Call it a forecast or an estimate.");

    // Rule 5.
    const warnedPlaces = [...places].filter(p => ledger.warned.has(p));
    const warningDue = warnedPlaces.length > 0;
    const warningPassed = warningDue ? WARNING_WORDS.test(text) : null;
    if (warningDue && !warningPassed) problems.push("The tools gave a warning about this municipality (a small one, or a poor record there) and the answer does not pass it on. Add it.");

    // Rule 6.
    const verdicts = sentences.filter(s => {
      const rest = s.replace(CLOSED_YEAR, " ").replace(NO_DOUBT, " ");
      return VERDICT.test(rest) && !NEGATION.test(rest);
    });
    if (verdicts.length) problems.push(`A verdict on schools: "${verdicts[0].slice(0, 120)}". The radar has no data on school places, so it cannot say that a school or a classroom will close.`);

    return {
      ok: problems.length === 0,
      verdict: problems.length ? "fail" : "pass",
      figures: { found: toks.length, traced: toks.length - toks.filter(t => !ForecastCheck.traced(t, ledger)).length, untraced },
      interval_stated: forecastStated ? missing.length === 0 : null,
      track_record_stated: needsRecord ? recordStated && dueStated : null,
      certainty_claimed: certain.map(s => s.slice(0, 160)),
      says_it_is_a_forecast: forecastStated ? hedged : null,
      warning_passed_on: warningPassed,
      verdict_on_schools: verdicts.map(s => s.slice(0, 160)),
      problems,
    };
  }
}
