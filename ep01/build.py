"""Episode 1 storyboard -> timeline.json (single visual track for TR + EN) + audio plan.
Beat start = previous start + max(tr, en clip) + gap. Each language's clip is placed at the beat start."""
import json, glob, re, importlib.util
spec = importlib.util.spec_from_file_location("b", "beats.py"); M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
CLIP = {}
for f in glob.glob("clips/cut_*.json"):
    lang = f.split("_")[1]
    for r in json.load(open(f)): CLIP.setdefault(r["id"], {})[lang] = r
LEAD = 1.0
S, E, N = {}, {}, {}
t = LEAD
for b in M.B:
    i = b[0]; d = max(CLIP[i]["tr"]["d"], CLIP[i]["en"]["d"]); S[i] = round(t, 3); E[i] = round(t + d, 3); t += d + b[2]; N[i] = round(t, 3)
TOTAL = round(t + 1.2, 2)
ORDER = [b[0] for b in M.B]
def nxt(i): k = ORDER.index(i); return ORDER[k + 1] if k + 1 < len(ORDER) else None
NUM = {"tr": ["bir", "iki", "üç", "dört", "beş", "altı"], "en": ["one", "two", "three", "four", "five", "six"]}
COLW = {"tr": ["kırmızı", "turuncu", "sarı", "yeşil", "mavi", "mor"], "en": ["red", "orange", "yellow", "green", "blue", "purple"]}
norm = lambda w: re.sub(r"[^\wçğıöşüİ]", "", w.lower().replace("İ", "i"))
def wt(i, table, k, occ=0):
    """beat-start-relative time of word table[lang][k] (occ-th occurrence) = min over languages, absolute"""
    ts = []
    for lang in ("tr", "en"):
        target = table[lang][k]; c = 0
        for w in CLIP[i][lang]["words"]:
            if norm(w["w"]) == target:
                if c == occ: ts.append(w["t0"]); break
                c += 1
    return round(S[i] + (min(ts) if ts else 0.3), 3)
def frac(i, f): return round(S[i] + (E[i] - S[i]) * f, 3)

COL = {"red": "#F25C5C", "orange": "#FF9F43", "yellow": "#FFD23F", "green": "#4CBF6B", "blue": "#3D9BE9", "purple": "#9B6BE0"}
CL = list(COL.values())
T = {"dur": TOTAL, "scenes": [], "actors": {}, "props": [], "fx": [], "finds": [], "titles": [], "wipes": [], "rainbow": [{"t": 0, "n": 0}], "sfx": []}
def scene(bg, a, b, z0=1.0, z1=1.05): T["scenes"].append({"bg": bg, "t0": a, "t1": b, "z0": z0, "z1": z1})
def fx(type, t0, t1, x, y, px=None, **k):
    d = {"type": type, "t0": round(t0, 3), "t1": round(t1, 3), "x": x, "y": y, **k}
    if px is not None: d["px"] = px
    T["fx"].append(d)
def sfx(t, k): T["sfx"].append({"t": round(t, 3), "k": k})
def prop(kind, t0, t1, keys, **k): T["props"].append({"kind": kind, "t0": round(t0, 3), "t1": round(t1, 3), "keys": keys, **k}); return T["props"][-1]
def K(t, x, y=0, px=None, **k):
    d = {"t": round(t, 3), "x": x, "y": y, **k}
    if px is not None: d["px"] = px
    return d
PIT, MIM = T["actors"].setdefault("pitir", {"keys": [], "acts": []}), T["actors"].setdefault("mimi", {"keys": [], "acts": []})
POF = T["actors"].setdefault("pofi", {"keys": [], "acts": [], "mood": [{"t": 0, "v": 0.0}], "z": -1})
def act(A, a, t0, t1, **k): A["acts"].append({"a": a, "t0": round(t0, 3), "t1": round(t1, 3), **k})
def key(A, t, x, y=0, px=None, **k): A["keys"].append(K(t, x, y, px, **k))
def cut(A, t, x, y=0, px=None, **k):
    if A["keys"]:
        h = {kk: vv for kk, vv in A["keys"][-1].items() if kk not in ("hop", "arc")}; h["t"] = round(t - 0.02, 3); A["keys"].append(h)
    A["keys"].append(K(t, x, y, px, **k))
