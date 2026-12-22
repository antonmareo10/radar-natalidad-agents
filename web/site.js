// Mounts the radar's agents in a side panel of the page. Loaded with
//   <script type="module" src="site.js"></script>
// The runtime (runtime/, the browser runtime of the agentify-website skill, unchanged) boots
// once the page has loaded (after the load event, so the first paint is not delayed), and the
// chat is ready the moment the visitor opens the panel.
// After each answer, code checks it against what the tools returned in this page and prints
// the result under the answer (ForecastCheck in forecast-check.js). No model takes part in
// that check. The same code re-checks the recorded runs shown in the "agents" section.
import { AgentTools } from "./agent-tools.js";
import { ForecastCheck } from "./forecast-check.js";
import { radarData } from "./radar-data.js";
import { RUNS } from "./agent-runs.js";
import { SESSION } from "./site-actions.js";

const TEXT = {
  es: {
    greeting: "Pregúntame cuántos niños empezarán el colegio en cualquier municipio de la Comunidad de Madrid hasta 2030/31, dónde cambia más o cuántas aulas son. Te doy cada previsión con su intervalo del 80 % y con lo que se ha equivocado el método en cursos ya cerrados. Puedo enseñártelo en la página.",
    needs_key: "Para conversar hace falta un modelo de IA; la clave se queda en tu navegador.",
    set_up: "Conéctalo en «AI model settings»",
    no_key_runs: "¿Sin clave? Mira ejecuciones reales grabadas",
    typed: "Tu pregunta ya está escrita en el chat.",
    ready: "Agentes conectados a esta página.",
    failed: "Los agentes no se han podido cargar. La web sigue funcionando sin ellos.",
    loading: "Cargando los agentes…",
    idle: "Los agentes se cargan al abrir este panel.",
    examples: "Preguntas de ejemplo",
    check: "Comprobado por código",
    pass: "aprobado",
    fail: "no aprobado",
    draft2: "2.º borrador",
    draft1: "1.er borrador",
    sentBack: "Devuelto a los agentes con estos motivos. Están escribiendo el segundo borrador.",
    second: "El primer borrador no pasó la comprobación y volvió a los agentes con estos motivos:",
    r_figures: (t, n) => n ? `${t} de ${n} cifras están en los datos leídos` : "sin cifras",
    r_interval: ["previsión con los dos extremos del intervalo", "previsión sin su intervalo"],
    r_record: ["dice el error medido en cursos cerrados", "falta el error medido en cursos cerrados"],
    r_forecast: ["habla de previsión, no de certeza", "lo da como una certeza"],
    r_warning: ["pasa el aviso del municipio", "no pasa el aviso del municipio"],
    r_verdict: ["ningún veredicto sobre colegios", "da un veredicto sobre colegios"],
    untraced: list => `No están en los datos: ${list}. No te fíes de ellas.`,
    how: "Un programa compara cada número de la respuesta con los que devolvieron las herramientas del radar para esta respuesta y con los de tu pregunta. No interviene ningún modelo. No juzga si la explicación es la mejor posible.",
    run_meta: (r) => `Grabada el ${r.recorded} con ${r.model}. ${r.seconds} s de espera real, que aquí no ves.`,
    run_steps: "Lo que hicieron los agentes",
    run_none: "Aún no hay ejecuciones grabadas en esta copia.",
    run_model: r => /hosted/.test(r.model) ? "modelo alojado, sin clave" : "modelo pequeño en un portátil",
    asked: "preguntó a",
    called: "llamó a",
    page: "cambió la página",
    show_trace: "Ver la traza completa",
  },
  en: {
    greeting: "Ask me how many children will start school in any municipality of the Madrid region up to 2030/31, where it changes most, or how many classrooms that is. I give each forecast with its 80% interval and with how far off the method has been in school years that have closed. I can show it on the page.",
    needs_key: "Chatting needs an AI model; your key stays in this browser.",
    set_up: "Connect one in “AI model settings”",
    no_key_runs: "No key? See real recorded runs",
    typed: "Your question is ready in the chat box.",
    ready: "Agents connected to this page.",
    failed: "The agents could not load. The site still works without them.",
    loading: "Loading the agents…",
    idle: "The agents load when you open this panel.",
    examples: "Example questions",
    check: "Checked by code",
    pass: "pass",
    fail: "fail",
    draft2: "2nd draft",
    draft1: "1st draft",
    sentBack: "Sent back to the agents with these reasons. They are writing the second draft.",
    second: "The first draft failed the check and went back to the agents with these reasons:",
    r_figures: (t, n) => n ? `${t} of ${n} figures are in the data that was read` : "no figures",
    r_interval: ["forecast with both ends of its interval", "forecast without its interval"],
    r_record: ["states the error measured on closed years", "error measured on closed years missing"],
    r_forecast: ["worded as a forecast, not a certainty", "stated as a certainty"],
    r_warning: ["passes on the municipality's warning", "does not pass on the municipality's warning"],
    r_verdict: ["no verdict on schools", "gives a verdict on schools"],
    untraced: list => `Not in the data: ${list}. Do not rely on them.`,
    how: "A program compares every number in the answer with those the radar's tools returned for this answer and with those in your question. No model takes part. It does not judge whether the explanation is the best possible one.",
    run_meta: (r) => `Recorded on ${r.recorded} with ${r.model}. ${r.seconds} s of real waiting, cut here.`,
    run_steps: "What the agents did",
    run_none: "This copy has no recorded runs yet.",
    run_model: r => /hosted/.test(r.model) ? "hosted model, no key" : "small model on a laptop",
    asked: "asked",
    called: "called",
    page: "changed the page",
    show_trace: "See the full trace",
  },
};
const lang = () => (typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "es");
const tx = () => TEXT[lang()];

