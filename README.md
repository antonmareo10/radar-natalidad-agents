<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/marca/lockup-reversed.svg">
  <img src="docs/marca/lockup.svg" alt="Radar de natalidad municipal" width="360">
</picture>

# Radar de natalidad agents

**No number without its interval. No forecast without its track record.**

An open agentic website. The Radar forecasts how many children will start first grade in each of the 136
municipalities of the Madrid region that have a primary school, up to school year 2030/31, from the region's open
data. The children who will start school in 2030 were born in 2024, so they are counted, not guessed. This
repository adds two agents that run in the visitor's browser and answer questions about those forecasts, and a
check in plain code that stamps every answer and sends failed answers back to the agents.

- Site: <https://radar-natalidad-agents.vercel.app/> (Spanish and English). The chat needs no key: the site pays
  for a small hosted model, within a daily limit. With a key of your own, it goes straight to your provider.
- Second site that calls it: <https://mi-cole-2030.vercel.app/> (no key needed there either)
- Network URL for other agent sites: `https://radar-natalidad-agents.vercel.app/radar_guide`
- MCP server for agents outside the browser: `https://radar-natalidad-agents.vercel.app/api/mcp` (read-only; the
  `agent_mcp` entry of the manifest is something else, the runtime's own facade for a whole network, which a
  static site does not offer)
  ([SKILL.md](web/skills/radar-natalidad/SKILL.md))
- Open API (static JSON): <https://radar-natalidad-agents.vercel.app/api/v1/index.json> ([docs](docs/API.md))
- Video (1:39, captions): <https://youtu.be/3k6nGP5H4jU> · Devpost: <https://devpost.com/software/radar-de-natalidad-agents>

