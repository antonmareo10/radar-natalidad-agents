// Registers the page's two operations with the agent runtime (agent-manifest.json →
// actions.module). They become the model tools website_get_my_school and
// website_plan_my_school.
// plan_my_school does not trust the figures it is given: before it writes anything it reads
// the radar's open data (its /api/v1/ JSON files) and compares. What another site's agents
// said is used only when it matches what that site publishes.
import { RADAR } from "./config.js";
import { SchoolPlan } from "./school.js";

export class SiteActions {
  /** Replaced in tests. */
  static fetchImpl = (...args) => globalThis.fetch(...args);
  static radar = RADAR;

  static async registerActions(actions) {
    actions.register(SiteActions.getMySchoolAction());
    actions.register(SiteActions.planMySchoolAction());
  }

  static async json(path) {
    const res = await SiteActions.fetchImpl(new URL(path, `${SiteActions.radar}/api/v1/`).href);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  static getMySchoolAction() {
    return {
      name: "get_my_school",
      description: "Read what the visitor chose on the page: the town, the school year to plan for and the most pupils per group, and whether the school's own first-grade pupils are written. The school's own pupils stay on the page: the sheet uses them itself, so do not ask for them and never send them to a partner.",
      effect: "read",
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
      execute: () => SiteActions.getMySchool(),
    };
  }

  static getMySchool() {
    const f = globalThis.SchoolPage.form();
    return {
      ok: true,
      town: f.town || null,
      school_year: f.course,
      pupils_per_group: f.perGroup,
      own_pupils_written: f.own !== null,
      ...(f.town ? {} : { missing: "The town. Ask the visitor to write it on the page." }),
      ...(f.own === null ? { also_missing: "The school's first-grade pupils. Ask the visitor to write them on the page before you plan." } : {}),
    };
  }

  static planMySchoolAction() {
    return {
      name: "plan_my_school",
      description: "Write the sheet on the page: apply the town's forecast of first-grade pupils to the school's present share of the town. Pass the town's figures exactly as the Radar de natalidad gave them. The page first checks them against the radar's open data and refuses figures that differ, giving the right ones. Returns the school's expected pupils and groups with their ranges. The visitor can change the form and plan again.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["town", "school_year", "town_last_published_pupils", "town_forecast_pupils", "interval_low", "interval_high"],
        properties: {
          town: { type: "string", minLength: 1, maxLength: 80, description: "The town's name, as on the page." },
          school_year: { type: "string", maxLength: 12, description: "The school year of the forecast, such as 2030/31." },
          town_last_published_pupils: { type: "integer", minimum: 0, maximum: 100000, description: "The town's first-grade pupils in the last published school year, from the radar." },
          town_forecast_pupils: { type: "integer", minimum: 0, maximum: 100000, description: "The radar's forecast of the town's first-grade pupils for the school year." },
          interval_low: { type: "integer", minimum: 0, maximum: 100000, description: "The low end of the forecast's 80% interval." },
          interval_high: { type: "integer", minimum: 0, maximum: 100000, description: "The high end of the forecast's 80% interval." },
        },
      },
      execute: args => SiteActions.planMySchool(args),
    };
  }

  static async planMySchool(args) {
    const page = globalThis.SchoolPage;
    const f = page.form();
    if (f.own === null) return { ok: false, reason: "The school's first-grade pupils are not written on the page. Ask the visitor to write them, then plan again." };
    const course = SchoolPlan.course(args.school_year);
    if (!course) return { ok: false, reason: `"${String(args.school_year).slice(0, 20)}" is not a school year. Write it like 2030/31.` };

    // Trust, but verify: read the radar's own open data for this town and year.
    let row;
    try {
      const index = await SiteActions.json("index.json");
      const town = SchoolPlan.town(index, args.town);
      if (!town) return { ok: false, reason: `The radar's open data has no single town called "${String(args.town).slice(0, 60)}". Ask the visitor for the town's exact name.` };
      if (!town.tiene_colegio) return { ok: false, reason: `${town.municipio} has no primary school in the radar's data, so there is no forecast to apply.` };
      row = SchoolPlan.radarRow(await SiteActions.json(`municipios/${town.cmun}.json`), course);
      if (!row) return { ok: false, reason: `The radar has no first-grade forecast for ${town.municipio} in ${course}.` };
      // The sheet is for the town and the year on the page, whatever the model asked about.
      const onPage = f.town ? SchoolPlan.town(index, f.town) : null;
      if (onPage && onPage.cmun !== town.cmun) return { ok: false, reason: `The page says the school is in ${onPage.municipio}, not in ${town.municipio}. Ask the radar about ${onPage.municipio} and plan again.` };
      if (f.course && SchoolPlan.course(f.course) && SchoolPlan.course(f.course) !== course) return { ok: false, reason: `The page asks for ${SchoolPlan.course(f.course)}, not ${course}. Ask the radar about that school year and plan again.` };
    } catch (error) {
      return { ok: false, reason: "The radar's open data could not be read, so the figures could not be checked. Nothing was written on the sheet." };
    }
    const wrong = SchoolPlan.differences(args, row);
    if (wrong.length) {
      return {
        ok: false,
        reason: `These are not the radar's figures for ${row.town}, ${row.course} (${wrong.join(", ")} differ). Its open data says: town_last_published_pupils ${row.last_published.pupils} (${row.last_published.course}), town_forecast_pupils ${row.forecast}, interval_low ${row.interval_80[0]}, interval_high ${row.interval_80[1]}. Call again with exactly these.`,
      };
    }
    if (f.own > row.last_published.pupils) {
      return { ok: false, reason: `The page gives the school more first-grade pupils than the whole town had (${row.last_published.pupils} in ${row.last_published.course}). Ask the visitor to check the number or the town.` };
    }
    const sheet = SchoolPlan.compute(f.own, f.perGroup, row);
    const source = `${SiteActions.radar}/api/v1/municipios/${row.code}.json`;
    page.draw({ row, sheet, source });
    return {
      ok: true,
      town: { name: row.town, school_year: row.course, last_published: row.last_published, forecast_pupils: row.forecast, interval_80: row.interval_80 },
      checked: `The town's figures match the radar's open data (${source}).`,
      ...(row.past_error ? { past_error: `In school years that have already closed, the radar's forecasts made ${row.past_error.years_ahead} ${row.past_error.years_ahead === 1 ? "year" : "years"} ahead for municipalities of this size were off by a median of ${row.past_error.radar}%, against ${row.past_error.assuming_nothing_changes}% when assuming nothing changes.` } : {}),
      // The school's own pupils, its share and its expected pupils are on the page and stay there:
      // this result goes to the visitor's model provider, so it carries only the town's open figures.
      sheet: "Written on the page: the school's expected first-grade pupils with their range, and the groups. You do not have those figures and must not state or estimate them: tell the visitor to read them on the sheet.",
      assumption: "The sheet assumes the school keeps its present share of the town's first-grade pupils. One school varies more than its town, so the real range is wider than the one shown.",
      radar_page: `${SiteActions.radar}/#municipio=${row.code}`,
      how_to_say_it: "A forecast, not a certainty. Say that the sheet is filled, give the town's forecast with its interval, quote past_error word for word, say the assumption, and never say that a group should open or close.",
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
