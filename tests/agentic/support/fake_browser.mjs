// Just enough of a browser for the site's modules (site-actions.js, site.js) to load under
// Node. The tests check what the agent actions return and what they ask the page to do; the
// headless browser checks in tests/agentic/browser_*.py cover the page itself.
// fetch reads the site's files from disk for file:// URLs.
import { readFile } from "node:fs/promises";

/** A file:// fetch for the site's own files; any other URL goes to `fallback`. */
export function diskFetch(fallback = null) {
  return async (input, init) => {
    const url = new URL(String(input));
    // The host's one rewrite (vercel.json): the open data is published under /api/v1/.
    url.pathname = url.pathname.replace("/api/v1/", "/open-data/v1/");
    if (url.protocol === "file:") {
      try {
        const body = await readFile(url);
        const type = url.pathname.endsWith(".json") ? "application/json" : url.pathname.endsWith(".html") ? "text/html" : "application/octet-stream";
        return new Response(body, { status: 200, headers: { "Content-Type": type } });
      } catch {
        return new Response("Not found", { status: 404 });
      }
    }
    if (fallback) return fallback(input, init);
    throw new Error(`No network in tests: ${url.href}`);
  };
}

/**
 * Install the stand-ins as globals, before the site's modules are imported.
 *
 * :return: The calls the page object received, so a test can check what an action asked for.
 */
export function installFakeBrowser({ lang = "en", href = "http://localhost:8471/" } = {}) {
  const store = () => {
    const m = new Map();
    return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  };
  const loc = new URL(href);
  globalThis.localStorage = store();
  globalThis.sessionStorage = store();
  Object.defineProperty(globalThis, "navigator", { value: { language: lang }, configurable: true });
  globalThis.location = {
    get href() { return loc.href; },
    get hash() { return loc.hash; },
    set hash(v) { loc.hash = v; },
    get search() { return loc.search; },
    get origin() { return loc.origin; },
    get pathname() { return loc.pathname; },
  };
  globalThis.fetch = diskFetch();
  return { location: globalThis.location };
}