/** The check of one answer, as the rows of its stamp. Shared by the chat and the recorded runs. */
export class Stamp {
  /**
   * :param answer: The answer's text.
   * :param question: The visitor's question (its numbers count as given).
   * :param results: What the tools returned for this answer.
   * :return: The ForecastCheck report, or null for an empty answer.
   */
  static report(answer, question, results) {
    if (!String(answer || "").trim()) return null;
    const tools = new AgentTools(radarData());
    const ledger = ForecastCheck.ledger([...tools.baseResults(), ...results], [question]);
    return ForecastCheck.check(answer, ledger);
  }

  /** The rows that apply to this answer: [passed, text]. */
  static rows(report, t = tx()) {
    const rows = [[report.figures.untraced.length === 0, t.r_figures(report.figures.traced, report.figures.found)]];
    const two = (value, pair) => { if (value !== null) rows.push([value, pair[value ? 0 : 1]]); };
    two(report.interval_stated, t.r_interval);
    two(report.track_record_stated, t.r_record);
    two(report.says_it_is_a_forecast === null && !report.certainty_claimed.length ? null : (report.says_it_is_a_forecast !== false && !report.certainty_claimed.length), t.r_forecast);
    two(report.warning_passed_on, t.r_warning);
    rows.push([report.verdict_on_schools.length === 0, t.r_verdict[report.verdict_on_schools.length ? 1 : 0]]);
    return rows;
  }

  /** The stamp's element: a small report card that opens to say what failed and how it is checked. */
  static element(report) {
    const t = tx();
    const el = document.createElement("details");
    el.className = `sello ${report.ok ? "pasa" : "falla"}`;
    const summary = document.createElement("summary");
    const head = document.createElement("span");
    head.className = "sello-cab";
    head.innerHTML = `<b></b><i></i>`;
    head.querySelector("b").textContent = t.check;
    head.querySelector("i").textContent = (report.ok ? t.pass : t.fail) + (report.second_draft ? ` · ${t.draft2}` : report.first_draft ? ` · ${t.draft1}` : "");
    const list = document.createElement("span");
    list.className = "sello-filas";
    for (const [ok, text] of Stamp.rows(report, t)) {
      const row = document.createElement("span");
      row.className = ok ? "si" : "no";
      row.textContent = `${ok ? "✓" : "✗"} ${text}`;
      list.append(row);
    }
    summary.append(head, list);
    el.append(summary);
    if (report.first_draft) {
      // The first draft is not shown, only why it failed, while the agents write the second.
      const sent = document.createElement("div");
      const p = document.createElement("p");
      p.textContent = t.sentBack;
      sent.append(p);
      el.append(sent);
      el.classList.add("primer-borrador");
      el.open = true;
      return el;
    }
    const body = document.createElement("div");
    if (report.figures.untraced.length) {
      const p = document.createElement("p");
      p.textContent = t.untraced(report.figures.untraced.join(", "));
      body.append(p);
    }
    if (report.second_draft && report.second_draft.first_problems) {
      const p = document.createElement("p");
      p.textContent = `${t.second} ${report.second_draft.first_problems.join(" ")}`;
      body.append(p);
    }
    const how = document.createElement("p");
    how.className = "sello-como";
    how.textContent = t.how;
    body.append(how);
    el.append(body);
    if (!report.ok) el.open = true;
    return el;
  }
}

