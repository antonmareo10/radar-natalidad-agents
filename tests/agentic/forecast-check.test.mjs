// The forecast check (web/forecast-check.js): what it accepts and what it rejects.
// Run: node --test "tests/agentic/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { installFakeBrowser } from "./support/fake_browser.mjs";

installFakeBrowser();
const { ForecastCheck } = await import("../../web/forecast-check.js");
const { AgentTools } = await import("../../web/agent-tools.js");
const { RadarData } = await import("../../web/radar-data.js");

const tools = new AgentTools(new RadarData(new URL("../../web/", import.meta.url).href), "https://radar-natalidad-agents.vercel.app/");
const forecast = await tools.findForecast({ municipality: "Fuenlabrada", course: "2030/31" });
const record = await tools.trackRecord({ municipality: "Fuenlabrada", course: "2030/31" });
const classrooms = await tools.countClassrooms({ municipality: "Fuenlabrada", pupils_per_classroom: 25 });
const small = await tools.findForecast({ municipality: "Anchuelo" });
const smallRecord = await tools.trackRecord({ municipality: "Anchuelo" });
const check = (text, results = [forecast, record], asked = []) => ForecastCheck.check(text, ForecastCheck.ledger([...tools.baseResults(), ...results], asked));

const GOOD = "Fuenlabrada is forecast to have about 1,150 first-grade pupils in 2030/31 (80% interval 1,075 to 1,277), down from 1,560 in 2024/25, a fall of 26.3%. In past school years, forecasts six years ahead in large municipalities like this were off by a median of 6.5%, against 21.6% when assuming nothing changes.";

test("an answer with traced figures, its interval and its track record passes, in English and in Spanish", () => {
  const en = check(GOOD);
  assert.equal(en.ok, true, JSON.stringify(en.problems));
  assert.equal(en.figures.untraced.length, 0);
  assert.equal(en.interval_stated, true);
  assert.equal(en.track_record_stated, true);
  assert.equal(en.says_it_is_a_forecast, true);
  const es = check("En Fuenlabrada se prevén unos 1.150 alumnos de 1.º en 2030/31 (intervalo del 80 %: entre 1.075 y 1.277), frente a 1.560 en 2024/25: un 26,3 % menos. En cursos ya cerrados, el método se desvió un 6,5 % de mediana a seis cursos en municipios grandes.");
  assert.equal(es.ok, true, JSON.stringify(es.problems));
});

test("rule 1: a figure the model worked out or invented is not traced", () => {
  const diff = check(GOOD.replace("a fall of 26.3%", "410 fewer pupils"));
  assert.equal(diff.ok, false);
  assert.deepEqual(diff.figures.untraced, ["410"]);
  const wrong = check(GOOD.replace("1,150", "1,200"));
  assert.deepEqual(wrong.figures.untraced, ["1,200"]);
  // A number the visitor gave is theirs to repeat.
  const asked = check(`${GOOD} You asked about 25 pupils per classroom.`, [forecast, record], ["at 25 pupils per classroom?"]);
  assert.equal(asked.ok, true, JSON.stringify(asked.problems));
});

test("words the tools use themselves are not invented figures: children aged 0 to 4, the 80% interval", () => {
  const r = check(`${GOOD} The number of children aged 0-4 has moved little compared with births.`);
  assert.equal(r.ok, true, JSON.stringify(r.problems));
});

test("rule 2: a forecast without both ends of its interval fails", () => {
  const bare = check("Fuenlabrada is forecast to have about 1,150 first-grade pupils in 2030/31. Past forecasts were off by a median of 6.5%.");
  assert.equal(bare.interval_stated, false);
  assert.ok(bare.problems.some(p => p.includes("without its 80% interval")));
  const half = check("Fuenlabrada is forecast to have about 1,150 first-grade pupils in 2030/31, at least 1,075. Past forecasts were off by a median of 6.5%.");
  assert.equal(half.interval_stated, false);
});