def mood(t, v): POF["mood"].append({"t": round(t, 3), "v": v})
POFI_XY = dict(x=0.66, y=500, px=0.42)
POFI_PY = 760  # portrait y handled via 'py' (kit uses y only) -> keep same y; portrait k scales
def pofi_at(t, x=0.66, y=500, px=0.42): key(POF, t, x, y, px)
SW = dict(x=0.14, y=470, px=-0.45)   # where colour swatches pop
HOME = dict(pit=(-0.12, -0.3), mim=(0.16, 0.3))

def wipe(t): T["wipes"].append(round(t, 3)); sfx(t - 0.35, "swoosh")
def listen(i):  # call-and-response pause after beat i: characters listen, swatch pulses
    a, b = E[i] - 0.2, N[i] - 0.1
    act(PIT, "listen", a, b, side="r"); act(MIM, "listen", a, b, side="l")
def cheer(i, c, dur=None):
    a = S[i]; b = E[i] if dur is None else S[i] + dur
    act(PIT, "cheer", a, b); act(MIM, "cheer", a, b)
    fx("confetti", a, a + 3.5, 0, 0, cs=[c, "#ffffff", c, "#FFE27A"], n=50); sfx(a, "yay")
def give(i, c, n, src, word_t=None, kind="swatch", o=None):
    """colour orb flies from src to Pofi's rainbow meter, band n fills"""
    t0 = word_t if word_t else frac(i, 0.6); t1 = t0 + 1.1
    prop(kind, t0 - 0.2, t1 + 0.05, [K(t0, src[0], src[1], src[2] if len(src) > 2 else None, s=0.8), K(t1, POFI_XY["x"], POFI_XY["y"] + 40, POFI_XY["px"], s=0.35, arc=220)], r=70, o=o or {"c": c}, z=3)
    sfx(t0, "whoosh"); fx("burst", t1, t1 + 1.2, POFI_XY["x"], POFI_XY["y"] + 120, POFI_XY["px"], c=c, cs=[c, "#fff"], n=14, r=200); sfx(t1, "chime")
    T["rainbow"] += [{"t": round(t1 - 0.01, 3), "n": n - 1}, {"t": round(t1 + 0.6, 3), "n": n}]
    act(POF, "bounce", t1, t1 + 1.4, h=26); act(POF, "happy", t1, t1 + 2.0)
    act(PIT, "jump", t1, t1 + 0.7, h=80); act(MIM, "flap", t1, t1 + 1.0)
def swatch(i, c, f=0.55, until=None):
    t0 = frac(i, f); fx("swatch", t0, until or N[nxt(i)] - 0.3, SW["x"], SW["y"], SW["px"], c=c, r=95); fx("burst", t0, t0 + 1.2, SW["x"], SW["y"], SW["px"], cs=[c, "#fff"], n=12); sfx(t0, "pop")
def find(q, a, items, correct):
    t0 = S[q] - 0.1; T["finds"].append({"t0": t0, "t1": E[a] + 0.6, "tAns": S[a], "items": items, "correct": correct}); sfx(t0, "pop"); sfx(S[a], "sparkle")
def nums(i, table_idx, cols, xs, y, px_list=None, r=72, hold=None, off=0):
    for k, (ti, c) in enumerate(zip(table_idx, cols)):
        tt = wt(i, NUM, ti) - 0.05
        fx("numeral", tt, hold or (N[i] - 0.2), xs[k], y, px_list[k] if px_list else None, v=ti + 1, c=c, r=r); sfx(tt, "pop")

