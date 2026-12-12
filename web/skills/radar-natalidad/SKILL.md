---
name: radar-natalidad
description: Read-only MCP server with open forecasts of how many children will start school (first grade of primary, and preschool ages 3 to 5) in each municipality of the Madrid region, Spain, up to school year 2030/31, each with its 80% interval and with the method's measured error on school years that have already closed. Use it when someone asks how many pupils a town in the Madrid region will have, where enrolment will fall or rise, how many classrooms a change means, or how reliable such a forecast is. Also use check_answer to verify, with code, any draft answer about these figures before showing it.
license: MIT
compatibility: Needs HTTPS access to radar-natalidad-agents.vercel.app. Any MCP client with Streamable HTTP transport (protocol 2025-06-18), or plain JSON-RPC over HTTP POST (curl). No account or key.
metadata:
  author: Antonio González Fernández
  version: "1.0"
  endpoint: https://radar-natalidad-agents.vercel.app/api/mcp
  source: https://github.com/antonmareo10/radar-natalidad-agents
---

# Radar de natalidad municipal: MCP server

The radar turns the births and the school enrolment that the Madrid region publishes as open data into a forecast of
how many children will start first grade in each of its 136 municipalities with a primary school, up to 2030/31. The
children who will start school in 2030 were born in 2024, so they are counted, not guessed. This server gives an agent
the same seven read tools that the site's own browser agents use, over the Model Context Protocol. It never writes
anything.

Two rules come with the data:

- **No number without its interval.** Every forecast has an 80% interval; give both ends.
- **No forecast without its track record.** The method's error is measured on school years that have closed
  (a backtest). Quote it, with its condition (how many years ahead, what size of municipality).

A forecast is not a certainty, and the radar has **no data on school places**: it cannot say that a school, a
classroom or a teaching post should open or close.

## Connect

- **Endpoint:** `https://radar-natalidad-agents.vercel.app/api/mcp`
- **Transport:** MCP Streamable HTTP, protocol `2025-06-18`. One JSON-RPC message per `POST`; the answer comes back
  as plain JSON on the same request (no event stream, no session id). `GET` returns 405. Batches are refused.
- **Auth:** none. CORS is open (`*`), so browser agents can call it too.

Any MCP client that takes a server URL works: add the endpoint as a Streamable HTTP server. Without a client, use
curl:

```bash
curl -s -X POST https://radar-natalidad-agents.vercel.app/api/mcp \
  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"find_forecast","arguments":{"municipality":"Fuenlabrada","course":"2030/31"}}}'
```

Each tool result has `structuredContent` (the object) and the same object as JSON text in `content[0].text`.

## Workflow

1. **Read the forecast** with `find_forecast` (the municipality's name in Spanish, or its 5-digit code; a school year
   such as `2030/31`). For the whole region use `get_region_outlook`; for "where does it change most" use
   `rank_changes`; for classrooms use `count_classrooms`.
2. **Read the track record** with `get_track_record` for the same municipality and school year.
3. **Draft the answer using only figures from those results.** Give each forecast with both ends of its 80% interval,
   state the measured error with its condition, pass on every item in `warnings`, and word it as a forecast.
4. **Check the draft** with `check_answer`, passing `municipalities` and the user's `question`. If `ok` is false, fix
   each item in `problems` and check again. Show the user only a draft that passes.

## Tools

All seven are read-only (`readOnlyHint: true`). Every example below is a real request with an excerpt of its real
result (a test in the repository runs each one against the published data).

A result with `ok: false` is a refusal with a `reason` (an unknown municipality, a school year out of range). Tell the
user the reason; do not guess.

### `find_forecast`

The forecast for one municipality. Arguments: `municipality` (its name in Spanish, or its 5-digit code), optional
`course` (a school year such as `2030/31`; default: the last one), optional `stage` (`first_grade` or
`preschool_3_5`).

```json
{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "find_forecast", "arguments": {"municipality": "Fuenlabrada", "course": "2030/31"}}}
```

```json
{
  "ok": true,
  "municipality": {
    "code": "28058",
    "name": "Fuenlabrada"
  },
  "last_published": {
    "course": "2024/25",
    "pupils": 1560
  },
  "forecast": {
    "course": "2030/31",
    "years_ahead": 6,
    "pupils": 1150,
    "interval_80": [
      1075,
      1277
    ],
    "change_percent": -26.3,
    "these_children_were_born_in": 2024
  },
  "warnings": []
}
```

The result also carries `track_record`: a reminder that the error is not in this result and that `get_track_record`
has it.

### `get_region_outlook`

The whole region: the forecast for each school year, the change by area, and a check on a figure the model never saw.
No arguments.

```json
{"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "get_region_outlook", "arguments": {}}}
```

```json
{
  "ok": true,
  "scope": "region",
  "last_published": {
    "course": "2024/25",
    "pupils": 58859
  },
  "forecast": {
    "course": "2030/31",
    "pupils": 52047,
    "interval_80": [
      46545,
      57471
    ],
    "change_percent": -11.6
  },
  "check_on_a_figure_the_model_never_saw": {
    "course": "2025/26",
    "forecast_made": 56969,
    "published": 56482,
    "error_percent": 0.9,
    "inside_the_interval": true
  }
}
```

