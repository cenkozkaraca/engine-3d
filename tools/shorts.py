"""Build Shorts: python3 tools/shorts.py ep01 -> renders portrait frames per segment & muxes TR/EN audio from episode mixes."""
import json, subprocess, sys, os
ep = sys.argv[1]; TM = json.load(open(f"{ep}/timing.json")); S, N = TM["S"], TM["N"]
SH = {
 "short1": [(S["r6"] - 0.25, N["r6"] - 0.05), (S["r1"] - 0.3, N["r4"] - 0.05), (S["r6"] - 0.25, N["r9"])],
 "short2": [(S["g1"] - 0.3, N["g8"])],
 "short3": [(S["f0"] + 0.0, N["f5"])],
 "short4": [(S["o2"] - 0.3, N["o9"])],
}
FPS = 30
for name, segs in SH.items():
    if len(sys.argv) > 2 and name not in sys.argv[2:]: continue
    parts = []
    for k, (a, b) in enumerate(segs):
        d = f"work/fr_{name}_{k}"
        r = subprocess.run(["node", "tools/render.mjs", "web", f"{ep}/timeline_shorts.json", d, "1080", "1920", str(FPS), f"{a:.3f}", f"{b:.3f}", "460"], capture_output=True, text=True); print(name, k, r.stdout.strip().splitlines()[-1])
        f0 = round(a * FPS); f1 = round(b * FPS)
        v = f"work/{name}_{k}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-start_number", str(f0), "-i", f"{d}/f%05d.jpg", "-frames:v", str(f1 - f0 + 1), "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p", v])
        parts.append((v, f0 / FPS, (f1 + 1) / FPS))
    for lang in ("tr", "en"):
        ins, fl = [], []
        for k, (v, a, b) in enumerate(parts):
            ins += ["-i", v, "-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", f"work/ep01_{lang}.wav"]
            dd = b - a
            fl.append(f"[{2*k+1}:a]afade=t=in:d=0.12,afade=t=out:st={dd - 0.2:.3f}:d=0.2[a{k}]")
        n = len(parts); cat_in = "".join(f"[{2*k}:v][a{k}]" for k in range(n))
        fl.append(f"{cat_in}concat=n={n}:v=1:a=1[v][a]")
        out = f"out/renkler_{name}_{lang}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fl), "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out])
        dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], capture_output=True, text=True).stdout.strip()
        print(out, dur)
