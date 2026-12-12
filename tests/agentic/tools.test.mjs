// The agents' read tools on the radar's real open data (web/open-data/v1, published as /api/v1/). No network, no model.
// Run: node --test "tests/agentic/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { installFakeBrowser } from "./support/fake_browser.mjs";

installFakeBrowser();
const { AgentTools } = await import("../../web/agent-tools.js");
const { RadarData } = await import("../../web/radar-data.js");
const { METHOD, METHOD_TOPICS } = await import("../../web/method.js");

const WEB = new URL("../../web/", import.meta.url);
const SITE = "https://radar-natalidad-agents.vercel.app/";
const tools = new AgentTools(new RadarData(WEB.href), SITE);
const api = async p => JSON.parse(await readFile(new URL(`open-data/v1/${p}`, WEB), "utf8"));

test("find_forecast gives the page's own figures for Fuenlabrada, with interval, base, link and a pointer to the track record", async () => {
  const file = await api("municipios/28058.json");
  const last = file.primero_primaria.prevision.at(-1);
  for (const query of ["Fuenlabrada", "fuenlabrada", "28058", "FUENLABRADA (Madrid)"]) {
    const r = await tools.findForecast({ municipality: query, course: "2030" });
    assert.equal(r.ok, true, query);
    assert.equal(r.municipality.code, "28058");
    assert.equal(r.forecast.course, "2030/31");
    assert.equal(r.forecast.pupils, Math.round(last.prevision));
    assert.deepEqual(r.forecast.interval_80, [Math.round(last.p10), Math.round(last.p90)]);
    assert.equal(r.forecast.change_percent, last.cambio_pct);
    assert.equal(r.last_published.pupils, file.primero_primaria.alumnos_base);
    assert.equal(r.page, `${SITE}#municipio=28058`);
    assert.match(r.track_record, /^MISSING from this result/);
    assert.match(r.track_record, /track_record_auditor now for Fuenlabrada, 2030\/31/);
  }
  // The forecast never carries an error figure: that half belongs to the auditor.
  const text = JSON.stringify(await tools.findForecast({ municipality: "Fuenlabrada" }));
  assert.ok(!/error_percent|median_error/.test(text));
});

test("find_forecast refuses what the radar does not have, with a reason and no figure", async () => {
  const cases = [
    [{ municipality: "Barcelona" }, /not|no /i],
    [{ municipality: "Fuenlabrada", course: "2035" }, /only for these school years/],
    [{ municipality: "Fuenlabrada", course: "2029/30", stage: "preschool_3_5" }, /only for these school years/],
  ];
  for (const [args, reason] of cases) {
    const r = await tools.findForecast(args);
    assert.equal(r.ok, false, JSON.stringify(args));
    assert.match(r.reason, reason);
    assert.equal(r.forecast, undefined);
  }
  // A municipality without a primary school is found, and says why it has no forecast.
  const none = await tools.findForecast({ municipality: "La Acebeda" });
  assert.equal(none.municipality.has_primary_school, false);
  assert.equal(none.forecast, null);
  assert.equal(none.warnings[0].type, "no_primary_school");
});

test("a small municipality with a poor record comes with warnings", async () => {
  const r = await tools.findForecast({ municipality: "Anchuelo" });
  assert.equal(r.ok, true);
  assert.ok(r.warnings.length >= 1);
  assert.ok(r.warnings.some(w => w.type === "small_municipality"));
  assert.ok(r.warnings.every(w => typeof w.text === "string" && w.text.length > 40));
  const big = await tools.findForecast({ municipality: "Getafe" });
  assert.deepEqual(big.warnings, []);
});

test("get_track_record gives the measured error at that distance, next to assuming nothing changes, and the municipality's own past forecasts", async () => {
  const file = await api("municipios/28058.json");
  const r = await tools.trackRecord({ municipality: "Fuenlabrada", course: "2030/31" });
  assert.equal(r.ok, true);
  assert.equal(r.forecast_for.years_ahead, 6);
  const m = r.method_in_municipalities_this_size;
  assert.ok(m.median_error_percent.radar < m.median_error_percent.assuming_nothing_changes);
  assert.equal(m.five_years_ahead.median_error_percent.radar, 4.3);
  assert.equal(m.five_years_ahead.median_error_percent.assuming_nothing_changes, 16.1);
  assert.equal(r.interval_80_held_the_real_figure.measured_percent, file.fiabilidad.cobertura_intervalos_grupo_pct);
  assert.ok(r.in_this_municipality.examples_at_this_distance.every(e => typeof e.forecast === "number" && typeof e.real === "number"));
  // It does not repeat the forecast: the two halves stay apart.
  assert.equal(r.forecast, undefined);
});

