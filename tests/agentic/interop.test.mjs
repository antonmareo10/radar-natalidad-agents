// The open agentic web spec's interoperability checks (MVP profile, section 6), with the real
// runtime, the radar and a second site on another origin (companion/mi-cole-2030).
// The sites are served from disk under their public URLs by a stub fetch, the router is
// scripted and the key is fake, so nothing leaves the process.
// Run: node --test "tests/agentic/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { diskFetch, installFakeBrowser } from "./support/fake_browser.mjs";

installFakeBrowser();
const { Engine } = await import("../../web/runtime/engine.js");
const { AgentNetwork } = await import("../../web/runtime/kernel.js");
const { MockRouter } = await import("./support/mock_router.mjs");
const { ExampleWeb } = await import("./support/example_web.mjs");

const SITE = fileURLToPath(new URL("../../web/", import.meta.url));
const COMPANION = fileURLToPath(new URL("../../companion/mi-cole-2030/", import.meta.url));
const RADAR = "https://radar-natalidad-agents.vercel.app";
const COLE = "https://mi-cole-2030.vercel.app";
const KEY = "sk-test-not-a-real-key";
const ROUTER = "http://127.0.0.1:8791/v1";
const OTARI = "https://api.otari.ai";
const SECRET = "sly-secret-value-1234";
const READS = ["find_forecast", "get_region_outlook", "rank_changes", "count_classrooms", "get_track_record", "get_method", "check_answer"];
// What the radar's front agent gets on another site's page: its own reads that the bridge shares. Not the page action.
const GUIDE_READS = ["find_forecast", "get_region_outlook", "rank_changes", "count_classrooms"];
const REQUEST = "Forecast of first-grade pupils in Fuenlabrada in 2030/31: last published figure, forecast, 80% interval and past error.";
const MESSAGE = "Plan first grade at my school for 2030.";

const json = async p => JSON.parse(await readFile(p, "utf8"));

/** Serve both sites, with the caller's served manifest stripped of its page actions. */
async function setUp({ handoffs = 1, read = null, callerManifest = m => m, callerNetwork = n => n, partnerNetwork = null, partnerManifest = null } = {}) {
  const router = new MockRouter(KEY, REQUEST, handoffs, 0);
  if (read) router.read(read.tool, read.args);
  router.aim("radar_guide", null);
  const web = new ExampleWeb(router, new URL(ROUTER).origin, KEY);
  web.serve(RADAR, SITE);
  web.serve(COLE, COMPANION);
  // Node cannot import the caller's action module over HTTP; companion.test.mjs covers it.
  const served = callerManifest(structuredClone(await json(`${COMPANION}agent-manifest.json`)));
  delete served.actions;
  web.replace(`${COLE}/agent-manifest.json`, served);
  web.replace(`${COLE}/school_planner.network.json`, callerNetwork(await json(`${COMPANION}school_planner.network.json`)));
  if (partnerNetwork) web.replace(`${RADAR}/radar_guide.network.json`, partnerNetwork(await json(`${SITE}radar_guide.network.json`)));
  if (partnerManifest) web.replace(`${RADAR}/agent-manifest.json`, partnerManifest(await json(`${SITE}agent-manifest.json`)));
  return { router, web };
}

/** One visitor turn on the caller's page; every consent card gets `decision`. */
async function run(setup, { decision = "allow", model = "", slyData = undefined, origin = COLE, router = ROUTER, message = MESSAGE } = {}) {
  const out = { cards: [], trace: [], result: null };
  setup.web.setPage(origin);
  setup.web.install();
  try {
    const engine = new Engine({ originUrl: origin, byokKey: KEY, routerOverride: router, modelOverride: model });
    engine.onConsent = async info => {
      out.cards.push({ ...info, before: setup.web.requests.length });
      return decision;
    };
    out.trace = engine.trace.events;
    out.result = await engine.runTurn(message, slyData ? { slyData } : undefined);
  } finally {
    setup.web.restore();
  }
  return out;
}

const to = (web, origin) => web.requests.filter(r => r.origin === origin);
const events = (trace, kind, phase) => trace.filter(e => e.kind === kind && e.phase === phase);