# ============ SCENE 1: home / intro ============
s1_end = S["r0"]
scene("home", 0, s1_end, 1.0, 1.06)
pofi_at(0);
POF["t0"] = S["i5"] - 0.2; POF["pin"] = 0.8
key(POF, S["i5"] - 0.2, 1.3, 540, 1.2); key(POF, S["i5"] + 1.4, 0.66, 500, 0.42)
key(PIT, 0, -1.3, 0, -1.4); key(PIT, S["i1"] + 1.4, -0.12, 0, -0.3, hop=40)
act(PIT, "wave", S["i1"] + 1.3, E["i1"] + 0.6, side="r"); sfx(S["i1"] + 0.3, "boing")
act(PIT, "look", S["i2"], E["i2"], dir=[-0.8, -0.3]); fx("sparkle", S["i2"], N["i2"], -0.55, 300, -0.4, n=10, r=200)
act(PIT, "jump", S["i3"] + 0.2, S["i3"] + 0.9, h=100); fx("ring", S["i3"], N["i3"], -0.12, 150, -0.3, r=170); fx("burst", S["i3"] + 0.8, S["i3"] + 2, -0.12, 150, -0.3, cs=["#FFD966", "#fff"]); sfx(S["i3"] + 0.2, "boing")
MIM["t0"] = S["i4"] - 0.3
key(MIM, S["i4"] - 0.3, 1.3, 420, 1.3); key(MIM, S["i4"] + 1.3, 0.16, 0, 0.3, arc=60)
act(MIM, "wave", S["i4"] + 1.3, N["i4"], side="r"); fx("hearts", S["i4"] + 1.2, N["i4"], 0.16, 200, 0.3); sfx(S["i4"] + 1.2, "tweet")
fx("sparkle", S["i5"] + 1.2, N["i5"], 0.66, 500, 0.42, n=10, r=160); act(PIT, "look", S["i5"], N["i6"], dir=[0.7, -0.9]); act(MIM, "look", S["i5"], N["i6"], dir=[0.6, -1])
T["rainbowMeter"] = {"t0": S["i7"] + 0.2, "t1": S["f0"] + 0.6}
fx("ring", S["i7"] + 0.2, N["i7"], 0.66, 560, 0.42, r=210); sfx(S["i7"] + 0.2, "pop")
act(PIT, "cheer", S["i8"], N["i8"] - 0.4); act(MIM, "cheer", S["i8"], N["i8"] - 0.4); sfx(S["i8"], "yay")
T["titles"].append({"t0": S["i9"] - 0.2, "t1": N["i9"] - 0.1}); sfx(S["i9"] - 0.2, "jingle")

# ============ SCENE 2: tree / RED ============
wipe(S["r0"]); a, b = S["r0"], S["o0"]; scene("tree", a, b)
cut(PIT, a, -1.3, 0, -1.4); key(PIT, S["r0"] + 2.6, -0.02, 0, 0.0, hop=40)
cut(MIM, a, -1.2, 280, -1.3); key(MIM, S["r0"] + 2.8, 0.22, 0, 0.42, arc=80)
apple = prop("apple", a, S["r8"] + 4.0, [K(a, -0.27, 380, -0.2), K(S["r5"] + 0.1, -0.27, 380, -0.2), K(S["r5"] + 1.4, 0.06, 150, 0.12, arc=60)], r=48, wob=True, z=0.5)
act(PIT, "look", S["r1"], N["r1"], dir=[-0.8, -1]); act(MIM, "look", S["r1"], N["r1"], dir=[-0.9, -0.8]); fx("ring", S["r1"] + 0.3, N["r1"], -0.27, 380, -0.2, r=95); sfx(S["r1"] + 0.3, "pop")
apple["keys"].insert(1, K(S["r2"] + 0.2, -0.27, 380, -0.2)); apple["keys"].insert(2, K(S["r2"] + 0.7, -0.27, 380, -0.2, s=1.35))
fx("burst", S["r2"] + 0.5, S["r2"] + 1.7, -0.27, 380, -0.2, cs=[COL["red"], "#fff"])
swatch("r2", COL["red"], 0.6, until=N["r4"] - 0.2); listen("r3"); cheer("r4", COL["red"])
act(PIT, "munch", S["r5"] + 1.6, E["r5"]); fx("notes", S["r5"], N["r5"], 0.0, 300, 0.0); act(MIM, "bounce", S["r5"], E["r5"], h=16)
find("r6", "r7", [{"kind": "banana"}, {"kind": "apple"}, {"kind": "balloon", "r": 70, "dy": -30}], 1)
act(PIT, "cheer", S["r7"], E["r7"]); act(MIM, "cheer", S["r7"], E["r7"])
nums("r8", [0, 1, 2], [COL["red"]] * 3, [-0.42, -0.22, -0.02], 470, [-0.5, 0, 0.5], r=60, hold=wt("r8", NUM, 2) + 0.9)
apple["t1"] = wt("r8", NUM, 2) + 0.4
give("r8", COL["red"], 1, (0.06, 170, 0.12), word_t=wt("r8", NUM, 2) + 0.45)
mood(N["r8"], 0.0); mood(N["r8"] + 1.0, 0.3); fx("hearts", S["r9"], N["r9"], 0.66, 540, 0.42); act(PIT, "cheer", S["r9"], E["r9"]); act(MIM, "cheer", S["r9"], E["r9"])

