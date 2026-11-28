// node tools/render.mjs <webdir> <timeline.json> <outdir> <w> <h> <fps> <t0> <t1> [maxSeconds]
// Renders frames f%05d.jpg for times t0..t1 (frame index = round(t*fps)); resumes (skips existing); stops after maxSeconds.
import { chromium } from "playwright"; import http from "http"; import fs from "fs"; import path from "path";
const [,, webdir, tl, outdir, w, h, fps, t0, t1, maxS = "470"] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
const root = path.resolve(webdir), tlp = path.resolve(tl);
const types = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json", ".ttf": "font/ttf" };
const srv = http.createServer((q, s) => { let u = decodeURIComponent(q.url.split("?")[0]); const p = u === "/timeline.json" ? tlp : path.join(root, u); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { "Content-Type": types[path.extname(p)] || "application/octet-stream" }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise((r) => srv.on("listening", r));
const exe = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const b = await chromium.launch({ executablePath: fs.existsSync(exe) ? exe : undefined });
const pg = await b.newPage({ viewport: { width: +w, height: +h } });
pg.on("pageerror", (e) => console.log("ERR", e.message)); pg.on("console", (m) => console.log("PAGE", m.text()));
await pg.goto(`http://localhost:${srv.address().port}/index.html?w=${w}&h=${h}`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 60000 });
if (await pg.evaluate(() => window.err)) { console.log("page error"); process.exit(1); }
const F = +fps, a = Math.round(+t0 * F), z = Math.round(+t1 * F); const st = Date.now(); let n = 0, done = true;
for (let f = a; f <= z; f++) {
  const fp = path.join(outdir, `f${String(f).padStart(5, "0")}.jpg`);
  if (fs.existsSync(fp)) continue;
  if ((Date.now() - st) / 1000 > +maxS) { done = false; break; }
  const d = await pg.evaluate((t) => window.renderAt(t), f / F);
  fs.writeFileSync(fp, Buffer.from(d.split(",")[1], "base64")); n++;
}
console.log(`${done ? "DONE" : "PARTIAL"} rendered ${n} frames in ${((Date.now() - st) / 1000).toFixed(1)} s (${n ? ((Date.now() - st) / n / 1000).toFixed(3) : 0} s/frame)`);
await b.close(); srv.close();
