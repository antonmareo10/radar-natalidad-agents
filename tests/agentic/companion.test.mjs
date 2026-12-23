// The second site (companion/mi-cole-2030): its sheet's arithmetic, its plan action, which
// checks the figures an agent passes against the radar's open data before writing anything,
// its network, and the one read its bridge shares with other agent sites.
// Run: node --test "tests/agentic/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { diskFetch, installFakeBrowser } from "./support/fake_browser.mjs";

installFakeBrowser();
const { ActionRegistry } = await import("../../web/runtime/actions.js");
const { AgentNetwork, validateNetwork } = await import("../../web/runtime/kernel.js");
const { websiteToolRefusal } = await import("../../web/runtime/runner.js");
const { SchoolPlan } = await import("../../companion/mi-cole-2030/school.js");
const { SiteActions, registerActions } = await import("../../companion/mi-cole-2030/site-actions.js");
const { BridgeActions, registerActions: registerBridge } = await import("../../companion/mi-cole-2030/bridge/bridge-actions.js");
const { RADAR } = await import("../../companion/mi-cole-2030/config.js");

const COMPANION = new URL("../../companion/mi-cole-2030/", import.meta.url);
const WEB = new URL("../../web/", import.meta.url);
const BASE = "https://mi-cole-2030.vercel.app";
const json = async (p, root = COMPANION) => JSON.parse(await readFile(new URL(p, root), "utf8"));

// The radar's open API, read from this repository instead of the network; every URL asked is kept.
const asked = [];
SiteActions.fetchImpl = input => {
  asked.push(String(input));
  return diskFetch()(String(input).replace(`${RADAR}/`, WEB.href));
};
BridgeActions.fetchImpl = SiteActions.fetchImpl;

/** A page with a form and a sheet that records what was drawn. */
function fakePage(form) {
  const drawn = [];
  globalThis.SchoolPage = { form: () => ({ town: "Fuenlabrada", own: 52, perGroup: 25, course: "2030/31", ...form }), draw: s => drawn.push(s) };
  return drawn;
}

async function registry() {
  const r = new ActionRegistry();
  await registerActions({ register: r.register.bind(r, { base: BASE, network: "school_planner" }) });
  return r;
}

async function run(actions, name, args) {
  const ref = actions.catalog({ base: BASE, network: "school_planner" }).find(e => e.name === name).ref;
  const plan = actions.prepare({ kind: "action", action: ref, arguments: args });
  return (await actions.execute(plan, async () => true, "test"))[0];
}

const FUENLABRADA = { town: "Fuenlabrada", school_year: "2030/31", town_last_published_pupils: 1560, town_forecast_pupils: 1150, interval_low: 1075, interval_high: 1277 };

test("the sheet's arithmetic: the school keeps its share of the town, and groups are counted at the most pupils per group", async () => {
  const row = SchoolPlan.radarRow(await json("open-data/v1/municipios/28058.json", WEB), "2030/31");
  assert.deepEqual([row.last_published.pupils, row.forecast, ...row.interval_80], [1560, 1150, 1075, 1277]);
  const s = SchoolPlan.compute(52, 25, row);
  assert.equal(s.share_percent, 3.3);
  assert.equal(s.expected_pupils, Math.round(52 / 1560 * 1150));
  assert.deepEqual(s.expected_pupils_range, [Math.round(52 / 1560 * 1075), Math.round(52 / 1560 * 1277)]);
  assert.equal(s.groups_now, 3);
  assert.equal(s.expected_groups, 2);
  assert.deepEqual(s.expected_groups_range, [2, 2]);
  // A whole town as one school gives the town's own figures back.
  const all = SchoolPlan.compute(1560, 25, row);
  assert.deepEqual([all.expected_pupils, ...all.expected_pupils_range], [1150, 1075, 1277]);
  assert.equal(SchoolPlan.course("2030"), "2030/31");
  assert.equal(SchoolPlan.course("2030-2031"), "2030/31");
  assert.equal(SchoolPlan.course("2030/32"), null);
  const index = await json("open-data/v1/index.json", WEB);
  assert.equal(SchoolPlan.town(index, "alcala de henares").cmun, "28005");
  assert.equal(SchoolPlan.town(index, "el alamo").municipio, "El Álamo");
  assert.equal(SchoolPlan.town(index, "Barcelona"), null);
});

