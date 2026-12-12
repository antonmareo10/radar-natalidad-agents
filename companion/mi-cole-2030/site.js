// Mounts the assistant inside the page. The runtime (runtime/) is the browser runtime of the
// agentify-website skill, copied unchanged.
const TEXT = {
  es: {
    greeting: "Escribe arriba tu municipio y los alumnos de primero de tu colegio. Con tu permiso, pregunto al Radar de natalidad (otro sitio, con sus propios agentes) la previsión del municipio, la compruebo con sus datos abiertos y relleno la hoja. Los números de tu colegio no salen de esta página hacia el radar.",
    needs_key: "Para conversar hace falta un modelo de IA: conéctalo en «AI model settings», bajo el chat. La clave se queda en tu navegador.",
    typed: "Tu pregunta ya está escrita en el chat.",
    ready: "Asistente conectado a esta página.",
    failed: "El asistente no se ha podido cargar.",
  },
  en: {
    greeting: "Write your town and your school's first-grade pupils above. With your permission I ask the Radar de natalidad (another site, with its own agents) for the town's forecast, check it against its open data and fill in the sheet. Your school's numbers do not leave this page for the radar.",
    needs_key: "Chatting needs an AI model: connect one in “AI model settings”, below the chat. Your key stays in this browser.",
    typed: "Your question is ready in the chat box.",
    ready: "Assistant connected to this page.",
    failed: "The assistant could not load.",
  },
};
const tx = () => TEXT[document.documentElement.lang === "en" ? "en" : "es"];

export class AssistantMount {
  static engine = null;

  static needsKey(engine) {
    // The same test as the runtime's "API key required" badge in runtime/ui.js.
    return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
  }

  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", { originUrl: siteBase, sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href });
      AssistantMount.engine = booted.engine;
      document.addEventListener("click", e => {
        const q = e.target.closest("[data-question]");
        if (q) AssistantMount.ask(q.textContent.trim());
      });
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      const needsKey = AssistantMount.needsKey(booted.engine);
      status.textContent = needsKey ? tx().needs_key : tx().ready;
      const first = document.querySelector("#ns-msgs .ns-msg.bot");
      if (first) first.textContent = tx().greeting;
      return booted.engine;
    } catch (error) {
      status.textContent = tx().failed;
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * An example question from the page: type it in the chat and, when a model is set up, send
   * it. Without a model the question stays typed.
   */
  static ask(question) {
    const engine = AssistantMount.engine;
    const input = document.querySelector("#ns-input");
    if (!engine || !input) return;
    input.value = question;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus({ preventScroll: true });
    if (AssistantMount.needsKey(engine)) {
      document.querySelector("#assistant-status").textContent = `${tx().typed} ${tx().needs_key}`;
      return;
    }
    document.querySelector("#ns-send")?.click();
  }

  /** The runtime's consent card for the radar: name it for screen readers and focus it. */
  static async consent(info) {
    const answer = AssistantMount.defaultConsent(info);
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (title) {
      card.setAttribute("role", "group");
      card.setAttribute("aria-label", title.textContent);
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
    const decision = await answer;
    if (document.activeElement === document.body || document.activeElement === null) document.querySelector("#ns-input")?.focus();
    return decision;
  }
}

if (typeof window !== "undefined") await AssistantMount.start();
