// The English version of the page (web/en.js): every text of index.html has its English, no
// translation is left over from a text that no longer exists, and the page's scripts still parse.
// No browser and no network: index.html is read with a small tag reader that follows the same
// rules as en.js.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const web = new URL("../../web/", import.meta.url);
const read = name => readFileSync(new URL(name, web), "utf8");

const VOID = new Set(["meta", "link", "br", "img", "input", "hr"]);
const ENTITIES = { nbsp: "\u00a0", amp: "&", lt: "<", gt: ">", quot: '"', rarr: "→", minus: "−", times: "×" };
const decode = s => s.replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (all, e) =>
  e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENTITIES[e] ?? all));
const tidy = s => s.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();

/** Read HTML into a tree of { tag, attrs, kids } nodes and text strings. */
function parse(html) {
  const root = { tag: "#root", attrs: {}, kids: [] };
  const stack = [root];
  const token = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(script|style)\b([^>]*)>[\s\S]*?<\/\1>|<\/([a-z0-9]+)\s*>|<([a-z0-9]+)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/gi;
  let m;
  while ((m = token.exec(html))) {
    const top = stack[stack.length - 1];
    if (m[1]) top.kids.push({ tag: m[1].toLowerCase(), attrs: {}, kids: [] });
    else if (m[3]) {
      const tag = m[3].toLowerCase();
      const at = stack.map(n => n.tag).lastIndexOf(tag);
      if (at > 0) stack.length = at;
    } else if (m[4]) {
      const node = { tag: m[4].toLowerCase(), attrs: {}, kids: [] };
      for (const a of m[5].matchAll(/([^\s=>\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) node.attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? "");
      top.kids.push(node);
      if (!m[6] && !VOID.has(node.tag)) stack.push(node);
    } else if (m[7]) top.kids.push(decode(m[7]));
  }
  return root;
}
const find = (node, tag) => {
  for (const k of node.kids) {
    if (typeof k === "string") continue;
    if (k.tag === tag) return k;
    const inner = find(k, tag);
    if (inner) return inner;
  }
  return null;
};
const all = (node, out = []) => {
  for (const k of node.kids) if (typeof k !== "string") { out.push(k); all(k, out); }
  return out;
};
const textOf = node => node.kids.map(k => (typeof k === "string" ? k : textOf(k))).join("");
// The same key as en.js: the element's text, with each figure the page fills in written as #.
const keyOf = node => node.kids.map(k => (typeof k === "string" ? k : "data-r" in k.attrs ? "#" : keyOf(k))).join("");
const LETTER = /[A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u00ff]/;
const SKIP = new Set(["script", "style", "noscript", "code", "pre"]);

/** The text units of the page that need English, as en.js walks them. */
function units(node, out = []) {
  for (const k of node.kids) {
    if (typeof k === "string" || SKIP.has(k.tag)) continue;
    if (k.tag === "svg") {
      for (const t of k.kids) if (typeof t !== "string" && (t.tag === "title" || t.tag === "desc")) out.push({ key: tidy(textOf(t)), node: t });
      continue;
    }
    if ("data-en" in k.attrs || "data-r" in k.attrs) continue;
    if ((k.attrs.class || "").split(/\s+/).includes("titular")) continue;  // the headline has its own English, word by word
    if (k.kids.some(x => typeof x === "string" && LETTER.test(x))) out.push({ key: tidy(keyOf(k)), node: k });
    else units(k, out);
  }
  return out;
}

function dictionary() {
  const context = { document: undefined };
  vm.createContext(context);
  vm.runInContext(read("en.js") + "\nthis.RADAR_EN = RADAR_EN;", context);
  return context.RADAR_EN;
}

const page = parse(read("index.html"));
const body = find(page, "body");
const EN = dictionary();
const pageUnits = units(body);
const same = key => EN.same.includes(key) || new RegExp(EN.sameLike).test(key);

test("the page's scripts parse", () => {
  for (const name of ["idioma.js", "en.js", "app.js", "movimiento.js"]) {
    assert.doesNotThrow(() => new vm.Script(read(name), { filename: name }), name);
  }
});

test("in Spanish, en.js changes nothing", () => {
  let touched = false;
  const document = { documentElement: { lang: "es" }, get body() { touched = true; return null; }, querySelector() { touched = true; return null; }, getElementById() { touched = true; return null; } };
  const context = vm.createContext({ document });
  vm.runInContext(read("en.js"), context);
  assert.equal(touched, false);
});

test("the tag reader sees the whole page", () => {
  assert.ok(pageUnits.length > 150, `only ${pageUnits.length} texts found`);
  for (const id of ["agentes", "mapa", "region", "metodo", "uso", "reutiliza", "datos", "quien", "assistant"]) {
    assert.ok(all(body).some(n => n.attrs.id === id), `#${id} not found`);
  }
});

test("every text of the page has its English", () => {
  const missing = [...new Set(pageUnits.map(u => u.key).filter(key => !EN.text[key] && !same(key)))];
  assert.deepEqual(missing, []);
});

test("no English is left over from a text the page no longer has", () => {
  const keys = new Set(pageUnits.map(u => u.key));
  assert.deepEqual(Object.keys(EN.text).filter(key => !keys.has(key)), []);
});

test("a translation names only child elements its text has, and keeps every figure", () => {
  for (const { key, node } of pageUnits) {
    const en = EN.text[key];
    if (!en) continue;
    const children = node.kids.filter(k => typeof k !== "string");
    const used = [...en.matchAll(/\{(\d+)(?:\|[^}]*)?\}/g)].map(m => +m[1]);
    for (const i of used) assert.ok(i < children.length, `"${key}": {${i}} but only ${children.length} child elements`);
    // Every child that carries a figure (itself or inside) must survive, unchanged.
    children.forEach((child, i) => {
      const figure = "data-r" in child.attrs || all(child).some(n => "data-r" in n.attrs);
      if (!figure) return;
      assert.ok(en.includes(`{${i}}`), `"${key}": the figure in child ${i} is lost in English`);
    });
    assert.equal(new Set(used).size, used.length, `"${key}": a child element is used twice`);
  }
});

test("every data-en attribute has text", () => {
  const empty = all(body).filter(n => "data-en" in n.attrs && !tidy(n.attrs["data-en"]));
  assert.equal(empty.length, 0);
});

test("labels and placeholders have their English", () => {
  const keep = new Set(["Cerrar · Close", "Read this page in English"]);
  const missing = new Set();
  for (const n of all(body)) {
    for (const a of ["aria-label", "placeholder", "title", "alt"]) {
      const v = n.attrs[a];
      if (v && LETTER.test(v) && !EN.attr[v] && !keep.has(v)) missing.add(v);
    }
  }
  assert.deepEqual([...missing], []);
  const used = new Set(all(body).flatMap(n => ["aria-label", "placeholder", "title", "alt"].map(a => n.attrs[a])));
  assert.deepEqual(Object.keys(EN.attr).filter(v => !used.has(v)), []);
});

test("the English headline keeps one piece per word and marks the last ones", () => {
  assert.ok(EN.headline.length >= 10);
  assert.ok(EN.headlineKey >= 1 && EN.headlineKey < EN.headline.length);
  assert.match(EN.headline.join(" "), /2030/);
  assert.match(EN.headline.join(" ").replace(/\u00a0/g, " "), /4 will be empty\.$/);
});

test("app.js keeps a Spanish and an English text in every T() call it makes with plain strings", () => {
  const app = read("app.js");
  assert.match(app, /const T = \(es, en\) => \(EN \? en : es\);/);
  for (const m of app.matchAll(/\bT\("((?:[^"\\]|\\.)*)",\s*"((?:[^"\\]|\\.)*)"\)/g)) {
    assert.ok(m[1].trim() && m[2].trim(), `empty text in ${m[0]}`);
  }
});