test("count_classrooms is the page's arithmetic: about 340 fewer classrooms in the region at 20 pupils, with its interval", async () => {
  const region = await api("region.json");
  const P = region.primero_primaria, last = P.prevision.at(-1);
  const r = await tools.countClassrooms({ municipality: "region" });
  assert.equal(r.scope, "region");
  assert.equal(r.equivalence.pupils_change, Math.round(last.prevision) - P.real_base);
  assert.equal(r.equivalence.classrooms_change, -340);
  assert.deepEqual(r.equivalence.classrooms_change_interval_80, [-620, -70]);
  const town = await tools.countClassrooms({ municipality: "Fuenlabrada", pupils_per_classroom: 25 });
  assert.equal(town.equivalence.classrooms_change, Math.round((town.to.pupils - town.from.pupils) / 25));
  assert.match(town.reading, /not a count of real classrooms/);
  assert.match(town.track_record, /^MISSING/);
});

test("rank_changes lists the largest falls among municipalities with 100 pupils or more, each with its interval", async () => {
  const region = await api("region.json");
  const r = await tools.rankChanges({ limit: 3 });
  assert.deepEqual(r.list.map(m => m.code), region.ranking_1o.municipios.filter(m => m.cambio_pct < 0).slice(0, 3).map(m => m.cmun));
  for (const m of r.list) {
    assert.equal(m.change_interval_80.length, 2);
    assert.ok(m.change_percent < 0);
  }
  const rises = await tools.rankChanges({ direction: "rises", limit: 2 });
  assert.ok(rises.list.every(m => m.change_percent > 0));
  const south = await tools.rankChanges({ area: "South" });
  assert.ok(south.list.length >= 1 && south.list.every(m => m.area === "South"));
});

test("get_region_outlook gives the regional forecast with its interval and the check on a year the model never saw", async () => {
  const region = await api("region.json");
  const r = await tools.regionOutlook();
  const text = JSON.stringify(r);
  const c = region.primero_primaria.comprobacion_fuera_de_muestra;
  for (const n of [region.primero_primaria.real_base, c.previsto, c.publicado, c.error_pct]) assert.ok(text.includes(String(n)), String(n));
  assert.equal(r.scope, "region");
});

test("get_method has a text for every topic, and the figures it quotes are the ones in resultados/resumen.json", async () => {
  const summary = JSON.parse(await readFile(new URL("../../resultados/resumen.json", import.meta.url), "utf8"));
  for (const topic of METHOD_TOPICS) {
    const r = await tools.method({ topic });
    assert.equal(r.ok, true);
    assert.ok(r.text.length > 200 && r.text.length < 1200, topic);
  }
  const c = summary.proyeccion_1o.comprobacion_fuera_de_muestra;
  const en = n => n.toLocaleString("en-GB");
  assert.ok(METHOD.backtest.text.includes(en(c.previsto)) && METHOD.backtest.text.includes(en(c.publicado)) && METHOD.backtest.text.includes(`${c.error_pct}%`));
  assert.ok(METHOD.intervals.text.includes(`${summary.cobertura_intervalos_1o_pct.todos}%`));
  const worst = summary.donde_falla.peores.find(p => p.municipio === "Buitrago del Lozoya");
  assert.ok(METHOD.where_it_fails.text.includes(`${Math.round(Math.abs(worst.error_medio_pct))}%`));
  const small = summary.backtest_1o.mdape["pequeño"];
  const errors = Object.values(small).map(v => v.radar);
  assert.ok(METHOD.where_it_fails.text.includes(`${Math.round(Math.min(...errors))}% to ${Math.round(Math.max(...errors))}%`), `${Math.min(...errors)} to ${Math.max(...errors)}`);
});

test("every tool result is small enough to send to a model, and none is a TODO", async () => {
  const results = [
    await tools.findForecast({ municipality: "Madrid" }),
    await tools.trackRecord({ municipality: "Madrid" }),
    await tools.regionOutlook(),
    await tools.rankChanges({ limit: 10 }),
    await tools.countClassrooms({ municipality: "Madrid" }),
    await tools.method({ topic: "data_sources" }),
  ];
  for (const r of results) assert.ok(JSON.stringify(r).length < 4500, `${JSON.stringify(r).length} characters`);
  for (const d of tools.reads()) {
    assert.equal(d.effect, "read", d.name);
    assert.ok(d.description.length > 80 && d.description.length < 900, d.name);
    assert.equal(d.inputSchema.additionalProperties, false, d.name);
  }
});