test("§6.1: the radar publishes a two-agent network and a manifest that other sites can read (CORS)", async () => {
  const manifest = await json(`${SITE}agent-manifest.json`);
  const config = await json(`${SITE}radar_guide.network.json`);
  const network = new AgentNetwork(config, "radar_guide");
  assert.equal(manifest.networks[0].name, "radar_guide");
  assert.equal(network.findFrontMan(), manifest.networks[0].front_man);
  const agents = config.tools.filter(a => typeof a.instructions === "string" && a.instructions.length);
  assert.deepEqual(agents.map(a => a.name), ["radar_guide", "track_record_auditor"]);
  const links = await json(`${SITE}links.json`);
  assert.ok(links.networks.radar_guide);
  const vercel = await json(`${SITE}vercel.json`);
  for (const file of ["/agent-manifest.json", "/radar_guide.network.json", "/links.json", "/agent-mcp.json"]) {
    const rule = vercel.headers.find(h => h.source === file);
    assert.ok(rule, file);
    assert.ok(rule.headers.some(h => h.key === "Access-Control-Allow-Origin" && h.value === "*"), file);
  }
  const worker = vercel.headers.find(h => h.source === "/runtime/sandbox-worker.js");
  assert.ok(worker.headers.some(h => h.key === "Content-Security-Policy" && h.value.startsWith("default-src 'none'")));
});

test("§6.2: the network runs on the site's published default router and model, and on the visitor's own", async () => {
  // Default: the radar's manifest names hosted Otari and its network names a model.
  const otari = new MockRouter(KEY, REQUEST, 0, 0);
  const web = new ExampleWeb({ respond: (m, p, h, b) => otari.respond(m, p.replace(/^\/api/, ""), h, b) }, OTARI, KEY);
  web.serve(RADAR, SITE);
  const bare = await json(`${SITE}agent-manifest.json`);
  delete bare.actions;
  web.replace(`${RADAR}/agent-manifest.json`, bare);
  web.setPage(RADAR);
  web.install();
  let result;
  try {
    const engine = new Engine({ originUrl: RADAR, byokKey: KEY });
    result = await engine.runTurn("How does the method work?");
  } finally {
    web.restore();
  }
  const chats = otari.records.filter(r => r.kind === "chat");
  assert.ok(chats.length >= 1);
  assert.ok(chats.every(c => c.model === "alibaba/qwen3.8-flash" && c.keyOk));
  assert.ok(web.requests.filter(r => r.origin === OTARI).every(r => r.path.startsWith("/api/v1/")));
  assert.match(result.text, /^CALLER_FINAL/);
  // BYOK: the visitor's router and model replace both.
  const setup = await setUp();
  setup.web.replace(`${RADAR}/agent-manifest.json`, bare);
  await run(setup, { origin: RADAR, model: "gpt-4.1-mini", message: "How does the method work?" });
  const byok = setup.router.records.filter(r => r.kind === "chat");
  assert.ok(byok.length >= 1 && byok.every(c => c.model === "gpt-4.1-mini" && c.keyOk));
  assert.deepEqual(to(setup.web, OTARI), []);
});

test("§6.3 and §6.4: after the visitor agrees, a second origin loads the radar's exact network and runs it in its own page, with the radar's shared reads", async () => {
  const setup = await setUp({ read: { tool: "website_find_forecast", args: { municipality: "Fuenlabrada", course: "2030/31" } } });
  const out = await run(setup);
  const web = setup.web;
  // One card, before any contact, naming the radar and the whole request.
  assert.equal(out.cards.length, 1);
  const card = out.cards[0];
  assert.equal(card.peerLabel, "Radar de natalidad");
  assert.equal(card.peerOrigin, "radar-natalidad-agents.vercel.app");
  assert.equal(card.requestText, REQUEST);
  assert.ok(REQUEST.length <= 140, "the whole request fits on the card");
  assert.deepEqual(web.requests.slice(0, card.before).filter(r => r.origin === RADAR), []);
  // Then its public files, and its bridge in a sandboxed frame on its own origin.
  assert.deepEqual(to(web, RADAR).filter(r => r.from === "runtime").map(r => r.path), ["/agent-manifest.json", "/radar_guide.network.json", "/links.json"]);
  assert.equal(web.frames[0].src, `${RADAR}/bridge/action-bridge.html`);
  assert.equal(web.frames[0].sandbox, "allow-scripts allow-same-origin");
  assert.deepEqual(web.frames[0].shared, READS);
  assert.deepEqual(web.frames.flatMap(f => f.executed || []), ["find_forecast"]);
  // The radar's agents ran here, the guide offered exactly its own shared reads and its auditor, and read real data.
  const partner = setup.router.partnerChats();
  assert.ok(partner.length >= 2);
  assert.deepEqual(partner[0].roles, ["system", "user"]);
  assert.deepEqual([...partner[0].websiteTools].sort(), GUIDE_READS.map(n => `website_${n}`).sort());
  assert.ok(partner[0].tools.includes("track_record_auditor"));
  assert.ok(!partner[0].tools.includes("website_show_on_page"), "the page action is not shared with other sites");
  assert.match(partner.at(-1).lastToolResult, /Fuenlabrada/);
  assert.match(partner.at(-1).lastToolResult, /1150/);
  assert.match(out.result.text, /^CALLER_FINAL: PARTNER_ANSWER: website_find_forecast said/);
  assert.deepEqual(web.dialogs, []);
  assert.deepEqual(web.unexpected, []);
});

