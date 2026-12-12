// The radar's MCP server (web/mcp-server.js): the protocol handshake, the tool list, and calls
// validated by the runtime's own validator. Run: node --test "tests/agentic/*.test.mjs"
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { McpServer, PROTOCOL_VERSION } from "../../web/mcp-server.js";
import { diskFetch } from "./support/fake_browser.mjs";

const SITE = new URL("../../web/", import.meta.url);
const server = new McpServer(SITE.href, diskFetch());
const rpc = (method, params, id = 1) => server.handleMessage({ jsonrpc: "2.0", id, method, params });

test("initialize, then the seven read tools, all marked read-only", async () => {
  const init = await rpc("initialize", { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: { name: "test", version: "0" } });
  assert.equal(init.result.protocolVersion, PROTOCOL_VERSION);
  assert.ok(init.result.capabilities.tools);
  assert.match(init.result.instructions, /No number without its interval/);
  assert.equal(await server.handleMessage({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  const list = await rpc("tools/list", {});
  assert.deepEqual(list.result.tools.map(t => t.name), ["find_forecast", "get_region_outlook", "rank_changes", "count_classrooms", "get_track_record", "get_method", "check_answer"]);
  assert.ok(list.result.tools.every(t => t.annotations.readOnlyHint && t.inputSchema.type === "object"));
});

test("a call returns the same data as the site's tools, as text and as structured content", async () => {
  const r = await rpc("tools/call", { name: "find_forecast", arguments: { municipality: "Fuenlabrada", course: "2030/31" } });
  assert.equal(r.result.isError, false);
  assert.equal(r.result.structuredContent.forecast.pupils, 1150);
  assert.deepEqual(r.result.structuredContent.forecast.interval_80, [1075, 1277]);
  assert.deepEqual(JSON.parse(r.result.content[0].text), r.result.structuredContent);
  // Over MCP there is no auditor agent: the result points to the tool that has the track record.
  assert.match(r.result.structuredContent.track_record, /Call get_track_record now for Fuenlabrada, 2030\/31/);
  const record = await rpc("tools/call", { name: "get_track_record", arguments: { municipality: "Fuenlabrada" } });
  assert.equal(record.result.structuredContent.method_in_municipalities_this_size.median_error_percent.radar, 6.5);
  const check = await rpc("tools/call", { name: "check_answer", arguments: { answer: "Fuenlabrada will definitely have 1,150 pupils and two schools will close.", municipalities: ["Fuenlabrada"] } });
  assert.equal(check.result.structuredContent.ok, false);
  assert.ok(check.result.structuredContent.problems.length >= 3);
});

test("a refusal is a result the model can read, marked as an error", async () => {
  const r = await rpc("tools/call", { name: "find_forecast", arguments: { municipality: "Fuenlabrada", course: "2040" } });
  assert.equal(r.result.isError, true);
  assert.equal(r.result.structuredContent.ok, false);
  assert.match(r.result.structuredContent.reason, /only for these school years/);
});

test("bad arguments are a readable tool error; unknown tools and methods are protocol errors", async () => {
  const bad = await rpc("tools/call", { name: "rank_changes", arguments: { direction: "sideways" } });
  assert.equal(bad.result.isError, true);
  assert.match(bad.result.content[0].text, /^Invalid arguments/);
  const extra = await rpc("tools/call", { name: "rank_changes", arguments: { sql: "drop table" } });
  assert.equal(extra.result.isError, true);
  assert.equal((await rpc("tools/call", { name: "show_on_page", arguments: { municipality: "Getafe" } })).error.code, -32602, "the page action is not offered over MCP");
  assert.equal((await rpc("resources/list", {})).error.code, -32601);
  assert.equal((await server.handleMessage({ id: 3, method: "tools/list" })).error.code, -32600);
});

test("the Vercel function answers OPTIONS, refuses GET and batches, and serves a call with open CORS", async () => {
  const { default: handler } = await import("../../web/api/mcp.js");
  const call = async (method, body) => {
    const res = { headers: {}, code: 0, body: undefined, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
    const real = globalThis.fetch;
    // The function reads the site's files over HTTP at its own host: serve them from disk.
    globalThis.fetch = input => diskFetch()(String(input).replace("https://radar.test/", SITE.href));
    try { await handler({ method, body, headers: { host: "radar.test", "x-forwarded-proto": "https" } }, res); } finally { globalThis.fetch = real; }
    return res;
  };
  assert.equal((await call("OPTIONS")).code, 204);
  assert.equal((await call("GET")).code, 405);
  assert.equal((await call("POST", [{ jsonrpc: "2.0", id: 1, method: "ping" }])).code, 400);
  assert.equal((await call("POST", "{not json")).code, 400);
  const ok = await call("POST", { jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "count_classrooms", arguments: { municipality: "region" } } });
  assert.equal(ok.code, 200);
  assert.equal(ok.headers["Access-Control-Allow-Origin"], "*");
  assert.equal(ok.body.result.structuredContent.equivalence.classrooms_change, -340);
  assert.match(ok.body.result.structuredContent.to.course, /^2030\/31$/);
  assert.equal((await call("POST", { jsonrpc: "2.0", method: "notifications/initialized" })).code, 202);
});

test("the open API and the agent files are readable from other origins, and the page forbids inline scripts", async () => {
  const vercel = JSON.parse(await readFile(new URL("vercel.json", SITE), "utf8"));
  // Vercel serves only functions from /api, so the data lives in open-data/ and a rewrite keeps its public address.
  assert.deepEqual(vercel.rewrites, [{ source: "/api/v1/:path*", destination: "/open-data/v1/:path*" }]);
  assert.deepEqual((await readdir(new URL("api/", SITE), { recursive: true })).filter(f => /\.\w+$/.test(f) && !f.endsWith(".js")), [], "only functions under api/");
  assert.ok(JSON.parse(await readFile(new URL("open-data/v1/index.json", SITE), "utf8")).municipios.length > 100);
  for (const file of ["/agent-manifest.json", "/radar_guide.network.json", "/links.json", "/agent-mcp.json", "/skills/(.*)", "/api/v1/(.*)", "/open-data/(.*)", "/.well-known/nsdeploy.json", "/.well-known/nsdeploy-agent.json"]) {
    const rule = vercel.headers.find(h => h.source === file);
    assert.ok(rule && rule.headers.some(h => h.key === "Access-Control-Allow-Origin" && h.value === "*"), file);
  }
  const page = vercel.headers.find(h => h.source.startsWith("/((?!"));
  const csp = page.headers.find(h => h.key === "Content-Security-Policy").value;
  assert.match(csp, /script-src 'self';/);
  const html = await readFile(new URL("index.html", SITE), "utf8");
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>/g)].filter(m => !m[1].includes("application/ld+json"));
  assert.deepEqual(inline, [], "an inline script would be blocked by the page's own policy");
  assert.ok(!/\son[a-z]+="/.test(html), "an inline event handler would be blocked too");
});