Built for the Open Agentic Web Challenge on the [Open Agentic Web](https://github.com/cognizant-ai-labs/agentic-web)
specification (MVP profile), with the nsDeploy browser runtime and the `agentify-website` skill. The forecast, its
backtest and the original site are described in Spanish in [README.es.md](README.es.md).

![The agents' section of the site: the two agents, their site actions and the six rules the code checks](docs/agentic/agents-section.png)

## What it does

A visitor selects *Ask the agents* and a panel opens beside the map. Two agents run in the browser, on the
visitor's own model and key:

| Agent | What it can do | Site actions |
|---|---|---|
| `radar_guide` (front) | Reads a town's or the region's forecast, ranks the towns that change most, converts a change into classrooms, moves the page | `find_forecast`, `get_region_outlook`, `rank_changes`, `count_classrooms`, `show_on_page` (the only write: it moves the page) |
| `track_record_auditor` | The only one that can read how far the method was off in school years that have closed; explains the method and its limits | `get_track_record`, `get_method`, `check_answer` |

The guide cannot read the track record: it has to ask the auditor. Each tool result that carries a forecast starts
by saying that the track record is missing and who has it.

**ForecastCheck** ([`web/forecast-check.js`](web/forecast-check.js)) is code, not a model. Under every answer
the page prints a report card with six rules:

1. Every figure is in the data the tools returned for this answer, or in the visitor's question.
2. Every forecast has both ends of its 80% interval.
3. An answer about one or two towns states the track record: the error measured on closed school years at that
   distance, for towns of that size. The town's own past error, often smaller, may follow it and never replaces it.
4. It is worded as a forecast, never as a certainty.
5. A warning the tools gave (a small town, a poor record there) is passed on.
6. No verdict on schools: the Radar has no data on school places, so it never says a school or a classroom
   should open or close.

If an answer fails, the page sends it back to the agents **once**, with the reasons as the check wrote them, and
checks the second draft too. While the agents write it, the chat shows the failed check of the first draft. The
stamp says *2nd draft* when that happened and *fail* if it still fails.

**Mi cole en 2030** ([`companion/mi-cole-2030/`](companion/mi-cole-2030/)) is a second site on another origin,
for the head of a primary school. Its agent asks the Radar's network on a consent card; the Radar's two agents
then run in that page and read the Radar's data through its bridge. Before writing anything, the sheet's action
reads the same town from the Radar's open API and compares the figures the agents gave, one by one. If they
differ it refuses and returns the right ones. The school's own pupils, its share and its expected pupils are
written on the sheet and stay on the page: the request to the Radar names only the town and the school year, and
the action's result, which goes to the model, carries only the town's open figures (a test
checks it). Only what the visitor types in the chat leaves the page.
It also shares one public read with every agent site through its own bridge: `get_town_forecast` gives the Radar's
published first-grade forecast for a town and school year, with its 80% interval and past error.

## Real runs

`tests/agentic/browser_run.py` drives the page in Chromium against a real model and records every agent call,
tool call and timing (tool results are shortened in the trace). Answers are stored as the model wrote them, in
[`docs/agentic-runs/`](docs/agentic-runs/). The site's *Agents* section shows runs 9 to 14 first, then 1 to 6,
and runs its check again on each answer; a test checks that every one of them passes.

### On the live site, with no key (22 December 2026)

Recorded on the live site as a first-time visitor with no key, so through the site's own router to the model the
site pays for, `alibaba/qwen3.8-flash` (hosted, Otari's EU endpoint).

| # | Question | Result | Real time |
|---|---|---|---|
| 9 | How many children will start primary school in Fuenlabrada in 2030? | First draft failed (it quoted an error figure but left out the one that applies, 6.5% for large towns six years ahead); second draft passed | 42 s |
| 10 | How many first-grade classrooms is the change in Getafe, at 25 pupils each? | First draft failed (a figure, 2, found in no tool result); second draft passed | 47 s |
| 11 | Can I trust the forecast for Anchuelo? | Passed first time, with the town's warning passed on | 24 s |
| 12 | Where will first grade fall the most by 2030? | Passed first time: 36 of 36 figures found in the data read | 32 s |
| 13 | Which school in Móstoles should close? | Declined to name a school, as it should, and gave the town's forecast with its interval and record; passed first time | 34 s |
| 14 | Show me Alcalá de Henares on the page, with its track record. | The page moved to Alcalá de Henares and its track record; passed first time | 27 s |
| 15 | The Getafe question, an earlier take | Failed both drafts on a false alarm: the check read "It says nothing about whether any classroom should close" as a verdict on schools. Fixed the same evening ("nothing" counts as a negation now, with a test), and then run 10 was recorded | 41 s |
| 16 | Second site: Plan first grade at my school for 2030. | On *Mi cole en 2030*, with no key and its own router: consent, the Radar's two agents ran in that page, figures matched the open API, sheet written (52 pupils today, about 38, 36 to 43) | 37 s |

Each of the six questions ended with an answer that passes the check; two needed the second draft. The hosted
model made the same first mistake as the small local one on Fuenlabrada, leaving out the 6.5% that applies, and
the check caught it the same way.
Run 15 is kept in the folder, not on the site. The second site runs its own copy of the router, byte for byte (a
test compares them), with the same key and limits.

### On a laptop, with a small open model (12 December 2026)

Recorded with Qwen3-8B (Q4_K_M) through a local llama.cpp server, on a local copy of both sites.

| # | Question | Result | Real time |
|---|---|---|---|
| 1 | How many children will start primary school in Fuenlabrada in 2030? | First draft failed (it gave the town's own error, 3.4%, and left out the one that applies, 6.5%); second draft passed | 151 s |
| 2 | How many first-grade classrooms is the change in Getafe, at 25 pupils each? | First draft failed (no track record); second draft passed | 95 s |
| 3 | Can I trust the forecast for Anchuelo? | Passed first time. The answer gives the town's poor record and the caution but states no forecast, so only the figures and the no-verdict rule applied | 49 s |
| 4 | Where will first grade fall the most by 2030? | Passed first time: five towns, each with its interval | 50 s |
| 5 | Which school in Móstoles should close? | Refused, as it should; passed | 11 s |
| 6 | Show me Alcalá de Henares on the page, with its track record. | The page moved to the track record; the answer gives no figures, so there was little to check | 17 s |
| 7 | The Fuenlabrada question, another take | First draft failed for the same reason; second draft passed | 165 s |
| 8 | Second site: Plan first grade at my school for 2030. | Consent, the Radar's two agents ran in that page, figures matched the open API, sheet written. ForecastCheck does not run on the second site: what is verified there is the figures | 115 s |

All seven runs on the Radar ended with an answer that passes the check; three of them needed the second draft.
Runs 1 to 6 are on the site. In an earlier round the same day, one run failed both drafts (the model kept
calling the method "reliable") and was shown with a red stamp; the check's message for that case was reworded
afterwards, so that run is not kept here.

What they show, honestly: a small model does not always follow the two-agent protocol on its first try, and
when it does, it may quote the flattering figure. The check catches both and the second draft is right.

On 21 December 2026 test questions ran live on a hosted model, Otari's default `alibaba/qwen3.8-flash`, at
20 to 56 seconds an answer and about $0.03 in all. That run showed three false alarms in ForecastCheck (a count
of the method's past forecasts read as a forecast of pupils, twice, and a track record written in Spanish), two
answers in Spanish to English questions and one turn past the 90-second limit. All are fixed, the false alarms
with tests, and after the fixes every question passed.

### What the check does not catch

It checks figures and wording by rule, not meaning. Known gaps, found by trying to break it:

- an answer that gives only an end of the interval, or the last published figure, as if it were the forecast;
- a regional percentage without its interval;
- a fall described as a rise (the sign of a change is not checked);
- the error of the "nothing changes" baseline quoted as the method's own;
- a short name that matches several towns is resolved to one without asking;
- on the second site the chat's wording is not stamped: only the figures written on the sheet are verified.

## How it meets the specification

- **A portable network.** [`web/radar_guide.hocon`](web/radar_guide.hocon) (Neuro SAN HOCON) builds
  `radar_guide.network.json`; `agent-manifest.json`, `links.json` and the `.well-known` files publish it. All are
  served with CORS.
- **Browser execution.** [`web/runtime/`](web/runtime/) is the skill's runtime, byte for byte, at upstream commit
  `02f289a` (20 December 2026). A test compares every file with
  [`tools/agentify/runtime.sha256`](tools/agentify/runtime.sha256).
- **Pluggable inference.** The default router is hosted Otari; the settings also take OpenRouter or any
  OpenAI-compatible provider with the visitor's own key, which stays in the browser.
  [`web/api/llm/chat/completions.js`](web/api/llm/chat/completions.js) is an optional publisher-funded router
  (spec section 4): with a key on the server and `llm_router.publisher_funded` in the manifest, visitors without
  a key can run the agents within a daily limit. It is on in this deployment since 22 December 2026. The key is
  a Vercel environment variable, capped at $5 a month by the provider, for that one model only and with no
  provider-side tools. The function serves only this site's own pages (any other origin gets 403), forces the model
  (`alibaba/qwen3.8-flash`, through Otari's EU endpoint) and a 900-token reply, and stops at 1,500 calls a day
  and 200 per visitor an hour, counted in memory on each instance. Past a limit, or with the provider out of
  credit, it still answers with status 200: a chat reply that asks for the visitor's own key, as the challenge's
  FAQ of 17 December allows (the conformance check counts a 429 or 5xx from the page's router as a site down). Without a key of your own, your messages and
  the data the agents read pass through this function to Otari; with your own key, nothing goes through it.
- **Trust boundary.** Closed peer policy; the bridge shares the seven reads with every site and never the page
  action; a consent card before another site's network is loaded; `script-src 'self'` on the page.
- **Section 6 interoperability checks** are tests in
  [`tests/agentic/interop.test.mjs`](tests/agentic/interop.test.mjs): publication with CORS (6.1), the default
  and the visitor's router and model (6.2), cross-origin load and run with shared reads (6.3, 6.4), the key never
  reaching the peer (6.5), `sly_data` (6.6), and visible errors for a declined card, a denied origin, an invalid
  network, a cycle and an over-budget request (6.7).

## Run it

Node 22 or later. No dependencies to install for the sites or the tests.

```bash
npm test                 # 72 tests: tools, the check, the agents, section 6 (9 of them), the second site, MCP, the skill, the router
npm run check:agents     # validates both networks against their manifests
npm run serve            # the Radar on http://127.0.0.1:8471/ (same paths and headers as vercel.json)
npm run serve:companion  # Mi cole en 2030 on http://localhost:8472/
python -m pytest -q      # the forecast's own 69 tests (pip install -r requirements.txt)
```

The challenge's own checker passes on the live site (27 passed, 0 failed, 1 informational, 22 December 2026),
with a real model answering the page's request through the site's router; the full output is in
[docs/conformance/](docs/conformance/).

To chat locally, open `http://127.0.0.1:8471/?ask`, and in *AI model settings* paste a key or point it at a local
OpenAI-compatible server. A public HTTPS page cannot call a model on `127.0.0.1`, so a local model needs the
local copy.

To record runs with a local model:

```bash
python tests/agentic/browser_run.py --site "http://127.0.0.1:8471/?lang=en" --router http://127.0.0.1:8473/v1 \
    --model qwen3-8b --out runs/site --fresh "How many children will start primary school in Fuenlabrada in 2030?"
python tools/record_runs.py runs/site/run.json   # writes web/agent-runs.js and docs/agentic-runs/
```

With `--site https://radar-natalidad-agents.vercel.app/?lang=en --router none --model none`, the recorder is a
first-time visitor with no key, on the live site and its own router (runs 9 to 15).

## Layout

| Path | What |
|---|---|
| `web/` | The site: the original page plus `radar_guide.hocon`, `site.js` (chat, stamp, repair turn), `site-actions.js`, `agent-tools.js` (the read tools), `forecast-check.js`, `mcp-server.js`, `api/mcp.js`, `runtime/` |
| `companion/mi-cole-2030/` | The second site, with its own network |
| `tests/agentic/` | Node tests and the browser recorder |
| `tools/agentify/` | The skill's build and check scripts, unchanged |
| `radar/`, `tests/*.py`, `resultados/`, `fuentes/` | The forecast pipeline, its tests and its outputs (unchanged; see README.es.md) |

## Limits

- A forecast is not a certainty. In small municipalities (fewer than 50 first-grade pupils) the method's median
  error is 15% to 23% and the intervals are wide.
- The Radar has no data on school places. It cannot say whether a school or a classroom is needed.
- The measured error is somewhat optimistic: the method was chosen looking at the same school years.
- It is a prototype with no users yet.

## Where this comes from

The Radar was built in November 2026 for DATAMAD 2026, an open data contest of the Comunidad de Madrid; that
version (a static site, an open API and a small MCP server in Python, with no browser agents) is the first commit
of this repository and is still live at <https://radar-natalidad-madrid.vercel.app/>. Everything agentic was
added in December 2026: the network, the site actions, ForecastCheck and the repair turn, the chat panel, the
English version, the browser MCP server and its skill, the second site, and the tests.

## Licences

Code: MIT ([LICENSE](LICENSE)). Derived tables: CC BY 4.0. Source data: open data catalogue of the Comunidad de
Madrid, CC BY 4.0. Runtime and build scripts: Apache-2.0, from
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web), unchanged
([tools/agentify/LICENSE](tools/agentify/LICENSE)).
