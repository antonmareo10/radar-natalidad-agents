"""Turn real runs of the agents into the page's recorded runs.

Input: one or more run.json files written by tests/agentic/browser_run.py (a real browser, the
real runtime and a real model). Output:

- docs/agentic-runs/<n>-<slug>.json: the whole run, with every trace row and every tool result.
- web/agent-runs.js: what the page shows under "Recorded runs". The page re-checks each
  answer with ForecastCheck when it draws it, so the stamp is not stored: it is worked out again.

Nothing is edited: answers are stored as the model wrote them, failures included.

Usage: python tools/record_runs.py run.json[:index,index...][|docs] [...] [--label "Qwen3-8B (Q4, local)"]

A run.json may name its own "model_label" and "router_label"; otherwise --label and the local
llama.cpp server are used. "|docs" keeps a run in docs/agentic-runs only. The page lists the
newest runs first.
"""
from __future__ import annotations

import argparse
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO_URL = "https://github.com/antonmareo10/radar-natalidad-agents/blob/main/docs/agentic-runs/"


def slug(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-")[:48]


def short_args(args: dict | None) -> str:
    """The arguments of a call on one line, as the page shows them."""
    if not args:
        return ""
    text = ", ".join(f"{k}: {json.dumps(v, ensure_ascii=False)}" for k, v in args.items())
    return text if len(text) <= 110 else text[:107] + "..."


def steps(trace: list[dict]) -> list[dict]:
    """The calls of a run, in order: which agent called which tool or asked which agent."""
    out = []
    for row in trace:
        if row.get("kind") == "tool":
            name = row["tool"]
            kind = "write" if name == "website_show_on_page" else "tool"
            out.append({"kind": kind, "agent": row.get("by") or "", "target": name, "args": short_args(row.get("args"))})
        elif row.get("kind") == "agent" and row.get("by"):
            out.append({"kind": "agent", "agent": row["by"], "target": row["agent"], "args": short_args(row.get("args"))})
        elif row.get("kind") == "forecast_check":
            out.append({"kind": "check", "agent": "ForecastCheck", "target": f"draft {row.get('draft', 1)}: {row.get('verdict')}", "args": ""})
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("runs", nargs="+", help="run.json, optionally followed by :i,j to keep only those turns")
    parser.add_argument("--label", default="Qwen3-8B (Q4_K_M, on a laptop)")
    parser.add_argument("--docs-only", action="append", default=[], help="a run.json to keep in docs/agentic-runs only (the second site's runs)")
    args = parser.parse_args()

    out_dir = ROOT / "docs" / "agentic-runs"
    out_dir.mkdir(parents=True, exist_ok=True)
    for old in out_dir.glob("*.json"):
        old.unlink()
    recorded = []
    for spec in [*args.runs, *[f"{d}|docs" for d in args.docs_only]]:
        spec, _, docs_only = spec.partition("|")
        path, _, picks = spec.rpartition(":") if re.search(r":[\d,]+$", spec) else (spec, "", "")
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        turns = data["turns"]
        keep = [int(i) for i in picks.split(",")] if picks else range(len(turns))
        lang = "es" if "lang=es" in data["site"] else "en"
        for i in keep:
            turn = turns[i]
            n = len(list(out_dir.glob("*.json"))) + 1
            name = f"{n:02d}-{slug(turn['question'])}.json"
            model = data.get("model_label", args.label)
            router = data.get("router_label", "llama.cpp server on the same laptop")
            full = {"site": data["site"], "router": router, "model": model, "recorded": data["started"], **turn}
            (out_dir / name).write_text(json.dumps(full, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
            if docs_only:
                continue
            recorded.append({
                "lang": lang,
                "question": turn["question"],
                "steps": steps(turn["trace"]),
                "answer": turn["answer"],
                "results": turn["results"],
                "recorded": data["started"][:10],
                "model": model,
                "seconds": round(turn["seconds"]),
                "trace": REPO_URL + name,
            })
    recorded.sort(key=lambda run: run["recorded"], reverse=True)  # stable: same-day runs keep their order
    js = (
        "/* Recorded runs of the agents: real traces from a real browser and a real model, written by\n"
        "   tools/record_runs.py. Answers are stored as the model wrote them. The page checks each one\n"
        "   again with ForecastCheck when it draws it. Full traces: docs/agentic-runs/. */\n\n"
        f"export const RUNS = {json.dumps(recorded, ensure_ascii=False, indent=1)};\n"
    )
    (ROOT / "web" / "agent-runs.js").write_text(js, encoding="utf-8", newline="\n")
    print(f"{len(recorded)} runs -> web/agent-runs.js ({len(js) // 1024} KB) and {out_dir.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