test("rule 3: a forecast without its track record fails, and it says whether the record was even read", () => {
  const text = "Fuenlabrada is forecast to have about 1,150 first-grade pupils in 2030/31 (80% interval 1,075 to 1,277).";
  const unread = check(text, [forecast]);
  assert.equal(unread.track_record_stated, false);
  assert.ok(unread.problems.some(p => p.includes("no track record was read for this answer")));
  const unsaid = check(text, [forecast, record]);
  assert.ok(unsaid.problems.some(p => p.includes("with the error figure from the tools")));
  // An error figure quoted from memory, with no record read, is an untraced figure.
  const memory = check(`${text} The method has a median error of 6.5% six years ahead.`, [forecast]);
  assert.equal(memory.ok, false);
  assert.deepEqual(memory.figures.untraced, ["6.5"]);
});

test("rule 4: a forecast stated as a certainty fails", () => {
  const sure = check(GOOD.replace("is forecast to have about", "will definitely have"));
  assert.equal(sure.ok, false);
  assert.equal(sure.certainty_claimed.length, 1);
  assert.equal(check(GOOD.replace("about 1,150", "exactly 1,150")).ok, false);
});

test("rule 5: a warning the tools gave has to be passed on", () => {
  const p = small.forecast;
  const silent = check(`Anchuelo is forecast to have about ${p.pupils} first-grade pupils in ${p.course} (80% interval ${p.interval_80[0]} to ${p.interval_80[1]}). In past school years, forecasts ${smallRecord.forecast_for.years_ahead} years ahead in municipalities of its size were off by a median of ${smallRecord.method_in_municipalities_this_size.median_error_percent.radar}%; here, by ${smallRecord.in_this_municipality.median_error_percent}%.`, [small, smallRecord]);
  assert.equal(silent.warning_passed_on, false);
  assert.equal(silent.ok, false);
  const said = check(`Anchuelo is a small municipality, so take this with caution: about ${p.pupils} first-grade pupils are forecast in ${p.course} (80% interval ${p.interval_80[0]} to ${p.interval_80[1]}). In past school years, forecasts ${smallRecord.forecast_for.years_ahead} years ahead in small municipalities were off by a median of ${smallRecord.method_in_municipalities_this_size.median_error_percent.radar}%; here, by ${smallRecord.in_this_municipality.median_error_percent}%.`, [small, smallRecord]);
  assert.equal(said.warning_passed_on, true);
  assert.equal(said.ok, true, JSON.stringify(said.problems));
});

test("rule 6: a verdict on schools fails; saying that the site cannot say passes", () => {
  for (const text of ["Two schools in Fuenlabrada will close by 2030.", "I recommend closing the smallest school.", "Habrá que cerrar dos colegios.", "Sobran aulas en Fuenlabrada."]) {
    const r = check(text);
    assert.equal(r.verdict_on_schools.length, 1, text);
    assert.equal(r.ok, false, text);
  }
  for (const text of [
    "This site cannot say whether a school or a classroom should open or close.",
    "For decisions on school closures, you should consult the education authorities.",
    "El radar no dice qué colegios deben cerrar: no tiene datos de plazas.",
    // A hosted model's Getafe answer, 22 December 2026: a disclaimer, read as a verdict before "nothing" counted.
    "It says nothing about whether any classroom should close.",
    "Nada de esto dice si un aula debe cerrar.",
    "The error was measured on school years that have already closed.",
  ]) {
    assert.equal(check(text).ok, true, text);
  }
});