# ============ SCENE 3: garden / ORANGE ============
wipe(S["o0"]); a, b = S["o0"], S["y0"]; scene("garden", a, b)
cut(PIT, a, -1.3, 0, -1.4); key(PIT, E["o0"], -0.25, 0, -0.35, hop=55)
cut(MIM, a, -1.2, 300, -1.3); key(MIM, E["o0"], 0.35, 0, 0.45, arc=80)
sfx(S["o0"] + 0.9, "boing"); sfx(S["o0"] + 1.6, "boing")
top = prop("carrotTop", S["o1"], S["o3"] + 0.25, [K(S["o1"], 0.05, 0, 0.05)], r=70, z=0.4)
fx("sparkle", S["o1"] + 0.2, N["o1"], 0.05, 60, 0.05, n=8, r=90); sfx(S["o1"] + 0.2, "pop")
key(PIT, S["o2"] - 0.2, -0.25, 0, -0.35); key(PIT, S["o2"] + 0.5, -0.1, 0, -0.18)
act(PIT, "pull", S["o2"] + 0.5, S["o3"] + 0.2); top["acts"] = [{"a": "shake", "t0": S["o2"] + 0.5, "t1": S["o3"] + 0.2}]
act(MIM, "flap", S["o2"], S["o3"])
car = prop("carrot", S["o3"] + 0.2, S["o9"] + 3.0, [K(S["o3"] + 0.2, 0.05, 20, 0.05, s=0.9), K(S["o3"] + 0.8, 0.05, 220, 0.05, s=1.1, arc=120)], r=70, z=2, wob=True)
act(PIT, "surprise", S["o3"] + 0.2, S["o3"] + 1.6); sfx(S["o3"] + 0.2, "boing"); fx("burst", S["o3"] + 0.5, S["o3"] + 1.7, 0.05, 220, 0.05, cs=[COL["orange"], "#fff"])
swatch("o3", COL["orange"], 0.6, until=N["o5"] - 0.2); listen("o4"); cheer("o5", COL["orange"])
car["keys"].append(K(S["o6"] + 0.2, 0.05, 220, 0.05, s=1.1)); car["keys"].append(K(S["o6"] + 1.2, 0.28, 120, 0.25, s=1.0))
act(MIM, "munch", frac("o6", 0.55), E["o6"]); fx("notes", S["o6"], N["o6"], 0.0, 300, 0.0); act(PIT, "bounce", S["o6"], E["o6"], h=16)
find("o7", "o8", [{"kind": "apple"}, {"kind": "grapes", "r": 72}, {"kind": "carrot", "r": 74}], 2)
act(PIT, "cheer", S["o8"], E["o8"]); act(MIM, "cheer", S["o8"], E["o8"])
car["t1"] = frac("o9", 0.6) + 0.1
give("o9", COL["orange"], 2, (0.28, 120, 0.25)); mood(N["o9"] - 0.5, 0.3); mood(N["o9"] + 0.5, 0.45)
fx("swatch", S["o10"] + 0.1, N["o10"] - 0.1, -0.12, 470, -0.32, c=COL["red"], r=70); fx("swatch", S["o10"] + 0.9, N["o10"] - 0.1, 0.12, 470, 0.0, c=COL["orange"], r=70); sfx(S["o10"] + 0.1, "pop"); sfx(S["o10"] + 0.9, "pop")
fx("numeral", wt("o10", NUM, 1) - 0.05 if any(norm(w["w"]) in ("iki", "two") for l in ("tr", "en") for w in CLIP["o10"][l]["words"]) else frac("o10", 0.7), N["o10"] - 0.1, 0.0, 300, 0.32, v=2, c="#FF8A80", r=60)

