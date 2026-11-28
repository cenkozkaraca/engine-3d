// node tools/shots.mjs <webdir> <timeline> <outdir> <w> <h> <t1,t2,...>
import { chromium } from "playwright"; import http from "http"; import fs from "fs"; import path from "path";
const [,, webdir, tl, outdir, w, h, list] = process.argv; fs.mkdirSync(outdir, { recursive: true });
const root = path.resolve(webdir), tlp = path.resolve(tl); const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".ttf": "font/ttf" };
const srv = http.createServer((q, s) => { let u = decodeURIComponent(q.url.split("?")[0]); const p = u === "/timeline.json" ? tlp : path.join(root, u); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { "Content-Type": types[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise((r) => srv.on("listening", r));
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome" });
const pg = await b.newPage({ viewport: { width: +w, height: +h } }); pg.on("pageerror", (e) => console.log("ERR", e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html?w=${w}&h=${h}`); await pg.waitForFunction(() => window.ready || window.err);
const ts = list.split(",").map(Number);
for (const [i, t] of ts.entries()) { const d = await pg.evaluate((t) => window.renderAt(t), t); fs.writeFileSync(path.join(outdir, `s${String(i).padStart(2, "0")}_${t.toFixed(2)}.jpg`), Buffer.from(d.split(",")[1], "base64")); }
await b.close(); srv.close(); console.log("ok", ts.length);