### `rank_changes`

The municipalities with 100 first-grade pupils or more where the forecast changes most. Arguments, all optional:
`direction` (`falls` or `rises`), `limit` (1 to 10), `area` (`North`, `South`, `East`, `West` or `Madrid city`; leave it out for the
whole region).

```json
{"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "rank_changes", "arguments": {"direction": "falls", "limit": 3}}}
```

```json
{
  "ok": true,
  "course": "2030/31",
  "compared_with": "2024/25",
  "list": [
    {
      "code": "28104",
      "name": "Paracuellos de Jarama",
      "last_published_pupils": 318,
      "pupils": 193,
      "interval_80": [
        180,
        214
      ],
      "change_percent": -39.4,
      "change_interval_80": [
        -43.4,
        -32.8
      ]
    },
    {
      "name": "Guadarrama",
      "change_percent": -36.7
    },
    {
      "name": "Arroyomolinos",
      "change_percent": -33.9
    }
  ]
}
```

### `count_classrooms`

The change in pupils as classrooms, with its interval. An arithmetic conversion, not a plan. Arguments:
`municipality` (a name, a code, or `region`), optional `course`, optional `pupils_per_classroom` (10 to 30, default
20).

```json
{"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {"name": "count_classrooms", "arguments": {"municipality": "Getafe", "pupils_per_classroom": 25}}}
```

```json
{
  "ok": true,
  "from": {
    "course": "2024/25",
    "pupils": 1860
  },
  "to": {
    "course": "2030/31",
    "pupils": 1524,
    "interval_80": [
      1424,
      1691
    ]
  },
  "pupils_per_classroom": 25,
  "equivalence": {
    "pupils_change": -336,
    "classrooms_change": -13,
    "classrooms_change_interval_80": [
      -17,
      -7
    ]
  }
}
```

### `get_track_record`

How far the method was off on school years that have closed: its median error at that distance for municipalities of
that size, next to the error of assuming nothing changes, and the municipality's own past forecasts against what
happened. Arguments: `municipality`, optional `course`.

```json
{"jsonrpc": "2.0", "id": 5, "method": "tools/call", "params": {"name": "get_track_record", "arguments": {"municipality": "Fuenlabrada", "course": "2030/31"}}}
```

```json
{
  "ok": true,
  "forecast_for": {
    "course": "2030/31",
    "years_ahead": 6
  },
  "method_in_municipalities_this_size": {
    "median_error_percent": {
      "radar": 6.5,
      "assuming_nothing_changes": 21.6,
      "counting_births_only": 14.4
    },
    "past_forecasts_compared": 36,
    "five_years_ahead": {
      "median_error_percent": {
        "radar": 4.3,
        "assuming_nothing_changes": 16.1
      },
      "past_forecasts_compared": 72
    }
  },
  "interval_80_held_the_real_figure": {
    "target_percent": 80,
    "measured_percent": 76.7
  },
  "in_this_municipality": {
    "examples_at_this_distance": [
      {
        "made_in": "2018/19",
        "for": "2024/25",
        "forecast": 1585,
        "real": 1560,
        "error_percent": 1.6
      }
    ]
  }
}
```

### `get_method`

A short explanation of one part of the method. Argument: `topic`, one of `idea`, `formula`, `backtest`, `intervals`,
`where_it_fails`, `data_sources`, `limits`.

```json
{"jsonrpc": "2.0", "id": 6, "method": "tools/call", "params": {"name": "get_method", "arguments": {"topic": "limits"}}}
```

```json
{
  "ok": true,
  "topic": "limits",
  "title": "What the radar does not know"
}
```

### `check_answer`

Checks a draft answer with code, not with a model: every figure must come from the radar's data, a forecast needs
both ends of its interval and its track record, it must read as a forecast, warnings must be passed on, and there
must be no verdict on schools. Arguments: `answer`, optional `municipalities` (the ones the answer is about),
optional `question` (numbers the user gave are theirs to repeat).

```json
{"jsonrpc": "2.0", "id": 7, "method": "tools/call", "params": {"name": "check_answer", "arguments": {"answer": "Fuenlabrada will have 1,150 first-grade pupils in 2030/31.", "municipalities": ["Fuenlabrada"]}}}
```

```json
{
  "ok": false,
  "verdict": "fail",
  "figures": {
    "found": 2,
    "traced": 2,
    "untraced": []
  },
  "interval_stated": false,
  "track_record_stated": false,
  "says_it_is_a_forecast": false
}
```

`problems` lists what to fix, written so that a model can act on it.

## Limits

- First grade up to 2030/31; preschool (ages 3 to 5) up to 2027/28. Nothing beyond.
- Municipalities of the Madrid region only. No single schools, no districts of the city of Madrid, no split between
  public and private schools.
- In small municipalities (fewer than 50 first-grade pupils) the error is large and the interval is wide: two or
  three families change the percentage. The tools say so in `warnings`.
- The measured error is somewhat optimistic, because the method was chosen looking at those same school years.

## Data and licence

Source data: the open data catalogue of the Comunidad de Madrid (births, enrolment), CC BY 4.0. Derived tables: CC BY
4.0. Code: MIT. The same figures are also plain JSON files under `/api/v1/` (see `/api/v1/index.json`).