# ============ SCENE 4: meadow / YELLOW ============
wipe(S["y0"]); a, b = S["y0"], S["g0"]; scene("meadow", a, b)
cut(PIT, a, -0.2, 0, -0.35); cut(MIM, a, 0.1, 0, 0.3)
key(MIM, S["y0"] + 0.8, 0.1, 0, 0.3); key(MIM, S["y0"] + 2.2, 0.25, 320, 0.15, arc=60); key(MIM, E["y0"] + 0.4, 0.42, 300, 0.4)
act(PIT, "look", S["y0"] + 0.8, N["y0"], dir=[0.7, -1])
ban = prop("banana", a, S["y7"] + 3, [K(a, 0.52, 330, 0.55)], r=58, wob=True, z=0.6)
fx("sparkle", S["y1"], N["y1"], 0.52, 330, 0.55, n=10, r=100); sfx(S["y1"] + 0.1, "pop")
key(MIM, S["y1"] + 0.6, 0.48, 300, 0.48); key(MIM, S["y1"] + 2.2, 0.15, 0, 0.32, arc=40)
ban["keys"] += [K(S["y1"] + 0.6, 0.52, 330, 0.55), K(S["y1"] + 2.2, 0.08, 140, 0.05, arc=40)]
swatch("y1", COL["yellow"], 0.62, until=N["y3"] - 0.2); listen("y2"); cheer("y3", COL["yellow"])
SUN = (-0.78, 600, -0.8)
act(PIT, "jump", S["y4"] + 0.6, S["y4"] + 1.4, h=110); fx("ring", S["y4"] + 0.5, frac("y4", 0.55), -0.2, 150, -0.35, r=170); sfx(S["y4"] + 0.6, "boing")
fx("ring", frac("y4", 0.55), N["y4"], SUN[0], SUN[1], SUN[2], r=150); fx("sparkle", frac("y4", 0.55), N["y4"], SUN[0], SUN[1], SUN[2], n=8, r=120)
find("y5", "y6", [{"kind": "frog"}, {"kind": "banana"}, {"kind": "balloon", "r": 70, "dy": -30}], 1)
act(PIT, "cheer", S["y6"], E["y6"]); act(MIM, "cheer", S["y6"], E["y6"])
ban["t1"] = frac("y7", 0.6) + 0.1
give("y7", COL["yellow"], 3, (0.08, 140, 0.05)); mood(N["y7"] - 0.5, 0.45); mood(S["y9"] + 0.3, 0.7)
nums("y8", [0, 1, 2], [COL["red"], COL["orange"], COL["yellow"]], [-0.4, -0.15, 0.1], 470, [-0.55, 0, 0.55], r=70)
fx("hearts", S["y9"] + 0.8, N["y9"], 0.66, 540, 0.42); act(POF, "happy", S["y9"], N["y9"]); act(POF, "bounce", S["y9"] + 0.8, N["y9"], h=14)

# ============ SCENE 5: pond / GREEN ============
wipe(S["g0"]); a, b = S["g0"], S["b0"]; scene("pond", a, b)
cut(PIT, a, -1.3, 0, -1.4); key(PIT, E["g0"], -0.55, 0, -0.45, hop=40)
cut(MIM, a, -1.2, 300, -1.3); key(MIM, E["g0"], -0.3, 0, 0.0, arc=60)
fx("bubbles", S["g0"], N["g1"] + 2, 0.15, 30, 0.0)
LILY = (0.36, 0, 0.3)
prop("lily", a, b, [K(a, *LILY)], r=110, z=0.1)
act(PIT, "look", S["g1"], N["g1"], dir=[1, 0.2]); act(MIM, "look", S["g1"], N["g1"], dir=[1, 0.2]); fx("ring", S["g1"] + 0.2, N["g1"], LILY[0], 50, LILY[2], r=130); sfx(S["g1"] + 0.2, "pop")
frog = prop("frog", S["g2"] - 0.1, S["g8"] + 3.0, [K(S["g2"] - 0.1, LILY[0], -40, LILY[2], s=0.6), K(S["g2"] + 0.5, LILY[0], 55, LILY[2], s=1.0, arc=120)], r=62, z=0.8)
sfx(S["g2"] - 0.1, "splash"); fx("bubbles", S["g2"] - 0.1, S["g2"] + 2.5, LILY[0], 40, LILY[2])
swatch("g2", COL["green"], 0.62, until=N["g4"] - 0.2); listen("g3"); cheer("g4", COL["green"])
# frog hops 3x on the beat words, then puffs while saying ribbit
hop_t = [wt("g5", {"tr": ["zıp"] * 3, "en": ["hop"] * 3}, 0, occ=k) for k in range(3)]
fx_x = [LILY[0], LILY[0] + 0.12, LILY[0]]
for k, ht in enumerate(hop_t):
    frog["keys"].append(K(ht, fx_x[k - 1] if k else LILY[0], 55, LILY[2], s=1.0)); frog["keys"].append(K(ht + 0.4, fx_x[k] + (0.06 if k == 1 else 0), 55, LILY[2] + (0.06 if k == 1 else 0), s=1.0, arc=90)); sfx(ht, "boing")