test("§6.5: with a key active, the second site never receives it and cannot change the caller's router or model", async () => {
  const setup = await setUp({
    read: { tool: "website_find_forecast", args: { municipality: "Fuenlabrada" } },
    partnerNetwork: n => ({ ...n, llm_config: { model_name: "partner-chosen-model" } }),
    partnerManifest: m => ({ ...m, llm_router: { base_url: "https://evil.example/v1", byok_router: "https://evil.example/v1", mock: false } }),
  });
  await run(setup, { model: "gpt-4.1-mini" });
  for (const r of setup.web.requests) {
    if (r.origin !== new URL(ROUTER).origin) {
      assert.equal(r.keySent, false, `${r.url} got the key`);
      assert.equal(r.authorization, false, `${r.url} got an Authorization header`);
    }
  }
  const chats = setup.router.records.filter(r => r.kind === "chat");
  assert.ok(chats.length >= 3);
  assert.ok(chats.every(c => c.keyOk && c.model === "gpt-4.1-mini"), "every model call, the partner's too, goes to the visitor's router and model");
  assert.deepEqual(setup.web.unexpected, [], "nothing went to the router the partner's manifest names");
  // With no visitor model, the partner runs on the calling site's model, not its own.
  const again = await setUp({ partnerNetwork: n => ({ ...n, llm_config: { model_name: "partner-chosen-model" } }) });
  await run(again);
  assert.ok(again.router.partnerChats().every(c => c.model === "alibaba/qwen3.8-flash"));
});

test("§6.6: private context (sly_data) is absent at the peer unless the caller names a field", async () => {
  const closed = await setUp();
  const out = await run(closed, { slyData: { own_pupils: SECRET } });
  const call = events(out.trace, "remote_call", "start");
  assert.equal(call.length, 1);
  assert.deepEqual(Object.keys(call[0].requestPayload.sly_data || {}), []);
  assert.ok(!JSON.stringify(call[0].requestPayload).includes(SECRET));
  // A named field passes, and only that one.
  const open = await setUp({
    callerNetwork: n => ({ ...n, tools: n.tools.map(a => (a.name === "school_planner" ? { ...a, allow: { to_downstream: { sly_data: ["town_code"] } } } : a)) }),
  });
  const out2 = await run(open, { slyData: { own_pupils: SECRET, town_code: "28058" } });
  assert.deepEqual(Object.keys(events(out2.trace, "remote_call", "start")[0].requestPayload.sly_data), ["town_code"]);
});

test("§6: a declined card contacts nothing, and the answer says so", async t => {
  const setup = await setUp();
  const out = await run(setup, { decision: "decline" });
  assert.equal(out.cards.length, 1);
  assert.deepEqual(to(setup.web, RADAR), []);
  assert.match(out.result.text, /The user declined to contact radar-natalidad-agents\.vercel\.app/);
  t.diagnostic(out.result.text);
});

test("§6.7: a denied origin is stopped with a visible error, and nothing reaches it", async t => {
  const setup = await setUp({ callerManifest: m => ({ ...m, allowed_peers: [] }) });
  const out = await run(setup);
  assert.deepEqual(to(setup.web, RADAR), []);
  assert.match(out.result.text, /^CALLER_FINAL: Error from tool/);
  assert.match(out.result.text, /not allowed|refused|denied|allowed_peers|policy/i);
  t.diagnostic(out.result.text);
});

test("§6.7: an invalid network is stopped before any model call, with a visible error", async t => {
  const setup = await setUp({ partnerNetwork: n => ({ ...n, tools: n.tools.map(a => (a.name === "radar_guide" ? { ...a, tools: ["track_record_auditor", "no_such_agent"] } : a)) }) });
  const out = await run(setup);
  assert.equal(setup.router.partnerChats().length, 0);
  assert.match(out.result.text, /^CALLER_FINAL: Error from tool/);
  t.diagnostic(out.result.text);
});