export class AssistantMount {
  static engine = null;
  static booting = null;
  static setOpen = null;

  /**
   * Wire the buttons that open the panel (any [data-ask]), the example questions (any
   * [data-question]) and the close button. The runtime boots on the first open.
   */
  static wire() {
    const panel = document.querySelector("#assistant");
    const close = document.querySelector("#assistant-close");
    let opener = null;
    const setOpen = open => {
      panel.hidden = !open;
      document.documentElement.classList.toggle("preguntando", open);
      document.querySelectorAll("[data-ask]").forEach(b => b.setAttribute("aria-expanded", String(open)));
      if (open) {
        AssistantMount.start().then(() => { if (!panel.hidden) (document.querySelector("#ns-input") || close).focus({ preventScroll: true }); });
        close.focus({ preventScroll: true });
      } else {
        (opener && opener.isConnected ? opener : document.querySelector(".barra [data-ask]"))?.focus({ preventScroll: true });
      }
    };
    AssistantMount.setOpen = setOpen;
    document.addEventListener("click", e => {
      const q = e.target.closest("[data-question]");
      if (q) {
        opener = q;
        AssistantMount.ask(lang() === "en" && q.dataset.questionEn ? q.dataset.questionEn : q.dataset.question);
        return;
      }
      const b = e.target.closest("[data-ask]");
      if (!b) return;
      e.preventDefault();
      opener = b;
      setOpen(panel.hidden);
    });
    close.addEventListener("click", () => setOpen(false));
    panel.addEventListener("keydown", e => { if (e.key === "Escape" && !document.querySelector("dialog[open]")) setOpen(false); });
    // The page's smooth scrolling (Lenis) must not take the wheel inside the panel.
    panel.setAttribute("data-lenis-prevent", "");
    document.querySelector("#assistant-status").textContent = tx().idle;
    AssistantMount.examples();
    if (/[?&]ask(=|&|$)/.test(location.search)) setOpen(true);
    // Boot the runtime as soon as the page has loaded, not on the first open. The chat and
    // the key field are then in the page (hidden) from the start, so the panel shows them
    // the moment it opens, with no wait.
    if (document.readyState === "complete") AssistantMount.start();
    else window.addEventListener("load", () => AssistantMount.start(), { once: true });
  }