rib = wt("g5", {"tr": ["vırak"], "en": ["ribbit"]}, 0)
frog["acts"] = [{"a": "puff", "t0": rib, "t1": E["g5"]}, {"a": "talk", "t0": rib, "t1": E["g5"]}]
frog["keys"].append(K(E["g5"], LILY[0], 55, LILY[2]))
find("g6", "g7", [{"kind": "frog"}, {"kind": "apple"}, {"kind": "carrot", "r": 74}], 0)
act(PIT, "cheer", S["g7"], E["g7"]); act(MIM, "cheer", S["g7"], E["g7"])
prop("leaf", S["g8"] + 0.2, frac("g8", 0.65) + 0.1, [K(S["g8"] + 0.2, LILY[0] - 0.05, 120, LILY[2], s=0.7), K(S["g8"] + 0.8, LILY[0] - 0.05, 160, LILY[2])], r=50, z=2)
frog["acts"].append({"a": "talk", "t0": S["g8"], "t1": S["g8"] + 1.2})
give("g8", COL["green"], 4, (LILY[0] - 0.05, 160, LILY[2]), kind="leaf", o={}); mood(N["g8"] - 0.5, 0.7); mood(N["g8"] + 0.5, 0.8)

# ============ SCENE 6: open sky / BLUE ============
wipe(S["b0"]); a, b = S["b0"], S["p0"]; scene("sky", a, b)
cut(PIT, a, -0.3, 0, -0.35); cut(MIM, a, 0.05, 0, 0.35)
bal = prop("balloon", a, S["b8"] + 3, [K(a, -0.75, 60, -0.5), K(E["b0"] + 0.6, -0.3, 400, -0.15)], r=62, z=0.9)
act(PIT, "look", S["b0"] + 0.4, N["b1"], dir=[-0.6, -1]); act(MIM, "look", S["b0"] + 0.4, N["b1"], dir=[-0.9, -1])
bal["keys"].append(K(S["b1"] + 0.2, -0.3, 400, -0.15, s=1.25)); fx("burst", S["b1"] + 0.3, S["b1"] + 1.5, -0.3, 400, -0.15, cs=[COL["blue"], "#fff"]); sfx(S["b1"] + 0.2, "pop")
swatch("b1", COL["blue"], 0.62, until=N["b3"] - 0.2); listen("b2"); cheer("b3", COL["blue"])
ups = [wt("b4", {"tr": ["yukarı"] * 3, "en": ["up"] * 3}, 0, occ=k) for k in range(3)]
for k, ut in enumerate(ups): bal["keys"].append(K(ut + 0.35, -0.3 + 0.08 * (k + 1), 400 + 80 * (k + 1), -0.15 + 0.05 * (k + 1), s=1.25)); sfx(ut, "pop")
act(PIT, "look", S["b4"], N["b4"], dir=[-0.3, -1]); act(MIM, "look", S["b4"], N["b4"], dir=[-0.5, -1])
# Mimi flies up, catches the string, brings it down
key(MIM, S["b5"], 0.05, 0, 0.35); key(MIM, S["b5"] + 1.2, -0.02, 520, 0.0, arc=40)
bal["keys"].append(K(S["b5"] + 1.2, -0.06, 640, -0.0, s=1.25)); bal["keys"].append(K(E["b5"] + 0.4, 0.12, 380, 0.2, s=1.1))
key(MIM, E["b5"] + 0.4, 0.15, 200, 0.25); key(MIM, N["b5"], 0.15, 200, 0.25)
act(MIM, "flap", S["b5"], N["b5"]); sfx(S["b5"] + 1.2, "tweet"); fx("hearts", E["b5"] - 0.6, N["b5"], 0.15, 300, 0.25)
find("b6", "b7", [{"kind": "grapes", "r": 72}, {"kind": "carrot", "r": 74}, {"kind": "balloon", "r": 70, "dy": -30}], 2)
key(MIM, S["b7"], 0.15, 0, 0.32); act(PIT, "cheer", S["b7"], E["b7"]); act(MIM, "cheer", S["b7"], E["b7"])
bal["keys"].append(K(S["b7"], 0.12, 300, 0.25, s=1.0))
bal["t1"] = frac("b8", 0.6) + 0.1
give("b8", COL["blue"], 5, (0.12, 300, 0.25)); mood(N["b8"] - 0.5, 0.8); mood(N["b8"] + 0.5, 0.9)