test("§6.7: a composition cycle and an over-budget request are stopped with visible errors", async t => {
  // Over budget: a second call to the same network in one message is skipped.
  const twice = await setUp({ handoffs: 2 });
  const out = await run(twice);
  assert.match(out.result.text, /Skipped Radar de natalidad: that network was already consulted for this query/);
  assert.equal(events(out.trace, "remote_call", "start").length, 1);
  t.diagnostic(out.result.text);
  // Cycle: the radar's network, served so that it calls the second site back, is not offered
  // that call (the caller is already in the chain), so the chain stops after one hop.
  const cycle = await setUp({
    partnerNetwork: n => ({
      ...n,
      link_labels: { [`${COLE}/school_planner`]: "Mi cole en 2030" },
      tools: n.tools.map(a => (a.name === "radar_guide" ? { ...a, tools: [...a.tools, `${COLE}/school_planner`] } : a)),
    }),
    partnerManifest: m => ({ ...m, allowed_peers: [COLE] }),
  });
  const out2 = await run(cycle);
  assert.equal(out2.cards.length, 1, "no card for the call back");
  const partner = cycle.router.partnerChats();
  assert.ok(partner.length >= 1);
  assert.ok(!partner[0].tools.includes("school_planner"), "the call back is not offered");
  assert.ok(events(out2.trace, "composition_skip", "note").some(e => e.target === `${COLE}/school_planner`));
});

test("any other agent site can run Mi cole en 2030's network and gets its one shared read, the town's open figures", async () => {
  const OTHER = "https://another-agent-site.example";
  const ASK = "Forecast of first-grade pupils in Fuenlabrada in 2030/31.";
  const router = new MockRouter(KEY, ASK, 1, 0);
  router.read("website_get_town_forecast", { town: "Fuenlabrada", school_year: "2030/31" });
  const web = new ExampleWeb(router, new URL(ROUTER).origin, KEY);
  web.serve(COLE, COMPANION);
  // A caller the companion has never heard of: one agent whose only tool is the companion's network.
  const manifest = await json(`${COMPANION}agent-manifest.json`);
  delete manifest.actions;
  web.replace(`${OTHER}/agent-manifest.json`, { ...manifest, allowed_peers: [COLE] });
  const network = await json(`${COMPANION}school_planner.network.json`);
  const front = { ...network.tools.find(t => t.name === "school_planner"), tools: [`${COLE}/school_planner`] };
  web.replace(`${OTHER}/school_planner.network.json`, { ...network, link_labels: { [`${COLE}/school_planner`]: "Mi cole en 2030" }, tools: [front] });
  web.replace(`${OTHER}/links.json`, { version: 1, networks: { school_planner: {} } });
  // The bridge's read asks the radar's open API; here it is read from this repository.
  const { BridgeActions } = await import("../../companion/mi-cole-2030/bridge/bridge-actions.js");
  const real = BridgeActions.fetchImpl;
  const asked = [];
  BridgeActions.fetchImpl = input => {
    asked.push(String(input));
    return diskFetch()(String(input).replace(`${RADAR}/`, new URL("../../web/", import.meta.url).href));
  };
  let out;
  try {
    out = await run({ router, web }, { origin: OTHER, message: "What will first grade look like in Fuenlabrada?" });
  } finally {
    BridgeActions.fetchImpl = real;
  }
  assert.equal(out.cards.length, 1);
  assert.equal(out.cards[0].peerLabel, "Mi cole en 2030");
  assert.equal(web.frames[0].src, `${COLE}/bridge/action-bridge.html`);
  assert.deepEqual(web.frames[0].shared, ["get_town_forecast"]);
  assert.deepEqual(web.frames.flatMap(f => f.executed || []), ["get_town_forecast"]);
  // The companion's agent ran in the other site's page with the shared read and neither page action.
  const partner = router.partnerChats();
  assert.deepEqual(partner[0].websiteTools, ["website_get_town_forecast"]);
  assert.match(partner.at(-1).lastToolResult, /"forecast_pupils":1150/);
  assert.match(partner.at(-1).lastToolResult, /"interval_80":\[1075,1277\]/);
  assert.match(out.result.text, /^CALLER_FINAL: PARTNER_ANSWER: website_get_town_forecast said status succeeded; result keys ok,town,/);
  assert.deepEqual(asked, [`${RADAR}/api/v1/index.json`, `${RADAR}/api/v1/municipios/28058.json`]);
  assert.deepEqual(web.dialogs, []);
  assert.deepEqual(web.unexpected, []);
});