  /** The example questions inside the panel: the ones in the page's "agents" section. */
  static examples() {
    const box = document.querySelector("#assistant-ejemplos");
    if (!box) return;
    const label = document.createElement("span");
    label.textContent = `${tx().examples}:`;
    box.append(label);
    document.querySelectorAll(".ag-preguntas [data-question]").forEach(q => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.question = q.dataset.question;
      b.dataset.questionEn = q.dataset.questionEn || "";
      b.textContent = q.textContent;
      box.append(b);
    });
  }

  /**
   * Boot the runtime once and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static start() {
    if (!AssistantMount.booting) AssistantMount.booting = AssistantMount.boot();
    return AssistantMount.booting;
  }

  /**
   * Tell whether the chat needs the visitor's key before it can answer. This is the same
   * test as the runtime's "API key required" badge in runtime/ui.js.
   */
  static needsKey(engine) {
    return !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo");
  }

  /**
   * An example question from the page: open the panel, type the question in the chat and,
   * when a model is set up, send it. Without a model the question stays typed and the status
   * line points to the recorded runs.
   */
  static async ask(question) {
    const panel = document.querySelector("#assistant");
    if (panel.hidden) AssistantMount.setOpen(true);
    const engine = await AssistantMount.start();
    const input = document.querySelector("#ns-input");
    if (!engine || !input) return;
    input.value = question;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus({ preventScroll: true });
    if (AssistantMount.needsKey(engine)) {
      AssistantMount.status(`${tx().typed} ${tx().needs_key}`, true);
      return;
    }
    document.querySelector("#ns-send")?.click();
  }

  /**
   * Write the status line. Without a key it also links to the model settings, which sit
   * below the chat, and to the recorded runs.
   */
  static status(text, noKey = false) {
    const status = document.querySelector("#assistant-status");
    status.textContent = text;
    if (!noKey) return;
    const setUp = document.createElement("a");
    setUp.href = "#";
    setUp.textContent = `${tx().set_up} ↓`;
    setUp.addEventListener("click", e => {
      e.preventDefault();
      const settings = document.querySelector("#agent-app .ns-settings");
      if (!settings) return;
      settings.open = true;
      settings.scrollIntoView({ block: "start" });
      (settings.querySelector("#ns-connect-otari, #ns-connect-openrouter, #ns-key") || settings).focus({ preventScroll: true });
    });
    status.append(" ", setUp, " · ");
    const link = document.createElement("a");
    link.href = "#ag-runs";
    link.textContent = `${tx().no_key_runs} →`;
    // On a narrow screen the panel covers the page, so close it to show the runs.
    link.addEventListener("click", () => { if (innerWidth < 1180) AssistantMount.setOpen(false); });
    status.append(link);
  }

  static async boot() {
    const status = document.querySelector("#assistant-status");
    status.textContent = tx().loading;
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Load the runtime here, so a missing or broken runtime is reported too.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      const engine = booted.engine;
      AssistantMount.engine = engine;
      AssistantMount.defaultConsent = engine.onConsent;
      engine.onConsent = AssistantMount.consent;
      AssistantMount.checkEveryAnswer(engine, booted.trace);
      const needsKey = AssistantMount.needsKey(engine);
      AssistantMount.status(needsKey ? tx().needs_key : tx().ready, needsKey);
      AssistantMount.greet();
      return engine;
    } catch (error) {
      // The page must keep working without the assistant.
      status.textContent = tx().failed;
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /** Replace the runtime's general first chat message with the greeting. */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) first.textContent = tx().greeting;
  }

  /**
   * Check each answer with code once the turn ends, and show the result under it. The check
   * uses only what the site's tools returned in this page, so it cannot be talked round.
   * An answer that fails goes back to the agents once, with the reasons; the second draft is
   * checked the same way and is the one the visitor reads, with a note that it is a second
   * draft. If that one fails too, it is shown with its failed check.
   */
  static checkEveryAnswer(engine, trace) {
    const run = engine.runTurn.bind(engine);
    engine.runTurn = async (userText, options) => {
      // Only what the tools return for this answer counts: an earlier turn's figures, repeated
      // from memory, are not checked against this question's data.
      const from = SESSION.results.length;
      let result = await run(userText, options);
      try {
        let report = Stamp.report(result?.text || "", userText, SESSION.results.slice(from));
        if (report && !report.ok) {
          trace?.note("forecast_check", { verdict: "fail", draft: 1, figures: report.figures, problems: report.problems });
          // If the second try cannot run (the provider is down, the visitor stopped it), the first
          // draft stays, with its failed check.
          let second = null;
          try { AssistantMount.showFirstDraft(report); } catch (error) { console.error("First draft note failed", error); }
          try {
            second = await run(AssistantMount.repairRequest(report, SESSION.results.slice(from)), { ...options, _turnControl: undefined });
          } catch (error) {
            console.error("Second draft failed", error);
          }
          const again = second ? Stamp.report(second.text || "", userText, SESSION.results.slice(from)) : null;
          if (again) {
            again.second_draft = { first_problems: report.problems };
            result = second;
            report = again;
          }
        }
        if (report) {
          trace?.note("forecast_check", { verdict: report.verdict, draft: report.second_draft ? 2 : 1, figures: report.figures, problems: report.problems });
          AssistantMount.attach(report);
        }
      } catch (error) {
        console.error("Forecast check failed", error);
      }
      return result;
    };
  }

  /**
   * What the agents are told when their answer fails the check: the reasons, as the check
   * wrote them, and, when the track record is what is missing, the exact request to make
   * (the municipality and school year of the forecast that was read).
   */
  static repairRequest(report, results = []) {
    const read = results.findLast(r => r?.municipality?.name && (r.forecast?.course || r.to?.course));
    const missing = report.track_record_stated === false;
    const how = missing && read
      ? `Call track_record_auditor now with the request "${read.municipality.name}, ${read.forecast?.course || read.to.course}" and put its error figure, with its condition, in the answer.`
      : "Make the calls that are missing (track_record_auditor has the measured error of past forecasts).";
    return `Check by code: your last answer did not pass. ${report.problems.join(" ")} ${how} Then write the whole answer again for the visitor, in the visitor's language, keeping the figures that were right. Do not mention this check.`;
  }

  /**
   * Put the stamp under the answer's bubble once the chat has drawn it: the first answer
   * bubble after the visitor's last message.
   */
  /** While the second draft is written: what the code found wrong in the first, in the chat. */
  static showFirstDraft(report) {
    const msgs = document.querySelector("#ns-msgs");
    if (!msgs) return;
    const note = Stamp.element({ ...report, first_draft: true });
    const status = msgs.querySelector(".ns-turn-status");
    if (status) status.before(note); else msgs.append(note);
    note.scrollIntoView?.({ block: "nearest" });
  }

  static attach(report, tries = 0) {
    const all = [...document.querySelectorAll("#ns-msgs .ns-msg")];
    const lastUser = all.map(e => e.classList.contains("user")).lastIndexOf(true);
    const bubble = all.slice(lastUser + 1).find(e => e.classList.contains("bot") && !e.dataset.checked
      && !e.matches(".ns-turn-status, .ns-consent, .ns-linker, .ns-action-window"));
    if (!bubble) {
      if (tries < 60) setTimeout(() => AssistantMount.attach(report, tries + 1), 50);
      return;
    }
    bubble.dataset.checked = report.verdict;
    const stamp = Stamp.element(report);
    bubble.after(stamp);
    // The chat scrolled to the end of the answer before the stamp existed: bring it into view.
    stamp.scrollIntoView?.({ block: "nearest" });
  }

  /** Show the runtime's consent card for another site, focus it, then give focus back. */
  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const title = cards[cards.length - 1]?.querySelector(".ns-consent-title");
    if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
    const decision = await answer;
    if (document.activeElement === document.body || document.activeElement === null) document.querySelector("#ns-input")?.focus();
    return decision;
  }
}