# ============ SCENE 7: vine / PURPLE ============
wipe(S["p0"]); a, b = S["p0"], S["f0"]; scene("vine", a, b)
cut(PIT, a, -1.3, 0, -1.4); key(PIT, E["p0"] - 0.6, -0.12, 0, -0.32, hop=40)
cut(MIM, a, -1.2, 300, -1.3); key(MIM, E["p0"] - 0.4, 0.3, 0, 0.36, arc=60)
gr = prop("grapes", a, S["p7"] + 3, [K(a, 0.15, 370, 0.12)], r=55, wob=True, z=0.6)
gr["keys"] += [K(S["p1"] + 0.2, 0.15, 370, 0.12), K(S["p1"] + 0.8, 0.15, 360, 0.12, s=1.35)]
fx("burst", S["p1"] + 0.5, S["p1"] + 1.7, 0.15, 370, 0.12, cs=[COL["purple"], "#fff"]); sfx(S["p1"] + 0.3, "pop")
act(PIT, "look", S["p1"], N["p1"], dir=[0.6, -1]); act(MIM, "look", S["p1"], N["p1"], dir=[-0.5, -1])
SWP = dict(SW); SW.update(x=-0.45, y=430, px=-0.0)
swatch("p1", COL["purple"], 0.62, until=N["p3"] - 0.2); listen("p2"); cheer("p3", COL["purple"])
SW.update(SWP)
nums("p4", [0, 1, 2], [COL["purple"]] * 3, [-0.05, 0.15, 0.35], 520, [-0.45, 0.0, 0.45], r=56)
find("p5", "p6", [{"kind": "balloon", "r": 70, "dy": -30}, {"kind": "grapes", "r": 72}, {"kind": "apple"}], 1)
act(PIT, "cheer", S["p6"], E["p6"]); act(MIM, "cheer", S["p6"], E["p6"])
gr["keys"] += [K(S["p7"], 0.15, 360, 0.12, s=1.35)]
gr["t1"] = frac("p7", 0.6) + 0.1
give("p7", COL["purple"], 6, (0.15, 360, 0.12), kind="grapes", o={}); mood(N["p7"] - 0.8, 0.9); mood(N["p7"], 1.0)

# ============ SCENE 8: finale rainbow ============
wipe(S["f0"]); a = S["f0"]; scene("sky", a, TOTAL + 1, 1.0, 1.03)
cut(PIT, a, -0.2, 0, -0.32); cut(MIM, a, 0.2, 0, 0.32)
cut(POF, a, 0.0, 600, 0.0)
T["bigRainbow"] = {"t0": S["f0"] + 0.6}; sfx(S["f0"] + 0.6, "rainbow")
act(PIT, "look", S["f0"], N["f0"], dir=[0, -1]); act(MIM, "look", S["f0"], N["f0"], dir=[0, -1])
fx("sparkle", S["f0"] + 1.0, N["f1"], 0.0, 400, 0.0, n=14, r=420)
act(POF, "happy", S["f1"], N["f8"]); act(POF, "bounce", S["f1"], E["f1"], h=20); fx("hearts", S["f1"], N["f1"], 0.0, 700, 0.0); cheer("f1", "#FF8A80")
fx("notes", S["f2"], N["f5"], 0.0, 260, 0.0)
# rainbow band anchor points (landscape radius 430+, portrait 280+) for bursts/numerals: spread along the arc
import math
def band_pt(i, ang):
    r_l = 340 * 1.25 + (5 - i) * 55; r_p = 200 * 1.45 + (5 - i) * 49.3   # px radius (kit: r0*k + band*bw, bw = 44k / 34k)
    x = -math.cos(ang) * r_l / 780; y = (math.sin(ang) * r_l - 40) / 1.25
    angp = math.radians(40 + (math.degrees(ang) - 20) * 100 / 140); px = -math.cos(angp) * r_p / 420
    return x, y, px, (math.sin(angp) * r_p - 40) / 1.45