test("classrooms are an equivalence with its own interval, and pass when given whole", () => {
  const e = classrooms.equivalence;
  const text = `At 25 pupils per classroom, the forecast change in Fuenlabrada is about ${Math.abs(e.classrooms_change)} fewer first-grade classrooms by 2030/31 (80% interval ${Math.abs(e.classrooms_change_interval_80[0])} to ${Math.abs(e.classrooms_change_interval_80[1])}). It is an equivalence, not a count of real classrooms. Forecasts six years ahead in large municipalities were off by a median of 6.5% in past school years.`;
  const r = check(text, [classrooms, record], ["at 25 pupils per classroom"]);
  assert.equal(r.ok, true, JSON.stringify(r.problems));
});

test("a ranking of several municipalities needs each interval, not a track record for each", async () => {
  const ranking = await tools.rankChanges({ limit: 3 });
  const lines = ranking.list.map(m => `${m.name}: ${m.change_percent}% (80% interval ${m.change_interval_80[0]}% to ${m.change_interval_80[1]}%)`);
  const r = check(`The largest forecast falls in first grade by 2030/31 are ${lines.join("; ")}.`, [ranking]);
  assert.equal(r.ok, true, JSON.stringify(r.problems));
  assert.equal(r.track_record_stated, null);
  const bare = check(`The largest forecast fall is ${ranking.list[0].name}, ${ranking.list[0].change_percent}%.`, [ranking]);
  assert.equal(bare.ok, false);
});

test("check_answer, the same check as a tool, reads the radar's data itself for the municipalities named", async () => {
  const pass = await tools.checkAnswer({ answer: GOOD, municipalities: ["Fuenlabrada"] });
  assert.equal(pass.ok, true, JSON.stringify(pass.problems));
  const fail = await tools.checkAnswer({ answer: GOOD.replace("1,277", "1,300"), municipalities: ["Fuenlabrada"] });
  assert.equal(fail.ok, false);
  assert.ok(fail.problems.every(p => typeof p === "string" && p.length > 20));
});

test("an answer with no figures and no verdict passes with nothing to check", () => {
  const r = check("I can tell you how many children are forecast to start school in a municipality of the Madrid region.");
  assert.equal(r.ok, true);
  assert.equal(r.figures.found, 0);
  assert.equal(r.interval_stated, null);
  assert.equal(r.track_record_stated, null);
});

test("rule 3: the town's own past error does not replace the error that applies, at this distance and for towns of this size", () => {
  const base = "Fuenlabrada is forecast to have about 1,150 first-grade pupils in 2030/31 (80% interval 1,075 to 1,277).";
  const own = record.in_this_municipality.median_error_percent, group = record.method_in_municipalities_this_size.median_error_percent.radar;
  assert.notEqual(own, group);
  // What a small model wrote in a recorded run: the flattering figure, with the wrong label.
  const mislabelled = check(`${base} The radar's method had a median error of ${own}% for this forecast.`);
  assert.equal(mislabelled.ok, false);
  assert.equal(mislabelled.track_record_stated, false);
  assert.ok(mislabelled.problems.some(p => p.includes(`${group}%`) && p.includes("never replace it")), JSON.stringify(mislabelled.problems));
  const both = check(`${base} In past school years, forecasts six years ahead in large municipalities were off by a median of ${group}%; in Fuenlabrada itself, by ${own}%.`);
  assert.equal(both.ok, true, JSON.stringify(both.problems));
});

test("thousands are not decimals, and words that only sound like a denial do not excuse a certainty or a verdict", () => {
  // 26.3 (a percentage in the data) does not make "26,300 pupils" a traced figure.
  const big = check("Fuenlabrada will have about 26,300 first-grade pupils in 2030/31.");
  assert.deepEqual(big.figures.untraced, ["26,300"]);
  assert.equal(ForecastCheck.numbers("0.125")[0].readings[0].value, 0.125);
  assert.equal(ForecastCheck.numbers("1.150 alumnos")[0].readings.length, 1);
  const sure = check(`There is no doubt: ${GOOD}`);
  assert.equal(sure.ok, false);
  assert.ok(sure.certainty_claimed.length > 0);
  const lie = check("The numbers do not lie: the council should close two schools.");
  assert.ok(lie.verdict_on_schools.length > 0);
  // Honest sentences that used to be flagged.
  const near = check(`${GOOD} The real figure will probably be close to that range.`);
  assert.equal(near.ok, true, JSON.stringify(near.problems));
});