/** The recorded runs in the page's "agents" section: real traces, re-checked here by code. */
export class RecordedRuns {
  static draw() {
    const box = document.querySelector("#ag-runs-lista");
    if (!box) return;
    const t = tx();
    const mine = RUNS.filter(r => r.lang === lang());
    const runs = mine.length ? mine : RUNS;
    if (!runs.length) {
      const p = document.createElement("p");
      p.className = "nota";
      p.textContent = t.run_none;
      box.append(p);
      return;
    }
    runs.forEach((run, i) => box.append(RecordedRuns.card(run, i === 0)));
  }

  static card(run, open) {
    const t = tx();
    const el = document.createElement("details");
    el.className = "run";
    el.open = open;
    const summary = document.createElement("summary");
    summary.textContent = run.question;
    // The same question can be recorded with two models: say which one, before it is opened.
    const model = document.createElement("span");
    model.className = "run-modelo";
    model.textContent = t.run_model(run);
    summary.append(" ", model);
    el.append(summary);

    const steps = document.createElement("ol");
    steps.className = "run-pasos";
    steps.setAttribute("aria-label", t.run_steps);
    for (const s of run.steps) {
      const li = document.createElement("li");
      li.className = s.kind;
      const who = document.createElement("code");
      who.textContent = s.agent;
      const what = document.createElement("code");
      what.textContent = s.target;
      // The code check between two drafts is a step too: it is what sent the answer back.
      if (s.kind === "check") li.append(who, ": ", s.target);
      else li.append(who, ` ${s.kind === "agent" ? t.asked : s.kind === "write" ? t.page + ":" : t.called} `, what);
      if (s.args) {
        const a = document.createElement("span");
        a.textContent = ` ${s.args}`;
        li.append(a);
      }
      steps.append(li);
    }
    el.append(steps);

    const answer = document.createElement("p");
    answer.className = "run-respuesta";
    answer.textContent = run.answer;
    el.append(answer);
    try {
      const report = Stamp.report(run.answer, run.question, run.results);
      if (report && (run.steps || []).some(s => s.kind === "check" && /^draft 2/.test(s.target || ""))) report.second_draft = {};
      if (report) el.append(Stamp.element(report));
    } catch (error) {
      console.error("Recorded run check failed", error);
    }
    const meta = document.createElement("p");
    meta.className = "nota run-meta";
    meta.textContent = t.run_meta(run);
    if (run.trace) {
      const a = document.createElement("a");
      a.href = run.trace;
      a.textContent = t.show_trace;
      meta.append(" ", a);
    }
    el.append(meta);
    return el;
  }
}

// Boot only in a browser. Node tests import this file to check the stamp.
if (typeof window !== "undefined" && document.querySelector("#assistant")) {
  // The recorded runs are re-checked with the radar's data, so load it first.
  radarData().load().then(() => RecordedRuns.draw()).catch(error => console.error("Recorded runs failed", error));
  AssistantMount.wire();
  // For the run recorder (tests/agentic/browser_run.py): what the tools returned in this page.
  window.__radarSession = SESSION;
}