for song in ("f3", "f5"):
    for k in range(6):
        tt = wt(song, COLW, k)
        ang = math.radians(25 + k * 26)
        x, y, px, ypp = band_pt(k, ang)
        fx("burst", tt, tt + 1.2, x, y, px, cs=[CL[k], "#fff"], n=10, r=120, py=ypp); sfx(tt, "chime_soft")
    act(PIT, "bounce", S[song], E[song], h=22); act(MIM, "bounce", S[song] + 0.25, E[song], h=22); act(MIM, "flap", S[song], E[song])
act(PIT, "wave", S["f4"], N["f4"], side="r"); act(MIM, "wave", S["f4"], N["f4"], side="l")
for k in range(6):
    beat = "f6" if k < 3 else "f7"
    tt = wt(beat, NUM, k) - 0.05
    ang = math.radians(20 + k * 28); x, y, px, ypp = band_pt(k, ang)
    fx("numeral", tt, N["f8"] - 0.2, x, y, px, v=k + 1, c=CL[k], r=46, py=ypp); sfx(tt, "pop")
fx("numeral", S["f8"] + 0.1, N["f8"] - 0.1, 0.0, 300, 0.0, v=6, c="#FF8A80", r=95); fx("confetti", S["f8"], S["f8"] + 4, 0, 0, cs=CL, n=70); sfx(S["f8"], "yay")
act(PIT, "cheer", S["f8"], E["f8"]); act(MIM, "cheer", S["f8"], E["f8"])
act(PIT, "point", S["e0"], N["e0"], side="r"); fx("swatch", S["e0"] + 1.0, N["e0"] - 0.1, 0.42, 300, 0.0, c=COL["red"], r=80); fx("ring", S["e0"] + 1.0, N["e0"] - 0.1, 0.42, 300, 0.0, r=120); sfx(S["e0"] + 1.0, "pop")
for k in range(5):
    tt = S["e1"] + 0.3 + k * 0.35; fx("numeral", tt, N["e1"] - 0.1, -0.5 + k * 0.25, 340, -0.84 + k * 0.42, v=k + 1, c=[COL["red"], COL["yellow"], COL["blue"], COL["green"], COL["purple"]][k], r=56); sfx(tt, "pop")
act(PIT, "wave", S["e2"], TOTAL, side="r"); act(MIM, "wave", S["e2"], TOTAL, side="l"); act(POF, "bounce", S["e2"], TOTAL, h=14)
fx("hearts", S["e2"], TOTAL, 0.0, 250, 0.0)
T["wipes"].append(round(TOTAL - 0.05, 3))
# sun always present (top-left), drawn as a prop behind everything
T["props"].insert(0, {"kind": "sun", "t0": -1, "t1": TOTAL + 2, "keys": [K(0, SUN[0], SUN[1], SUN[2])], "r": 70, "z": -2, "pin": 0.01})
for A in (PIT, MIM, POF): A["keys"].sort(key=lambda k: k["t"]); A["acts"].sort(key=lambda a: a["t0"])
for P in T["props"]: P["keys"].sort(key=lambda k: k["t"])
T["rainbow"].sort(key=lambda r: r["t"]); POF["mood"].sort(key=lambda m: m["t"])
T["fps"] = 15
json.dump(T, open("timeline.json", "w"))
json.dump({"S": S, "E": E, "N": N, "TOTAL": TOTAL, "LEAD": LEAD, "order": ORDER}, open("timing.json", "w"), indent=0)
print("TOTAL", TOTAL, "s; scenes", len(T["scenes"]), "fx", len(T["fx"]), "props", len(T["props"]))