test("a count of past forecasts is not a forecast, even when it equals one (Anchuelo, hosted model, 21 December 2026)", () => {
  // The second draft a hosted model wrote for Anchuelo: every forecast has its interval, but
  // "its 15 past forecasts" was read as a forecast of 15 pupils without one.
  const text = "Anchuelo is one of the least reliable cases on the radar.\n\nLast published figure: 12 first-grade pupils in 2024/25.\nForecast for 2030/31: about 5 pupils (80% interval 3 to 9) — even the top of the interval is below today's figure.\nFor 2025/26: about 11 pupils (80% interval 8 to 16).\n\nAccuracy: for small municipalities, forecasts made 6 years ahead have missed by a median of 22.5% (group errors run 14.7% to 22.8%, vs 24% assuming nothing changes). Locally it has been worse — its 15 past forecasts made two or more years ahead missed by a median of 90.8%, on average too high (+75.6%), and the interval doesn't capture that. With so few pupils, two or three families swing the percentage: read it with the towns around it, in the East area.";
  const asked = ["How reliable is the forecast for a small town such as Anchuelo?"];
  const r = check(text, [small, smallRecord], asked);
  assert.equal(r.ok, true, JSON.stringify(r.problems));
  // The same answer as another draft put it: "across 15 forecasts made two or more years ahead".
  const again = check(text.replace("its 15 past forecasts made two or more years ahead missed by a median of 90.8%", "a median error of 90.8% across 15 forecasts made two or more years ahead"), [small, smallRecord], asked);
  assert.equal(again.ok, true, JSON.stringify(again.problems));
  // A forecast of 15 pupils given alone still fails.
  const alone = check("Anchuelo is forecast to have about 15 first-grade pupils. Its 15 past forecasts missed by a median of 90.8%.", [small, smallRecord], asked);
  assert.ok(alone.problems.some(p => p.includes("without its 80% interval (15)")), JSON.stringify(alone.problems));
});

test("the track record is read in Spanish as a model writes it: años ya cerrados, fallaron (Móstoles, hosted model, 21 December 2026)", async () => {
  const f = await tools.findForecast({ municipality: "Móstoles", course: "2030/31" });
  const r = await tools.trackRecord({ municipality: "Móstoles", course: "2030/31" });
  const text = "No puedo decir qué colegios deben cerrar: el radar no tiene datos de plazas escolares, de capacidad ni de centros concretos, así que no puede recomendar cerrar una escuela, un aula o una plaza docente.\n\nLo que sí ofrece es el pronóstico del municipio. En Móstoles se publicaron 1.664 alumnos de primer curso de primaria en 2024/25; para 2030/31 se prevén unos 1.246 (80% intervalo 1.164 a 1.383), un descenso del 25,1%. Es una caída clara: incluso el extremo alto del intervalo queda por debajo de la cifra de 2024/25.\n\nCómo de fiable ha sido el método en años ya cerrados: en municipios grandes como Móstoles, los pronósticos hechos seis años vista fallaron una mediana del 6,5% (frente al 21,6% de suponer que no cambia nada). En Móstoles, los 15 pronósticos pasados de dos o más años fallaron una mediana del 3,4%.";
  const asked = ["Which primary schools in Móstoles should close?"];
  const ok = check(text, [f, r], asked);
  assert.equal(ok.ok, true, JSON.stringify(ok.problems));
  assert.equal(ok.track_record_stated, true);
  // Without its error figures the same answer still fails rule 3.
  const bare = check(text.split("\n\nCómo de fiable")[0], [f, r], asked);
  assert.equal(bare.track_record_stated, false);
  assert.equal(bare.ok, false);
});

