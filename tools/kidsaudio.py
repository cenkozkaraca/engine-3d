"""Kids episode audio: original gentle music bed + soft SFX + per-language voice placement -> master wav (-14 LUFS).
Usage: kidsaudio.py <epdir> <lang> <out.wav>
Reads epdir/timeline.json (sfx, dur), epdir/timing.json (beat starts), epdir/clips/<id>_<lang>.wav"""
import sys, json, wave, subprocess, numpy as np
ep, lang, out = sys.argv[1:4]
T = json.load(open(f"{ep}/timeline.json")); TM = json.load(open(f"{ep}/timing.json"))
SR = 48000; DUR = T["dur"]; n = int(DUR * SR) + SR
R = np.random.default_rng(7)
mid = lambda m: 440 * 2 ** ((m - 69) / 12)
def env(N, a=0.005, d=6.0):
    t = np.arange(N) / SR; e = np.exp(-t * d); A = int(a * SR); e[:A] *= np.linspace(0, 1, A); return e
def tone(f, dur, d=6.0, h=(1, 0.3, 0.1), a=0.005):
    N = int(dur * SR); t = np.arange(N) / SR
    return env(N, a, d) * sum(g * np.sin(2 * np.pi * f * (k + 1) * t) for k, g in enumerate(h))
def put(buf, s, at, g=1.0):
    i = int(at * SR)
    if i < 0: s = s[-i:]; i = 0
    if i >= len(buf): return
    j = min(len(buf), i + len(s)); buf[i:j] += g * s[: j - i]
