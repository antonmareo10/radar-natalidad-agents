// Registers the radar's operations with the agent runtime (agent-manifest.json → actions.module).
// Only the names in actions.agentTools become model tools, called website_<name>, and each
// agent gets only the ones its "tools" list names (radar_guide.hocon).
// The reads come from agent-tools.js, which the bridge for other agent sites and the MCP
// server share. Every result is also kept in SESSION, so site.js can check each answer against
// what the tools really returned in this page (the forecast check under each answer).
import { AgentTools } from "./agent-tools.js";
import { radarData } from "./radar-data.js";

/** What the tools returned in this page, for the forecast check. Never sent anywhere. */
export const SESSION = { results: [] };

const VIEWS = ["classroom", "card", "track_record"];

class SiteActions {
  static tools = new AgentTools(radarData(), new URL("./", import.meta.url).href);

  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static async registerActions(actions) {
    // The schemas and the name search need the index loaded.
    await radarData().load();
    for (const definition of SiteActions.tools.reads()) {
      actions.register(SiteActions.recorded(definition));
    }
    actions.register(SiteActions.showOnPageAction());
  }

  /** Keep each result of a read in SESSION, unchanged. */
  static recorded(definition) {
    const run = definition.execute;
    return {
      ...definition,
      async execute(args, context) {
        const result = await run(args, context);
        if (definition.name !== "check_answer") SESSION.results.push(result);
        return result;
      },
    };
  }

  /**
   * The only action that changes something: what the page behind the chat shows. The visitor
   * undoes it by choosing another municipality, so it is a write and runs without a dialog.
   */
  static showOnPageAction() {
    return {
      name: "show_on_page",
      description: "Show a municipality on the page behind the chat. View \"classroom\" redraws the first screen's classroom of 20 chairs with that municipality's forecast; \"card\" opens its card next to the map, with its chart; \"track_record\" opens the table of the forecasts once made for it against what happened. Call it only when the visitor asks to see or open something. Returns what the page now shows and its link.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["municipality"],
        properties: {
          municipality: { type: "string", minLength: 1, maxLength: 80, description: "The municipality's name or 5-digit code." },
          view: { type: "string", enum: VIEWS, description: "Leave out for the card." },
        },
      },
      execute: args => SiteActions.showOnPage(args),
    };
  }

  static async showOnPage({ municipality, view = "card" }) {
    const r = await SiteActions.tools.resolve(municipality);
    if (r.refusal) return r.refusal;
    const page = globalThis.RadarPage;
    if (!page) return { ok: false, reason: "The page is not ready to show a municipality." };
    const shown = page.show(r.m.cmun, view);
    if (!shown.ok) return shown;
    return { ok: true, showing: { municipality: r.m.municipio, view: shown.view }, link: SiteActions.tools.pageUrl(r.m.cmun) };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
