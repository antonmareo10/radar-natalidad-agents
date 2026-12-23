// The action Mi cole en 2030 shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant runs
// this site's network, the bridge loads this file in a hidden frame on this site's origin,
// which has no page. Only the names in the manifest's "actions.agentTools" reach the partner's
// agents, and each agent gets only the ones it lists.
//
// It shares one read, get_town_forecast: the town's first-grade figures that plan_my_school
// checks against, read from the same open data of the Radar de natalidad (its /api/v1/ JSON
// files). It returns only what that open data and the radar's public page already give to
// anyone, so it is shared with every site through EVERY_SITE, as the agentify-website
// skill's bridge template does. The page's own actions are not shared: get_my_school reads
// the visitor's form and plan_my_school writes the sheet, and the partner's visitor is not
// on this page. Nothing here knows a school: the school's pupils never leave the page.
import { RADAR } from "../config.js";
import { SchoolPlan } from "../school.js";

export class BridgeActions {
  /**
   * Every site on the web, for a read that returns only what the public page shows. Writes
   * never use it.
   */
  static EVERY_SITE = ["*"];

  /** Replaced in tests. */
  static fetchImpl = (...args) => globalThis.fetch(...args);
  static radar = RADAR;

  /** This site's page, where a school head applies the town's forecast to their own school. */
  static PAGE = new URL("../", import.meta.url).href;

  /**
   * Register the shared read.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static async registerActions(actions) {
    actions.register(BridgeActions.townForecastAction());
  }

  static async json(path) {
    const res = await BridgeActions.fetchImpl(new URL(path, `${BridgeActions.radar}/api/v1/`).href);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  /**
   * Describe the shared read of a town's first-grade forecast.
   *
   * :return: The action definition.
   */
  static townForecastAction() {
    return {
      name: "get_town_forecast",
      description: "Read the Radar de natalidad's published forecast of first-grade pupils (children aged 6) for one town of the Madrid region and one school year: the last published figure, the forecast, its 80% interval and how far the method was off in past school years for towns of that size. These are the town's figures that this site's sheet applies to one school. It knows no school and changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["town", "school_year"],
        properties: {
          town: { type: "string", minLength: 1, maxLength: 80, description: "The town's name, such as Fuenlabrada." },
          school_year: { type: "string", maxLength: 12, description: "The school year of the forecast, such as 2030/31." },
        },
      },
      execute: args => BridgeActions.townForecast(args),
    };
  }

  /**
   * Read the radar's open data for a town and a school year.
   *
   * :param args: The town's name and the school year.
   * :return: A promise of the town's figures, or of ok false with the reason.
   */
  static async townForecast(args) {
    const course = SchoolPlan.course(args.school_year);
    if (!course) return { ok: false, reason: `"${String(args.school_year).slice(0, 20)}" is not a school year. Write it like 2030/31.` };
    let row;
    try {
      const index = await BridgeActions.json("index.json");
      const town = SchoolPlan.town(index, args.town);
      if (!town) return { ok: false, reason: `The radar's open data has no single town called "${String(args.town).slice(0, 60)}". Ask for the town's exact name.` };
      if (!town.tiene_colegio) return { ok: false, reason: `${town.municipio} has no primary school in the radar's data, so it has no first-grade forecast.` };
      const file = await BridgeActions.json(`municipios/${town.cmun}.json`);
      row = SchoolPlan.radarRow(file, course);
      if (!row) {
        const years = (file.primero_primaria ? file.primero_primaria.prevision : []).map(p => p.curso);
        return { ok: false, reason: `The radar has no first-grade forecast for ${town.municipio} in ${course}.${years.length ? ` It has one for ${years.join(", ")}.` : ""}` };
      }
    } catch (error) {
      return { ok: false, reason: "The radar's open data could not be read, so there are no figures to give." };
    }
    return {
      ok: true,
      town: { name: row.town, school_year: row.course, last_published: row.last_published, forecast_pupils: row.forecast, interval_80: row.interval_80 },
      forecast_school_years: row.courses,
      ...(row.past_error ? { past_error: SchoolPlan.pastErrorSentence(row) } : {}),
      source: `${BridgeActions.radar}/api/v1/municipios/${row.code}.json`,
      radar_page: `${BridgeActions.radar}/#municipio=${row.code}`,
      sheet_page: BridgeActions.PAGE,
      how_to_say_it: "A forecast, not a certainty. Give the town's forecast with both ends of its 80% interval, quote past_error word for word, and say that these are the town's figures, not one school's: a school head applies them to their own school on the sheet at sheet_page.",
    };
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