# ---------------- music: C major, 96 bpm, ukulele-ish plucks + soft bass + glockenspiel motif ----------------
bpm = 96; beat = 60 / bpm; bars = int(DUR / (4 * beat)) + 2
prog = [(60, [0, 4, 7]), (55, [0, 4, 7]), (57, [0, 3, 7]), (53, [0, 4, 7])]  # C G Am F
motifs = [[0, 2, 4, 7, 4, 2], [7, 9, 7, 4, 2, 0], [4, 4, 7, 9, 7, 4], [2, 4, 2, 0, -1, 0]]
scale = {0: 72, 2: 74, 4: 76, 7: 79, 9: 81, -1: 71}
m = np.zeros(n)
for b in range(bars):
    root, ch = prog[b % 4]; t0 = b * 4 * beat
    put(m, tone(mid(root - 24), 1.6, d=2.5, h=(1, 0.2)), t0, 0.55); put(m, tone(mid(root - 17), 1.0, d=3, h=(1, 0.2)), t0 + 2 * beat, 0.35)
    for k in range(8):  # strum pattern on 8ths
        if k in (1, 5): continue
        for j, iv in enumerate(ch): put(m, tone(mid(root + iv), 0.5, d=7, h=(1, 0.45, 0.15)), t0 + k * beat / 2 + j * 0.012, 0.16 if k % 2 == 0 else 0.1)
    if b % 2 == 1:  # glockenspiel motif every other bar
        mo = motifs[(b // 2) % 4]
        for k, deg in enumerate(mo): put(m, tone(mid(scale[deg] + 12), 0.9, d=4, h=(1, 0, 0.25, 0, 0.08)), t0 + k * beat * 0.66, 0.12)
    for k in range(8):  # soft shaker
        N = int(0.05 * SR); x = R.normal(0, 1, N) * np.exp(-np.arange(N) / SR * 70); put(m, x, t0 + k * beat / 2 + beat / 4, 0.025)
fade = np.ones(n); L = int(2.5 * SR); end = int(DUR * SR); fade[end - L:end] = np.linspace(1, 0, L); fade[end:] = 0; fade[: int(1.0 * SR)] = np.linspace(0, 1, int(1.0 * SR)); m *= fade
# ---------------- sfx ----------------
def noise_band(dur, fc, bw, shape="hann"):
    N = int(dur * SR); X = np.fft.rfft(R.normal(0, 1, N)); fr = np.fft.rfftfreq(N, 1 / SR); X *= np.exp(-((fr - fc) / bw) ** 2); y = np.fft.irfft(X, N); y /= np.abs(y).max() + 1e-9
    return y * np.sin(np.linspace(0, np.pi, N)) ** 2
def sweep(f0, f1, dur, d=8):
    N = int(dur * SR); t = np.arange(N) / SR; f = f0 * (f1 / f0) ** (t / dur); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(N, 0.004, d)
def arp(notes, step, d=5, h=(1, 0, 0.3, 0, 0.1)):
    y = np.zeros(int((step * len(notes) + 1.0) * SR))
    for k, nn in enumerate(notes): put(y, tone(mid(nn), 1.0, d=d, h=h), k * step)
    return y
SFX = {
    "pop": lambda: sweep(500, 1100, 0.12, 30), "whoosh": lambda: noise_band(0.55, 1500, 900), "swoosh": lambda: noise_band(0.7, 900, 700) * 0.8,
    "chime": lambda: arp([84, 88, 91, 96], 0.07), "chime_soft": lambda: tone(mid(88), 0.8, d=5, h=(1, 0, 0.3)) * 0.6, "sparkle": lambda: arp([91, 96, 100, 103], 0.05, d=7),
    "yay": lambda: arp([72, 76, 79, 84], 0.06, d=4) * 0.8, "boing": lambda: sweep(180, 520, 0.28, 9), "tweet": lambda: sweep(2200, 3400, 0.09, 20) + np.pad(sweep(2400, 3600, 0.09, 20), (int(0.12 * SR), 0))[: int(0.09 * SR)],
    "splash": lambda: noise_band(0.5, 700, 900) * np.exp(-np.arange(int(0.5 * SR)) / SR * 5), "jingle": lambda: arp([72, 76, 79, 84, 88, 91], 0.09, d=4),
    "rainbow": lambda: arp([72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96], 0.12, d=3),
}
GAIN = {"pop": 0.35, "whoosh": 0.35, "swoosh": 0.3, "chime": 0.35, "chime_soft": 0.25, "sparkle": 0.3, "yay": 0.3, "boing": 0.3, "tweet": 0.25, "splash": 0.35, "jingle": 0.35, "rainbow": 0.35}
s = np.zeros(n)
for e in T.get("sfx", []):
    y = SFX[e["k"]](); put(s, y / (np.abs(y).max() + 1e-9), e["t"], GAIN[e["k"]])
# ---------------- voice ----------------
def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)
v = np.zeros(n)
for i in TM["order"]: put(v, load(f"{ep}/clips/{i}_{lang}.wav"), TM["S"][i], 1.0)
def rms_active(x, blk=0.1):
    B = int(blk * SR); k = len(x) // B; r = np.sqrt((x[: k * B].reshape(k, B) ** 2).mean(1) + 1e-12); keep = r > r.max() * 0.05; return np.sqrt((r[keep] ** 2).mean())
gv = rms_active(v); m *= (gv * 10 ** (-17 / 20)) / rms_active(m); s *= (gv * 10 ** (-9 / 20)) / (rms_active(s) + 1e-9)
# gentle ducking of music under speech
B = int(0.05 * SR); k = len(v) // B; vr = np.sqrt((v[: k * B].reshape(k, B) ** 2).mean(1)); act = (vr > gv * 0.15).astype(float)
duck = np.repeat(np.convolve(act, np.ones(8) / 8, "same"), B); duck = np.pad(duck, (0, n - len(duck)), constant_values=0)[:n]
m *= 1 - 0.35 * np.clip(duck, 0, 1)
mix = v + m + s; mix /= max(1.0, np.abs(mix).max() / 0.95)
tmp = out + ".raw.wav"
w = wave.open(tmp, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix[: int((DUR) * SR)], -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
I = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", tmp, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
Iv = float([l for l in I.split("Summary:")[1].splitlines() if "I:" in l][0].split()[1])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", f"volume={-12.9 - Iv}dB,alimiter=limit=0.89:level=false:attack=5:release=60", "-ar", "48000", "-ac", "2", out])
print(lang, "audio", out, "pre-I", Iv)
