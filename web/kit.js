// Kids 2D kit v1 ("Pıtır & Friends" / Sunny Valley). Flat pastel shapes on canvas, driven by a timeline JSON.
// World coords: x in [-1, 1] (spread by layout.xs), y = design px ABOVE the ground line (scaled by layout.k).
// The same timeline renders any aspect: landscape 1920x1080 or portrait 1080x1920 (elements may give px: portrait x).
export const PAL = {
  yellow: "#FFD966", sky: "#6EC6FF", leaf: "#7BD389", coral: "#FF8A80", cream: "#FFF8E7",
  red: "#F25C5C", orange: "#FF9F43", yel: "#FFD23F", green: "#4CBF6B", blue: "#3D9BE9", purple: "#9B6BE0",
  ink: "#4A3B4F", brown: "#B9825A", white: "#FFFFFF",
};
export const COLOR = { red: PAL.red, orange: PAL.orange, yellow: PAL.yel, green: PAL.green, blue: PAL.blue, purple: PAL.purple };
const RB = [PAL.red, PAL.orange, PAL.yel, PAL.green, PAL.blue, PAL.purple];
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const backOut = (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const shade = (c, k) => { const n = parseInt(c.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, "0"); return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`; };
// pop-in / pop-out scale for an element living [t0, t1]
const life = (t, t0, t1, din = 0.45, dout = 0.35) => { if (t < t0 || t > t1) return 0; const a = clamp((t - t0) / din), b = clamp((t1 - t) / dout); return Math.min(backOut(a), easeOut(b)); };

let G, W, H, L; // ctx, size, layout
export function setup(ctx, w, h) {
  G = ctx; W = w; H = h;
  const port = h > w;
  L = port ? { port, k: 1.45, xs: 420, gy: h * 0.76, cx: w / 2 } : { port, k: 1.25, xs: 780, gy: h * 0.86, cx: w / 2 };
  return L;
}
const X = (o) => L.cx + ((L.port && o.px !== undefined) ? o.px : o.x) * L.xs;
const Y = (y) => L.gy - y * L.k;
const YO = (o) => Y((L.port && o.py !== undefined) ? o.py : (o.y || 0));

// ---------------- primitives ----------------
const circ = (x, y, r, fill, stroke, lw = 4) => { G.beginPath(); G.arc(x, y, Math.max(0.1, r), 0, TAU); if (fill) { G.fillStyle = fill; G.fill(); } if (stroke) { G.lineWidth = lw; G.strokeStyle = stroke; G.stroke(); } };
const ell = (x, y, rx, ry, rot, fill, stroke, lw = 4) => { G.beginPath(); G.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); if (fill) { G.fillStyle = fill; G.fill(); } if (stroke) { G.lineWidth = lw; G.strokeStyle = stroke; G.stroke(); } };
const rrect = (x, y, w, h, r, fill) => { G.beginPath(); G.roundRect(x, y, w, h, r); G.fillStyle = fill; G.fill(); };
const star = (x, y, r, fill, rot = 0, pts = 5, inner = 0.5) => { G.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = rot + (i * Math.PI) / pts - Math.PI / 2, rr = i % 2 ? r * inner : r; G.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } G.closePath(); G.fillStyle = fill; G.fill(); };
const heart = (x, y, s, fill) => { G.save(); G.translate(x, y); G.scale(s / 30, s / 30); G.beginPath(); G.moveTo(0, 10); G.bezierCurveTo(-30, -12, -12, -34, 0, -16); G.bezierCurveTo(12, -34, 30, -12, 0, 10); G.fillStyle = fill; G.fill(); G.restore(); };
const eye = (x, y, r, blink, look = [0, 0]) => {
  if (blink > 0.5) { G.lineWidth = r * 0.5; G.lineCap = "round"; G.strokeStyle = PAL.ink; G.beginPath(); G.arc(x, y - r * 0.2, r * 0.9, 0.15 * Math.PI, 0.85 * Math.PI); G.stroke(); return; }
  ell(x + look[0] * r * 0.25, y + look[1] * r * 0.25, r * 0.82, r * 1.05, 0, PAL.ink);
  circ(x + look[0] * r * 0.25 - r * 0.28, y + look[1] * r * 0.25 - r * 0.38, r * 0.3, "#fff");
};
const smile = (x, y, w, open, col = PAL.ink) => {
  if (open > 0.05) { G.beginPath(); G.ellipse(x, y + w * 0.12, w * 0.55, w * (0.25 + 0.45 * open), 0, 0, Math.PI); G.closePath(); G.fillStyle = "#8C3B4A"; G.fill(); G.save(); G.clip(); ell(x, y + w * (0.35 + 0.45 * open), w * 0.35, w * 0.25, 0, "#FF8FA0"); G.restore(); return; }
  G.lineWidth = Math.max(3, w * 0.16); G.lineCap = "round"; G.strokeStyle = col; G.beginPath(); G.arc(x, y - w * 0.2, w * 0.5, 0.2 * Math.PI, 0.8 * Math.PI); G.stroke();
};
const frown = (x, y, w) => { G.lineWidth = Math.max(3, w * 0.16); G.lineCap = "round"; G.strokeStyle = PAL.ink; G.beginPath(); G.arc(x, y + w * 0.45, w * 0.45, 1.25 * Math.PI, 1.75 * Math.PI); G.stroke(); };
const blinkAt = (t, seed) => { const p = 3.1 + hash(seed) * 1.6, ph = (t + hash(seed + 3) * p) % p; return ph < 0.13 ? 1 : 0; };

// ---------------- props (drawn centered at 0,0, size ~ r) ----------------
export const PROPS = {
  apple(r) { ell(0, 4, r * 0.98, r * 0.9, 0, PAL.red); ell(-r * 0.35, -r * 0.3, r * 0.22, r * 0.14, -0.6, "#FF9A9A"); G.lineWidth = r * 0.1; G.lineCap = "round"; G.strokeStyle = "#7A4E2D"; G.beginPath(); G.moveTo(0, -r * 0.75); G.quadraticCurveTo(r * 0.05, -r * 1.05, r * 0.15, -r * 1.15); G.stroke(); ell(r * 0.38, -r * 0.95, r * 0.32, r * 0.15, -0.5, PAL.green); },
  carrot(r) { G.beginPath(); G.moveTo(-r * 0.5, -r * 0.6); G.quadraticCurveTo(0, -r * 0.85, r * 0.5, -r * 0.6); G.quadraticCurveTo(r * 0.2, r * 0.6, 0, r * 1.1); G.quadraticCurveTo(-r * 0.2, r * 0.6, -r * 0.5, -r * 0.6); G.fillStyle = PAL.orange; G.fill();
    G.strokeStyle = shade(PAL.orange, 0.82); G.lineWidth = r * 0.07; G.lineCap = "round"; for (const [a, b] of [[-0.2, -0.2], [0.15, 0.15], [-0.1, 0.5]]) { G.beginPath(); G.moveTo(a * r - r * 0.12, b * r); G.lineTo(a * r + r * 0.12, b * r); G.stroke(); }
    for (const a of [-0.5, 0, 0.5]) { G.save(); G.translate(0, -r * 0.7); G.rotate(a); ell(0, -r * 0.35, r * 0.13, r * 0.38, 0, PAL.green); G.restore(); } },
  banana(r) { G.beginPath(); G.moveTo(-r * 0.95, -r * 0.35); G.quadraticCurveTo(-r * 0.2, r * 0.9, r * 0.95, -r * 0.4); G.quadraticCurveTo(r * 0.75, -r * 0.1, r * 0.7, -r * 0.2); G.quadraticCurveTo(-r * 0.1, r * 0.4, -r * 0.75, -r * 0.45); G.closePath(); G.fillStyle = PAL.yel; G.fill();
    G.beginPath(); G.moveTo(-r * 0.75, -r * 0.2); G.quadraticCurveTo(-r * 0.1, r * 0.45, r * 0.75, -r * 0.2); G.lineWidth = r * 0.06; G.strokeStyle = "#F0B92B"; G.stroke(); circ(-r * 0.88, -r * 0.4, r * 0.08, "#7A4E2D"); circ(r * 0.92, -r * 0.42, r * 0.07, "#7A4E2D"); },
  balloon(r, t) { const sw = Math.sin((t || 0) * 2) * r * 0.15; G.lineWidth = 3; G.strokeStyle = "#8A8FA8"; G.beginPath(); G.moveTo(0, r * 1.1); G.bezierCurveTo(sw, r * 1.5, -sw, r * 1.9, sw * 0.5, r * 2.3); G.stroke();
    ell(0, 0, r * 0.85, r * 1.0, 0, PAL.blue); G.beginPath(); G.moveTo(-r * 0.12, r * 1.12); G.lineTo(r * 0.12, r * 1.12); G.lineTo(0, r * 0.96); G.fillStyle = PAL.blue; G.fill(); ell(-r * 0.35, -r * 0.4, r * 0.18, r * 0.28, 0.4, "#9CCBF5"); },
  grapes(r) { G.lineWidth = r * 0.09; G.strokeStyle = "#7A4E2D"; G.lineCap = "round"; G.beginPath(); G.moveTo(0, -r * 0.8); G.lineTo(r * 0.1, -r * 1.1); G.stroke(); ell(r * 0.38, -r * 0.95, r * 0.36, r * 0.2, -0.3, PAL.green);
    const pts = [[-0.45, -0.5], [0, -0.55], [0.45, -0.5], [-0.25, -0.1], [0.25, -0.1], [-0.45, 0.3], [0, 0.3], [0.45, 0.3], [-0.2, 0.68], [0.2, 0.68], [0, 1.02]];
    for (const [x, y] of pts) { circ(x * r, y * r, r * 0.27, PAL.purple); circ(x * r - r * 0.08, y * r - r * 0.09, r * 0.07, "#C8A8F5"); } },
  carrotTop(r) { for (const a of [-0.5, 0, 0.5]) { G.save(); G.translate(0, 0); G.rotate(a); ell(0, -r * 0.4, r * 0.14, r * 0.42, 0, PAL.green); G.restore(); } ell(0, r * 0.05, r * 0.5, r * 0.14, 0, "#A8724A"); },
  lily(r) { G.fillStyle = "#4CAF5E"; G.beginPath(); G.ellipse(0, r * 0.3, r, r * 0.26, 0, 0.35, TAU - 0.15); G.lineTo(0, r * 0.3); G.closePath(); G.fill(); G.fillStyle = "#5DBB6A"; G.beginPath(); G.ellipse(0, r * 0.26, r * 0.86, r * 0.2, 0, 0.35, TAU - 0.15); G.lineTo(0, r * 0.26); G.closePath(); G.fill(); },
  leaf(r) { G.beginPath(); G.moveTo(0, r); G.quadraticCurveTo(-r * 1.0, 0, 0, -r); G.quadraticCurveTo(r * 1.0, 0, 0, r); G.fillStyle = PAL.green; G.fill(); G.lineWidth = r * 0.07; G.strokeStyle = shade(PAL.green, 0.8); G.beginPath(); G.moveTo(0, r * 0.9); G.lineTo(0, -r * 0.8); G.stroke(); },
  frog(r, t, o = {}) { // sitting frog, o.puff 0..1, o.hop
    const c = PAL.green, d = shade(c, 0.85), puff = o.puff || 0;
    ell(0, r * 0.15, r * 0.95, r * 0.7, 0, c); ell(-r * 0.55, r * 0.7, r * 0.38, r * 0.18, 0, d); ell(r * 0.55, r * 0.7, r * 0.38, r * 0.18, 0, d);
    ell(0, r * 0.32, r * 0.55, r * 0.4, 0, "#BDEBB0");
    if (puff > 0) ell(0, r * 0.45, r * 0.4 * puff, r * 0.3 * puff, 0, "#D8F5C8");
    for (const s of [-1, 1]) { circ(s * r * 0.42, -r * 0.45, r * 0.32, c); circ(s * r * 0.42, -r * 0.47, r * 0.22, "#fff"); circ(s * r * 0.42 + r * 0.03, -r * 0.45, r * 0.12, PAL.ink); }
    smile(0, r * 0.02, r * 0.45, o.open || 0); circ(-r * 0.55, r * 0.05, r * 0.1, "rgba(255,140,150,0.55)"); circ(r * 0.55, r * 0.05, r * 0.1, "rgba(255,140,150,0.55)"); },
  sun(r, t) { G.save(); G.rotate((t || 0) * 0.15); for (let i = 0; i < 10; i++) { G.rotate(TAU / 10); rrect(-r * 0.09, -r * 1.45, r * 0.18, r * 0.35, r * 0.09, "#FFE58A"); } G.restore(); circ(0, 0, r, "#FFD84D"); eye(-r * 0.32, -r * 0.1, r * 0.1, blinkAt(t || 0, 9)); eye(r * 0.32, -r * 0.1, r * 0.1, blinkAt(t || 0, 9)); smile(0, r * 0.28, r * 0.35, 0); circ(-r * 0.55, r * 0.2, r * 0.12, "rgba(255,150,120,0.5)"); circ(r * 0.55, r * 0.2, r * 0.12, "rgba(255,150,120,0.5)"); },
  swatch(r, t, o = {}) { const c = o.c || PAL.red; circ(0, 0, r * 1.12, "#fff"); G.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, rr = r * (1 + 0.06 * Math.sin(a * 5 + (t || 0) * 3)); G.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } G.closePath(); G.fillStyle = c; G.fill(); ell(-r * 0.35, -r * 0.4, r * 0.28, r * 0.16, -0.6, "rgba(255,255,255,0.45)"); },
  numeral(r, t, o = {}) { const c = o.c || PAL.coral; circ(0, 0, r * 1.05, "#fff"); circ(0, 0, r * 0.92, c); G.font = `${Math.round(r * 1.35)}px Lucky`; G.textAlign = "center"; G.textBaseline = "middle"; G.fillStyle = "#fff"; G.lineWidth = r * 0.12; G.strokeStyle = shade(c, 0.7); G.lineJoin = "round"; G.strokeText(String(o.v), 0, r * 0.08); G.fillText(String(o.v), 0, r * 0.08); },
  note(r) { G.fillStyle = PAL.ink; ell(0, r * 0.6, r * 0.38, r * 0.28, -0.4, PAL.ink); G.fillRect(r * 0.28, -r * 0.7, r * 0.12, r * 1.35); G.beginPath(); G.moveTo(r * 0.4, -r * 0.7); G.quadraticCurveTo(r * 0.9, -r * 0.4, r * 0.75, 0); G.lineWidth = r * 0.12; G.strokeStyle = PAL.ink; G.stroke(); },
};
function drawProp(kind, x, y, r, rot, t, o) { G.save(); G.translate(x, y); if (rot) G.rotate(rot); PROPS[kind](r, t, o); G.restore(); }

// ---------------- characters (origin = feet center; s = scale) ----------------
// pose: {arms:[l,r] angles (rad, 0 = down, + = outward/up), open (mouth), blink, look, lean, squash, expr}
function pitir(p) {
  const B = PAL.yellow, D = shade(B, 0.9), C = "#FFF1CF", O = shade(B, 0.82);
  G.save(); G.rotate(p.lean || 0); G.scale(1 + (p.squash || 0) * 0.5, 1 - (p.squash || 0));
  for (const s of [-1, 1]) ell(s * 40, -12, 34, 18, 0, D); // feet
  // arms behind body edge
  for (const [i, s] of [[0, -1], [1, 1]]) { const a = (p.arms ? p.arms[i] : 0.2); G.save(); G.translate(s * 66, -128); G.rotate(-s * a); ell(0, 34, 19, 38, 0, D); G.restore(); }
  ell(0, -100, 84, 88, 0, B); ell(0, -86, 52, 56, 0, C);
  const hy = -222 + (p.tilt ? 0 : 0);
  G.save(); G.translate(0, hy); G.rotate(p.tilt || 0);
  for (const s of [-1, 1]) { circ(s * 58, -58, 27, B); circ(s * 58, -58, 14, "#FFC9A8"); }
  circ(0, 0, 82, B);
  // leaf sprout
  G.lineWidth = 6; G.strokeStyle = "#5AAE62"; G.lineCap = "round"; G.beginPath(); G.moveTo(0, -80); G.quadraticCurveTo(2, -100, 10, -112); G.stroke();
  G.save(); G.translate(12, -112); G.rotate(-0.5 + Math.sin((p.t || 0) * 2.5) * 0.12); ell(16, 0, 20, 10, 0, PAL.leaf); G.restore();
  ell(0, 22, 36, 27, 0, C);
  eye(-30, -12, 12, p.blink, p.look); eye(30, -12, 12, p.blink, p.look);
  circ(-55, 18, 13, "rgba(255,140,140,0.45)"); circ(55, 18, 13, "rgba(255,140,140,0.45)");
  ell(0, 10, 12, 8, 0, "#7A4E3A");
  if (p.expr === "o") ell(0, 36, 9, 12, 0, "#8C3B4A"); else smile(0, 30, 26, p.open || 0);
  G.restore(); G.restore();
}
function mimi(p) {
  const B = PAL.coral, D = shade(B, 0.88), Lb = "#FFC4BC";
  G.save(); G.rotate(p.lean || 0); G.scale(1 + (p.squash || 0) * 0.5, 1 - (p.squash || 0));
  if (!p.fly) { G.lineWidth = 6; G.strokeStyle = "#F2A541"; G.lineCap = "round"; for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 14, -22); G.lineTo(s * 16, 0); G.lineTo(s * 26, 2); G.stroke(); } }
  const by = -78;
  // tail
  G.save(); G.translate(-52, by + 10); G.rotate(-0.5); ell(-14, 0, 22, 12, 0, D); G.restore();
  circ(0, by, 60, B); ell(4, by + 16, 38, 34, 0, Lb);
  // tuft
  for (const [a, l] of [[-0.35, 26], [0, 32], [0.35, 26]]) { G.save(); G.translate(0, by - 56); G.rotate(a); ell(0, -l * 0.5, 7, l * 0.55, 0, B); G.restore(); }
  // wings (flap)
  const fl = p.flap || 0;
  for (const s of [-1, 1]) { G.save(); G.translate(s * 50, by + 4); G.rotate(s * (0.25 + fl)); ell(s * 14, 6, 16, 32, s * 0.2, D); G.restore(); }
  eye(-20, by - 14, 9, p.blink, p.look); eye(22, by - 14, 9, p.blink, p.look);
  circ(-38, by + 6, 9, "rgba(255,110,120,0.4)"); circ(40, by + 6, 9, "rgba(255,110,120,0.4)");
  const op = p.open || 0;
  G.beginPath(); G.moveTo(-11, by + 2); G.lineTo(11, by + 2); G.lineTo(0, by + 18 - op * 2); G.closePath(); G.fillStyle = "#FFB238"; G.fill();
  if (op > 0.05) { G.beginPath(); G.moveTo(-10, by + 8); G.lineTo(10, by + 8); G.lineTo(0, by + 20 + op * 8); G.closePath(); G.fillStyle = "#F29B1F"; G.fill(); }
  G.restore();
}
function pofi(p) { // centered on cloud middle
  const m = clamp(p.mood || 0), t = p.t || 0;
  G.save(); G.scale(1 + (p.squash || 0) * 0.4, 1 - (p.squash || 0));
  const puffs = [[-120, 10, 62], [-60, -40, 78], [20, -55, 88], [95, -20, 70], [130, 25, 52], [-140, 40, 40], [0, 30, 90], [80, 40, 62], [-70, 40, 66]];
  for (const [x, y, r] of puffs) circ(x, y + 10, r, "#D9E4F7");
  for (const [x, y, r] of puffs) circ(x, y, r, "#fff");
  const ey = -6 + (1 - m) * 6;
  eye(-38, ey, 13, p.blink, p.look || [0, (1 - m) * 0.6]); eye(38, ey, 13, p.blink, p.look || [0, (1 - m) * 0.6]);
  if (m < 0.35) { // sad brows
    G.lineWidth = 5; G.strokeStyle = PAL.ink; G.lineCap = "round"; for (const s of [-1, 1]) { G.beginPath(); G.moveTo(s * 52, ey - 26); G.lineTo(s * 26, ey - 20 - 8); G.stroke(); }
  }
  circ(-66, 22, 15, `rgba(255,140,160,${0.25 + 0.35 * m})`); circ(66, 22, 15, `rgba(255,140,160,${0.25 + 0.35 * m})`);
  if (m < 0.3) frown(0, 30, 30); else if (m < 0.55) { G.lineWidth = 5; G.strokeStyle = PAL.ink; G.lineCap = "round"; G.beginPath(); G.moveTo(-12, 30); G.lineTo(12, 30); G.stroke(); } else smile(0, 26, 30 + 8 * m, p.open || 0);
  G.restore();
}
const CAST = { pitir, mimi, pofi };

// ---------------- backgrounds ----------------
function sky(t, tint) {
  const g = G.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#7CCBFF"); g.addColorStop(0.62, "#CBEFFF"); g.addColorStop(1, "#E9F9FF"); G.fillStyle = g; G.fillRect(0, 0, W, H);
  // small faceless clouds drifting
  for (let i = 0; i < 5; i++) { const sp = 12 + hash(i) * 10, x = ((hash(i + 7) * (W + 600) + t * sp) % (W + 600)) - 300, y = H * (0.08 + hash(i + 2) * 0.22) * (L.port ? 0.8 : 1); const s = (0.5 + hash(i + 4) * 0.5) * L.k;
    G.globalAlpha = 0.85; circ(x, y, 34 * s, "#fff"); circ(x + 40 * s, y - 14 * s, 44 * s, "#fff"); circ(x + 86 * s, y, 32 * s, "#fff"); G.fillStyle = "#fff"; G.fillRect(x, y, 86 * s, 32 * s); G.globalAlpha = 1; }
}
function hills(c1 = "#A6E3A1", c2 = PAL.leaf) {
  const gy = L.gy;
  G.fillStyle = c1; G.beginPath(); G.moveTo(0, gy); for (let i = 0; i <= 40; i++) { const x = (i / 40) * W; G.lineTo(x, gy - (120 + 70 * Math.sin(i * 0.45 + 1) + 40 * Math.sin(i * 0.9)) * L.k); } G.lineTo(W, H); G.lineTo(0, H); G.fill();
  G.fillStyle = c2; G.beginPath(); G.moveTo(0, gy + 30); for (let i = 0; i <= 40; i++) { const x = (i / 40) * W; G.lineTo(x, gy - (10 + 18 * Math.sin(i * 0.6)) * L.k); } G.lineTo(W, H); G.lineTo(0, H); G.fill();
  const g = G.createLinearGradient(0, gy, 0, H); g.addColorStop(0, "#6CC97E"); g.addColorStop(1, "#5BB86E"); G.fillStyle = g; G.fillRect(0, gy + 8, W, H - gy);
}
function flowers(seed, n = 14) { for (let i = 0; i < n; i++) { const x = hash(seed + i) * W, y = L.gy + 20 + hash(seed + i + 50) * (H - L.gy - 30); const c = [PAL.coral, "#fff", PAL.yellow, "#C9A7F5"][i % 4], r = (7 + hash(i) * 5) * L.k;
  for (let k = 0; k < 5; k++) circ(x + Math.cos(k * 1.256) * r, y + Math.sin(k * 1.256) * r, r * 0.7, c); circ(x, y, r * 0.55, "#FFD23F"); } }
function tree(x, r) { const y = L.gy; const k = L.k; rrect(x - 34 * k, y - 300 * k, 68 * k, 300 * k, 26 * k, "#B9825A"); for (const [dx, dy, rr] of [[-120, -360, 120], [110, -370, 125], [0, -470, 150], [-60, -300, 95], [80, -290, 95]]) circ(x + dx * k, y + dy * k, rr * k, "#5DBB6A"); for (const [dx, dy, rr] of [[-60, -500, 60], [70, -420, 50]]) circ(x + dx * k, y + dy * k, rr * k, "#79CF7F"); }
function house(x) { const y = L.gy, k = L.k; G.fillStyle = "#F7C9A0"; G.beginPath(); G.ellipse(x, y, 190 * k, 210 * k, 0, Math.PI, TAU); G.fill(); G.fillStyle = "#F29E7B"; G.beginPath(); G.ellipse(x, y - 120 * k, 215 * k, 120 * k, 0, Math.PI, TAU); G.fill(); rrect(x - 50 * k, y - 140 * k, 100 * k, 140 * k, 50 * k, "#B9825A"); circ(x + 25 * k, y - 70 * k, 8 * k, "#FFD23F"); circ(x + 120 * k, y - 110 * k, 34 * k, "#CDEBFF", "#fff", 8 * k); }
function garden(x) { const y = L.gy, k = L.k; ell(x, y + 40 * k, 330 * k, 70 * k, 0, "#C48B5E"); for (let i = -2; i <= 2; i++) { ell(x + i * 120 * k, y + 30 * k, 50 * k, 16 * k, 0, "#A8724A"); }
}
function sprouts(x, n, t) { const y = L.gy, k = L.k; for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 120 * k; for (const a of [-0.45, 0, 0.45]) { G.save(); G.translate(px, y + 20 * k); G.rotate(a + Math.sin(t * 2 + i) * 0.06); ell(0, -30 * k, 10 * k, 30 * k, 0, PAL.green); G.restore(); } } }
function pond(x, t) { const y = L.gy, k = L.k; ell(x, y + 50 * k, 420 * k, 95 * k, 0, "#7FCBF2"); ell(x, y + 50 * k, 380 * k, 78 * k, 0, "#94D8F7"); G.strokeStyle = "rgba(255,255,255,0.7)"; G.lineWidth = 4 * k;
  for (let i = 0; i < 3; i++) { const ph = (t * 0.4 + i / 3) % 1; G.globalAlpha = 1 - ph; G.beginPath(); G.ellipse(x + 160 * k, y + 50 * k, 30 * k + ph * 90 * k, 8 * k + ph * 22 * k, 0, 0, TAU); G.stroke(); } G.globalAlpha = 1;
  for (const [dx, dy] of [[-250, 40], [230, 70]]) ell(x + dx * k, y + dy * k, 60 * k, 18 * k, 0, "#5DBB6A");
  for (const dx of [-420, -390, 400, 430]) { rrect(x + dx * k, y - 120 * k, 12 * k, 150 * k, 6 * k, "#6FAE5A"); ell(x + dx * k + 6 * k, y - 125 * k, 13 * k, 34 * k, 0, "#A8724A"); } }
function lily(x) { const y = L.gy, k = L.k; G.fillStyle = "#4CAF5E"; G.beginPath(); G.ellipse(x, y + 40 * k, 120 * k, 30 * k, 0, 0.25, TAU - 0.1); G.lineTo(x, y + 40 * k); G.fill(); }
function vine(x) { const y = L.gy, k = L.k; for (const s of [-1, 1]) rrect(x + s * 230 * k - 16 * k, y - 420 * k, 32 * k, 430 * k, 14 * k, "#B9825A"); rrect(x - 270 * k, y - 450 * k, 540 * k, 40 * k, 20 * k, "#A8724A"); for (let i = 0; i < 9; i++) circ(x - 260 * k + i * 65 * k, y - 455 * k + (i % 2) * 14 * k, 48 * k, i % 2 ? "#5DBB6A" : "#79CF7F"); }
function bananaPlant(x) { const y = L.gy, k = L.k; rrect(x - 22 * k, y - 330 * k, 44 * k, 330 * k, 20 * k, "#9CC86A"); for (const a of [-1.1, -0.5, 0.2, 0.8, 1.3]) { G.save(); G.translate(x, y - 330 * k); G.rotate(a); ell(0, -110 * k, 46 * k, 120 * k, 0, "#5DBB6A"); G.restore(); } }
export const BG = {
  home(t) { sky(t); hills(); house(L.cx + (L.port ? -260 : -520) * L.k); tree(L.cx + (L.port ? 300 : 620) * L.k); flowers(1); },
  tree(t) { sky(t); hills(); tree(X({ x: -0.32, px: -0.25 })); flowers(2); },
  garden(t) { sky(t); hills(); garden(L.cx); flowers(3, 8); },
  meadow(t) { sky(t); hills(); bananaPlant(X({ x: 0.5, px: 0.55 })); flowers(4, 18); },
  pond(t) { sky(t); hills(); pond(L.cx + (L.port ? 0 : 120), t); flowers(5, 8); },
  vine(t) { sky(t); hills(); vine(X({ x: 0.05, px: 0 })); flowers(6, 12); },
  sky(t) { sky(t); hills("#B4E8AE", "#8EDB94"); flowers(7, 10); },
};

// ---------------- timeline evaluation ----------------
function keyAt(keys, t) { // keys [{t,x,y,s,px,arc,hop,flip,r}]
  if (!keys || !keys.length) return null;
  if (t <= keys[0].t) return { ...keys[0], moving: 0 };
  for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (t < b.t) { const u = (t - a.t) / Math.max(1e-3, b.t - a.t), e = ease(u);
    const o = { x: lerp(a.x, b.x, e), y: lerp(a.y || 0, b.y || 0, e), s: lerp(a.s ?? 1, b.s ?? 1, e), r: lerp(a.r || 0, b.r || 0, e), flip: (b.x < a.x) ? -1 : (b.x > a.x ? 1 : (a.flip || 1)), moving: (b.x !== a.x || (b.y || 0) !== (a.y || 0)) ? 1 : 0, u };
    if (a.px !== undefined || b.px !== undefined) o.px = lerp(a.px ?? a.x, b.px ?? b.x, e);
    if (b.arc) o.y += Math.sin(Math.PI * u) * b.arc;
    if (b.hop) { const n = Math.max(1, Math.round((b.t - a.t) * 2.2)); const ph = (u * n) % 1; o.y += Math.sin(Math.PI * ph) * b.hop; o.squash = ph < 0.12 || ph > 0.92 ? 0.07 : -0.03; }
    if (b.flip !== undefined && b.x === a.x) o.flip = b.flip; return o; } }
  const k = keys[keys.length - 1]; return { ...k, moving: 0, flip: k.flip || 1 };
}
const actsAt = (acts, t) => (acts || []).filter((a) => t >= a.t0 && t <= a.t1);
function poseFor(id, A, t, k) {
  const seed = { pitir: 1, mimi: 2, pofi: 3 }[id] || 4;
  const p = { t, blink: blinkAt(t, seed), look: [0, 0], arms: [0.25, 0.25], open: 0, lean: 0, squash: k.squash || 0, mood: 0 };
  p.squash += Math.sin(t * 3 + seed) * 0.012; // breathing
  if (id === "mimi") { p.fly = (k.y || 0) > 8; p.flap = p.fly ? Math.sin(t * 22) * 0.5 + 0.2 : Math.sin(t * 2) * 0.05; }
  let dy = 0;
  for (const a of actsAt(A.acts, t)) {
    const u = (t - a.t0) / Math.max(0.01, a.t1 - a.t0), lt = t - a.t0;
    if (a.a === "wave") { const s = a.side === "l" ? 0 : 1; p.arms[s] = 2.4 + Math.sin(lt * 9) * 0.45; p.open = 0.25; if (id === "mimi") p.flap = Math.sin(lt * 14) * 0.6 + 0.4; }
    if (a.a === "cheer") { p.arms = [2.6 + Math.sin(lt * 10) * 0.2, 2.6 - Math.sin(lt * 10) * 0.2]; p.open = 0.7; dy += Math.abs(Math.sin(lt * 6)) * 36; if (id === "mimi") p.flap = Math.sin(lt * 20) * 0.7 + 0.4; }
    if (a.a === "jump") { const h = Math.sin(Math.PI * clamp(u)); dy += h * (a.h || 110); p.arms = [1.6 * h + 0.3, 1.6 * h + 0.3]; p.squash -= h * 0.06; if (u > 0.9) p.squash += 0.08; p.open = 0.4; }
    if (a.a === "listen") { p.arms[a.side === "l" ? 0 : 1] = 2.75; p.tilt = 0.14; p.look = [0.4, -0.5]; p.open = 0; }
    if (a.a === "point") { p.arms[a.side === "l" ? 0 : 1] = 1.55; p.open = 0.2; }
    if (a.a === "pull") { p.lean = -0.22 + Math.sin(lt * 16) * 0.04; p.arms = [1.5, 1.5]; p.expr = "o"; }
    if (a.a === "talk") p.open = Math.abs(Math.sin(lt * 9)) * 0.6;
    if (a.a === "munch") p.open = Math.abs(Math.sin(lt * 8)) * 0.5;
    if (a.a === "surprise") { p.expr = "o"; p.arms = [1.2, 1.2]; dy += Math.sin(Math.PI * clamp(u * 3)) * 30; }
    if (a.a === "look") p.look = a.dir || [0, -1];
    if (a.a === "bounce") { const h = Math.abs(Math.sin(lt * 7)) * (a.h || 20); dy += h; p.squash -= h * 0.002; }
    if (a.a === "flap") p.flap = Math.sin(lt * 22) * 0.6 + 0.3;
    if (a.a === "happy") p.open = 0.45;
  }
  if (A.mood) { const mk = keyAt(A.mood.map((m) => ({ t: m.t, x: m.v })), t); p.mood = mk.x; }
  return { p, dy };
}

function drawRainbowArc(cx, cy, r0, bw, n, sweep, outline) {
  for (let i = 0; i < 6; i++) { const r = r0 + (5 - i) * bw; G.lineCap = "round";
    if (outline) { G.setLineDash([bw * 0.3, bw * 0.5]); G.lineWidth = 3; G.strokeStyle = "rgba(255,255,255,0.9)"; G.beginPath(); G.arc(cx, cy, r, Math.PI, TAU); G.stroke(); G.setLineDash([]); }
    const f = clamp(n - i); if (f <= 0) continue; G.lineWidth = bw * 0.92; G.strokeStyle = RB[i]; G.beginPath(); G.arc(cx, cy, r, Math.PI, Math.PI + Math.PI * Math.min(f, sweep)); G.stroke(); }
}

// ---------------- frame ----------------
export function frame(T, t) {
  const sc = T.scenes.find((s) => t >= s.t0 && t < s.t1) || T.scenes[T.scenes.length - 1];
  // gentle camera zoom per scene
  const cu = clamp((t - sc.t0) / Math.max(1, sc.t1 - sc.t0)), z = lerp(sc.z0 ?? 1, sc.z1 ?? 1.04, ease(cu));
  G.save(); G.fillStyle = "#CBEFFF"; G.fillRect(0, 0, W, H);
  G.translate(W / 2, H * 0.62); G.scale(z, z); G.translate(-W / 2 - (sc.cx || 0) * (L.port ? 0 : 1) * L.xs * (z - 1) * 4, -H * 0.62);
  BG[sc.bg](t);
  const vis = (o) => t >= (o.t0 ?? -1) && t <= (o.t1 ?? 1e9);
  // small rainbow meter over Pofi + big finale rainbow
  const pk = T.actors.pofi ? keyAt(T.actors.pofi.keys, t) : null;
  const rn = T.rainbow ? keyAt(T.rainbow.map((r) => ({ t: r.t, x: r.n })), t).x : 0;
  if (T.bigRainbow && t >= T.bigRainbow.t0) { const u = clamp((t - T.bigRainbow.t0) / 3.0); const bw = (L.port ? 34 : 44) * L.k; drawRainbowArc(L.cx, L.gy + 40, (L.port ? 200 : 340) * L.k, bw, 6, ease(u), false); }
  else if (pk && T.rainbowMeter && vis(T.rainbowMeter)) { const x = X(pk), y = Y(pk.y) + 30 * L.k; const s = pk.s ?? 1; drawRainbowArc(x, y - 40 * L.k * s, 112 * L.k * s, 14 * L.k * s, rn, 1, true); }
  // draw order list
  const items = [];
  for (const [id, A] of Object.entries(T.actors)) { if (!vis(A)) continue; const k = keyAt(A.keys, t); if (!k) continue; items.push({ z: A.z ?? (id === "pofi" ? -1 : 1), f: () => {
    const { p, dy } = poseFor(id, A, t, k); const s = (k.s ?? 1) * L.k * (A.base ?? (id === "pofi" ? 0.85 : 1)) * life(t, A.t0 ?? -10, A.t1 ?? 1e9, A.pin ?? 0.6, 0.4);
    const bob = id === "pofi" ? Math.sin(t * 1.4) * 10 : 0;
    if (id !== "pofi") { G.globalAlpha = 0.16 * clamp(1 - ((k.y || 0) + dy) / 400); ell(X(k), Y(0) + 4 * L.k, 72 * s, 13 * s, 0, "#2E6B3A"); G.globalAlpha = 1; }
    G.save(); G.translate(X(k), Y((k.y || 0) + dy + bob)); const fl = (A.face ?? k.flip ?? 1) < 0 ? -1 : 1; G.scale(s * fl, s);
    CAST[id](p); G.restore(); } }); }
  for (const P of T.props || []) { if (!vis(P)) continue; const k = keyAt(P.keys, t); items.push({ z: P.z ?? 0.5, f: () => {
    const sc2 = life(t, P.t0 ?? -10, P.t1 ?? 1e9) * (k.s ?? 1) * L.k; const wob = P.wob ? Math.sin(t * 3 + (P.seed || 0)) * 0.08 : 0; let o = { ...(P.o || {}) };
    for (const a of actsAt(P.acts, t)) { const lt = t - a.t0; if (a.a === "puff") o.puff = 0.6 + 0.4 * Math.abs(Math.sin(lt * 7)); if (a.a === "talk") o.open = Math.abs(Math.sin(lt * 8)) * 0.6; if (a.a === "shake") o.shake = 1; if (a.a === "spin") k.r = (k.r || 0) + lt * 8; }
    const sh = (P.acts || []).some((a) => a.a === "shake" && t >= a.t0 && t <= a.t1) ? Math.sin(t * 40) * 6 : 0;
    drawProp(P.kind, X(k) + sh, Y(k.y || 0), (P.r || 70) * sc2, (k.r || 0) + wob, t, o); } }); }
  items.sort((a, b) => a.z - b.z).forEach((i) => i.f());
  // fx (world space)
  for (const F of T.fx || []) { if (t < F.t0 || t > F.t1) continue; fx(F, t); }
  G.restore();
  // screen-space: find-the-color game cards, title badge, wipes
  for (const F of T.finds || []) if (t >= F.t0 && t <= F.t1) findCards(F, t);
  for (const F of T.titles || []) if (t >= F.t0 && t <= F.t1) titleBadge(F, t);
  for (const w of T.wipes || []) if (Math.abs(t - w) < 0.6) wipe((t - w + 0.6) / 1.2);
}

function fx(F, t) {
  const u = (t - F.t0) / Math.max(0.01, F.t1 - F.t0), lt = t - F.t0, x = X(F), y = YO(F), k = L.k, cols = F.cs || [F.c || PAL.yellow];
  if (F.type === "burst") { for (let i = 0; i < (F.n || 14); i++) { const a = (i / (F.n || 14)) * TAU + hash(i + F.t0) * 0.4, d = easeOut(clamp(lt / 0.9)) * (F.r || 170) * k; G.globalAlpha = clamp(1 - lt / 1.1); star(x + Math.cos(a) * d, y + Math.sin(a) * d, (16 + hash(i) * 10) * k * (1 - lt / 1.4), cols[i % cols.length], lt * 3); } G.globalAlpha = 1; }
  if (F.type === "sparkle") { for (let i = 0; i < (F.n || 8); i++) { const a = hash(i * 3 + 1) * TAU, d = (40 + hash(i * 5) * (F.r || 120)) * k, tw = Math.max(0, Math.sin(lt * 4 + i * 1.7)); star(x + Math.cos(a) * d, y + Math.sin(a) * d, 14 * k * tw, i % 2 ? "#fff" : "#FFE27A", 0, 4, 0.35); } }
  if (F.type === "confetti") { for (let i = 0; i < (F.n || 60); i++) { const px = hash(i) * W, sp = 120 + hash(i + 9) * 140, py = -40 + ((lt * sp + hash(i + 4) * 300)) ; if (py > H + 40) continue; G.save(); G.translate(px + Math.sin(lt * 2 + i) * 30, py); G.rotate(lt * 3 + i); G.fillStyle = cols[i % cols.length]; G.fillRect(-9 * k, -5 * k, 18 * k, 10 * k); G.restore(); } }
  if (F.type === "notes") { for (let i = 0; i < 6; i++) { const ph = (lt * 0.45 + i / 6) % 1; G.globalAlpha = Math.sin(Math.PI * ph); drawProp("note", x + Math.sin(ph * 6 + i) * 60 * k + (i - 2.5) * 50 * k, y - ph * 320 * k, 26 * k, Math.sin(ph * 5) * 0.3, t); } G.globalAlpha = 1; }
  if (F.type === "hearts") { for (let i = 0; i < 5; i++) { const ph = (lt * 0.5 + i / 5) % 1; G.globalAlpha = Math.sin(Math.PI * ph); heart(x + (i - 2) * 55 * k + Math.sin(ph * 6) * 15, y - ph * 220 * k, 24 * k, PAL.coral); } G.globalAlpha = 1; }
  if (F.type === "swatch") { const s = life(t, F.t0, F.t1, 0.5, 0.35); const pul = 1 + 0.06 * Math.sin(lt * 5); drawProp("swatch", x, y, (F.r || 90) * k * s * pul, 0, t, { c: F.c }); }
  if (F.type === "numeral") { const s = life(t, F.t0, F.t1, 0.45, 0.3); drawProp("numeral", x, y, (F.r || 80) * k * s, Math.sin(lt * 3) * 0.06, t, { v: F.v, c: F.c }); }
  if (F.type === "ring") { const r = (F.r || 140) * k * (1 + 0.06 * Math.sin(lt * 6)); G.lineWidth = 10 * k; G.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * Math.sin(lt * 6)})`; G.setLineDash([22 * k, 16 * k]); G.lineDashOffset = -lt * 60; G.beginPath(); G.arc(x, y, r, 0, TAU); G.stroke(); G.setLineDash([]); }
  if (F.type === "bubbles") { for (let i = 0; i < 8; i++) { const ph = (lt * 0.35 + hash(i)) % 1; G.globalAlpha = 0.8 * Math.sin(Math.PI * ph); circ(x + (hash(i + 2) - 0.5) * 300 * k, y - ph * 200 * k, (8 + hash(i) * 10) * k, null, "#fff", 3 * k); } G.globalAlpha = 1; }
}

