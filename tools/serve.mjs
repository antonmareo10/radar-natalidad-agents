// Local stand-in for the static host of web/: the same public paths and headers as vercel.json.
//   node tools/serve.mjs [folder] [port]      (defaults: web 8471)
// - /api/v1/* is the public address of the open data; the files live in open-data/v1/
//   (on Vercel, /api holds only functions, so vercel.json rewrites the path).
// - CORS is open on every file, and pages carry the Content-Security-Policy of vercel.json.
// - /api/mcp runs the same function Vercel runs.
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(process.argv[2] || "web");
const port = Number(process.argv[3] || 8471);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".md": "text/markdown; charset=utf-8", ".hocon": "text/plain; charset=utf-8", ".txt": "text/plain; charset=utf-8" };

let config = {};
try { config = JSON.parse(await readFile(path.join(root, "vercel.json"), "utf8")); } catch {}
const pageCsp = (config.headers || []).find(h => h.source.startsWith("/((?!"))?.headers.find(h => h.key === "Content-Security-Policy")?.value;
const workerCsp = (config.headers || []).find(h => h.source === "/runtime/sandbox-worker.js")?.headers[0].value;
// "/api/v1/:path*" -> "/open-data/v1/:path*"
const rewrites = (config.rewrites || []).map(r => [r.source.replace(/:path\*$/, ""), r.destination.replace(/:path\*$/, "")]);

async function mcp(req, res) {
  const { default: handler } = await import(pathToFileURL(path.join(root, "api", "mcp.js")).href);
  let body = "";
  for await (const chunk of req) body += chunk;
  res.status = code => { res.statusCode = code; return res; };
  res.json = obj => { res.setHeader("Content-Type", "application/json; charset=utf-8"); res.end(JSON.stringify(obj)); };
  req.body = body;
  if (!req.headers["x-forwarded-proto"]) req.headers["x-forwarded-proto"] = "http";
  return handler(req, res);
}

http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/api/mcp") return mcp(req, res).catch(() => res.writeHead(500).end());
  for (const [from, to] of rewrites) if (p.startsWith(from)) { p = to + p.slice(from.length); break; }
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(root, p);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    const headers = { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
    if (p === "/runtime/sandbox-worker.js") { if (workerCsp) headers["Content-Security-Policy"] = workerCsp; }
    else if (pageCsp && !/^\/(bridge\/|api\/|open-data\/)/.test(p)) headers["Content-Security-Policy"] = pageCsp;
    res.writeHead(200, headers).end(body);
  } catch { res.writeHead(404).end("not found"); }
}).listen(port, "127.0.0.1", () => console.log(`serving ${root} on http://127.0.0.1:${port}`));