test("plan_my_school writes the sheet only when the town's figures match the radar's open data", async () => {
  const actions = await registry();
  const drawn = fakePage();
  asked.length = 0;
  const ok = await run(actions, "plan_my_school", FUENLABRADA);
  assert.equal(ok.status, "succeeded");
  assert.equal(ok.result.ok, true, ok.result.reason);
  assert.equal(drawn.length, 1);
  // The sheet on the page has the school's figures...
  assert.equal(drawn[0].sheet.expected_pupils, 38);
  assert.deepEqual(drawn[0].sheet.expected_pupils_range, [36, 43]);
  // ...and the result, which goes to the visitor's model provider, has none of them:
  // not the 52 pupils, not the 3.3% share, not the 38 expected, not the 36 to 43.
  assert.equal(ok.result.school, undefined);
  const numbers = JSON.stringify({ ...ok.result, checked: "", radar_page: "" }).match(/\d+(?:\.\d+)?/g).map(Number);
  for (const own of [52, 3.3, 38, 36, 43]) assert.ok(!numbers.includes(own), `the result carries ${own}`);
  assert.match(ok.result.checked, /match the radar's open data \(https:\/\/radar-natalidad-agents\.vercel\.app\/api\/v1\/municipios\/28058\.json\)/);
  assert.match(ok.result.assumption, /keeps its present share/);
  // The measured error comes from the radar's open data too, as a sentence to quote.
  assert.match(ok.result.past_error, /6 years ahead for municipalities of this size were off by a median of 6\.5%, against 21\.6%/);
  // It read only the radar's open files, and sent nothing: no school number is in any URL.
  assert.deepEqual(asked, [`${RADAR}/api/v1/index.json`, `${RADAR}/api/v1/municipios/28058.json`]);
});

test("figures that are not the radar's are refused, the right ones are given, and the sheet stays as it was", async () => {
  const actions = await registry();
  const drawn = fakePage();
  // A model that misread the partner's answer, or a partner that answered something else.
  const wrong = await run(actions, "plan_my_school", { ...FUENLABRADA, town_forecast_pupils: 1250, interval_high: 1300 });
  assert.equal(wrong.result.ok, false);
  assert.match(wrong.result.reason, /not the radar's figures for Fuenlabrada, 2030\/31 \(town_forecast_pupils, interval_high differ\)/);
  assert.match(wrong.result.reason, /town_forecast_pupils 1150, interval_low 1075, interval_high 1277/);
  assert.deepEqual(drawn, []);
  // With the figures the refusal gave, the same call goes through.
  assert.equal((await run(actions, "plan_my_school", FUENLABRADA)).result.ok, true);
  assert.equal(drawn.length, 1);
});

test("it refuses what it cannot plan: no pupils on the page, more pupils than the town, an unknown town, a year without forecast, a radar that does not answer", async () => {
  const actions = await registry();
  let drawn = fakePage({ own: null });
  assert.match((await run(actions, "plan_my_school", FUENLABRADA)).result.reason, /not written on the page/);
  drawn = fakePage({ own: 1800 });
  const tooMany = (await run(actions, "plan_my_school", FUENLABRADA)).result.reason;
  assert.match(tooMany, /more first-grade pupils than the whole town/);
  assert.ok(!tooMany.includes("1800"));
  // The sheet is for the town and the year on the page, not for another the model asked about.
  drawn = fakePage({ town: "Getafe" });
  assert.match((await run(actions, "plan_my_school", FUENLABRADA)).result.reason, /the school is in Getafe, not in Fuenlabrada/);
  assert.equal(drawn.length, 0);
  drawn = fakePage();
  assert.match((await run(actions, "plan_my_school", { ...FUENLABRADA, town: "Barcelona" })).result.reason, /no single town called "Barcelona"/);
  assert.match((await run(actions, "plan_my_school", { ...FUENLABRADA, town: "La Acebeda" })).result.reason, /no primary school/);
  assert.match((await run(actions, "plan_my_school", { ...FUENLABRADA, school_year: "2035/36" })).result.reason, /no first-grade forecast for Fuenlabrada in 2035\/36/);
  const real = SiteActions.fetchImpl;
  SiteActions.fetchImpl = async () => { throw new Error("offline"); };
  try {
    const down = await run(actions, "plan_my_school", FUENLABRADA);
    assert.equal(down.result.ok, false);
    assert.match(down.result.reason, /could not be read, so the figures could not be checked/);
  } finally {
    SiteActions.fetchImpl = real;
  }
  assert.deepEqual(drawn, []);
});

test("get_my_school tells the agent the town and the year, and never the school's own pupils", async () => {
  const actions = await registry();
  fakePage({ own: 52 });
  const r = (await run(actions, "get_my_school", {})).result;
  assert.deepEqual(r, { ok: true, town: "Fuenlabrada", school_year: "2030/31", pupils_per_group: 25, own_pupils_written: true });
  assert.ok(!JSON.stringify(r).includes("52"));
  fakePage({ town: "", own: null });
  const empty = (await run(actions, "get_my_school", {})).result;
  assert.equal(empty.town, null);
  assert.match(empty.missing, /Ask the visitor to write it on the page/);
});

test("the network is valid, calls only the radar, and tells the agent to keep the school's numbers out of the request", async () => {
  const config = await json("school_planner.network.json");
  const manifest = await json("agent-manifest.json");
  const network = new AgentNetwork(config, "school_planner");
  assert.deepEqual(validateNetwork(network).errors, []);
  const planner = network.getAgentSpec("school_planner");
  assert.deepEqual(planner.tools, ["website_get_my_school", "website_plan_my_school", "website_get_town_forecast", `${RADAR}/radar_guide`]);
  assert.deepEqual(manifest.allowed_peers, [RADAR]);
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.deepEqual(config.link_labels, { [`${RADAR}/radar_guide`]: "Radar de natalidad" });
  assert.ok(planner.instructions.includes("Never put the school's name or the school's own pupils in a request to a partner"));
  assert.ok(planner.instructions.includes("Never work the school's figures out yourself"));
  assert.deepEqual(manifest.actions.agentTools, ["get_my_school", "plan_my_school", "get_town_forecast"]);
  assert.ok(planner.instructions.includes("If website_get_my_school is not among your tools, another site's assistant is asking"));
  const vercel = await json("vercel.json");
  const csp = vercel.headers.find(h => h.source.startsWith("/((?!")).headers.find(h => h.key === "Content-Security-Policy").value;
  assert.match(csp, /frame-src 'self' https:\/\/radar-natalidad-agents\.vercel\.app;/, "only the radar's bridge may be framed");
  assert.match(csp, /script-src 'self';/);
  const html = await readFile(new URL("index.html", COMPANION), "utf8");
  assert.deepEqual([...html.matchAll(/<script(?![^>]*\bsrc=)/g)], []);
});

test("the bridge shares one read with every site, the town's open figures, and never the page's actions", async () => {
  const bridge = await json("bridge/agent-manifest.json");
  assert.equal(bridge.actions.module, "./bridge-actions.js");
  const manifest = await json("agent-manifest.json");
  const shared = [];
  await registerBridge({ register: d => shared.push(d) });
  assert.deepEqual(shared.map(d => [d.name, d.effect, d.availability, d.callerOrigins]), [["get_town_forecast", "read", "bridge", ["*"]]]);
  assert.ok(manifest.actions.agentTools.includes("get_town_forecast"));
  // Another site's page gets the shared read and neither page action; this site's page gets the two page actions only.
  const page = (await registry()).catalog({ base: BASE, network: "school_planner" });
  assert.deepEqual(page.map(a => a.name), ["get_my_school", "plan_my_school"]);
  const partner = { manifest, isTop: false };
  assert.equal(websiteToolRefusal(partner, shared[0]), "");
  for (const action of page) assert.match(websiteToolRefusal(partner, action), /only actions its bridge shares/);
  assert.match(websiteToolRefusal({ manifest, isTop: true }, shared[0]), /not a local-only action/);

  // It runs with no page: the form is not read and nothing is drawn.
  delete globalThis.SchoolPage;
  asked.length = 0;
  const r = await shared[0].execute({ town: "fuenlabrada", school_year: "2030" });
  assert.equal(r.ok, true, r.reason);
  // The same figures plan_my_school checks against, from the radar's open file.
  assert.deepEqual(r.town, { name: "Fuenlabrada", school_year: "2030/31", last_published: { course: r.town.last_published.course, pupils: 1560 }, forecast_pupils: 1150, interval_80: [1075, 1277] });
  assert.match(r.past_error, /6 years ahead for municipalities of this size were off by a median of 6\.5%, against 21\.6%/);
  assert.ok(r.forecast_school_years.includes("2030/31"));
  assert.equal(r.source, `${RADAR}/api/v1/municipios/28058.json`);
  assert.equal(r.radar_page, `${RADAR}/#municipio=28058`);
  assert.match(r.sheet_page, /\/companion\/mi-cole-2030\/$/);
  assert.deepEqual(asked, [`${RADAR}/api/v1/index.json`, `${RADAR}/api/v1/municipios/28058.json`]);
  fakePage();
  const planned = (await run(await registry(), "plan_my_school", FUENLABRADA)).result;
  assert.deepEqual(r.town, planned.town);
  assert.equal(r.past_error, planned.past_error);
});

test("the shared read refuses what the radar's open data cannot answer, and says why", async () => {
  const read = args => BridgeActions.townForecast(args);
  assert.match((await read({ town: "Fuenlabrada", school_year: "next year" })).reason, /is not a school year/);
  assert.match((await read({ town: "Barcelona", school_year: "2030/31" })).reason, /no single town called "Barcelona"/);
  assert.match((await read({ town: "La Acebeda", school_year: "2030/31" })).reason, /no primary school/);
  const late = await read({ town: "Fuenlabrada", school_year: "2035/36" });
  assert.equal(late.ok, false);
  assert.match(late.reason, /no first-grade forecast for Fuenlabrada in 2035\/36\. It has one for .*2030\/31/);
  const real = BridgeActions.fetchImpl;
  BridgeActions.fetchImpl = async () => { throw new Error("offline"); };
  try {
    assert.deepEqual(await read({ town: "Fuenlabrada", school_year: "2030/31" }), { ok: false, reason: "The radar's open data could not be read, so there are no figures to give." });
  } finally {
    BridgeActions.fetchImpl = real;
  }
});