function findCards(F, t) { // three items on round cards; correct one celebrates at tAns
  const n = F.items.length, lt = t - F.t0, inS = life(t, F.t0, F.t1, 0.5, 0.4);
  G.fillStyle = `rgba(255,248,231,${0.55 * inS})`; G.fillRect(0, 0, W, H);
  const R = (L.port ? 190 : 175), gap = L.port ? 470 : 500;
  for (let i = 0; i < n; i++) {
    const it = F.items[i], cx = L.port ? W / 2 : W / 2 + (i - (n - 1) / 2) * gap, cy = L.port ? H * 0.46 + (i - (n - 1) / 2) * gap : H * 0.5;
    let s = inS * backOut(clamp((lt - i * 0.18) / 0.5));
    const ans = t >= F.tAns, au = clamp((t - F.tAns) / 0.5);
    if (!ans) s *= 1 + 0.07 * Math.max(0, Math.sin((lt - 0.8) * 2.6 - i * 2.1)); // gentle one-by-one invite
    else s *= i === F.correct ? 1 + 0.25 * backOut(au) : 1 - 0.18 * au;
    G.save(); G.translate(cx, cy + Math.sin(lt * 2 + i) * 8); G.scale(s, s);
    G.globalAlpha = ans && i !== F.correct ? 1 - 0.45 * au : 1;
    circ(0, 8, R, "rgba(120,140,170,0.25)"); circ(0, 0, R, "#fff"); circ(0, 0, R - 14, it.bg || "#F3FAFF");
    if (ans && i === F.correct) { G.lineWidth = 14; G.strokeStyle = "#FFD23F"; G.beginPath(); G.arc(0, 0, R + 4, 0, TAU); G.stroke(); }
    drawProp(it.kind, 0, (it.dy || 0) * (L.port ? 1.1 : 1), (it.r || 82) * (L.port ? 1.1 : 1), 0, t, it.o || {});
    G.restore(); G.globalAlpha = 1;
    if (ans && i === F.correct) { for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU, d = (R + 30 + easeOut(au) * 90); G.globalAlpha = clamp(1 - (t - F.tAns) / 1.6); star(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 20 * (1 - au * 0.5), RB[j % 6], t * 2); } G.globalAlpha = 1; }
  }
}
function titleBadge(F, t) { // series sting: Pıtır face + bouncing 1-2-3 (no words)
  const lt = t - F.t0, s = life(t, F.t0, F.t1, 0.6, 0.4);
  G.fillStyle = `rgba(255,248,231,${0.88 * s})`; G.fillRect(0, 0, W, H);
  const cy = H * (L.port ? 0.42 : 0.42);
  G.save(); G.translate(W / 2, cy + 120); G.scale(1.25 * s, 1.25 * s); pitir({ t, blink: blinkAt(t, 1), arms: [2.5, 2.5 + Math.sin(lt * 9) * 0.3], open: 0.6, look: [0, 0] }); G.restore();
  const cs = [PAL.red, PAL.yel, PAL.blue];
  for (let i = 0; i < 3; i++) { const d = clamp((lt - 0.5 - i * 0.35) / 0.5), b = Math.abs(Math.sin(lt * 4 + i)) * 20; if (d <= 0) continue; drawProp("numeral", W / 2 + (i - 1) * 190, cy + 330 - b, 72 * backOut(d) * s, 0, t, { v: i + 1, c: cs[i] }); }
  for (let j = 0; j < 10; j++) { const a = (j / 10) * TAU + lt * 0.5; star(W / 2 + Math.cos(a) * 330, cy - 60 + Math.sin(a) * 250, 16 * s, RB[j % 6], lt); }
}
function wipe(p) { // soft puffy cloud wipe, p 0..1, covered at 0.5
  const cover = p < 0.5 ? ease(p * 2) : ease((1 - p) * 2); if (cover <= 0) return;
  const R = Math.max(W, H) * 0.16; G.fillStyle = PAL.cream;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const cx = (i / 7) * W, cy = (j / 7) * H, st = clamp(cover * 1.6 - (p < 0.5 ? i : 7 - i) * 0.08); if (st <= 0) continue; circ(cx, cy, R * st * 1.15, PAL.cream); }
  for (let i = 0; i < 9; i++) { const st = clamp(cover * 1.6 - 0.3); if (st > 0) star((hash(i) * 0.8 + 0.1) * W, (hash(i + 3) * 0.8 + 0.1) * H, 22 * st, RB[i % 6], p * 4); }
}
