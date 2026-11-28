"""Cut a chunk take into per-beat clips from a forced-alignment words.json (lines separated by "[long pause]").
Usage: cut.py beats.py <lang> <chunk> <in.mp3> <words.json> <outdir>"""
import sys, json, subprocess, importlib.util, os
bp, lang, ch, mp3, wj, outd = sys.argv[1:7]
spec = importlib.util.spec_from_file_location("beats", bp); M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
beats = [b for b in M.B if b[1] == ch]
words = json.load(open(wj))["words"]
lines, cur = [], []
i = 0
while i < len(words):
    w = words[i]["text"]
    if w == "[long" and i + 1 < len(words) and words[i + 1]["text"].startswith("pause"):
        lines.append(cur); cur = []; i += 2; continue
    istag = w.startswith("[") and w.endswith("]")
    if (not istag or w in ("[giggles]", "[laughs]", "[gasps]")) and words[i]["type"] == "word": cur.append(words[i])
    i += 1
lines.append(cur)
assert len(lines) == len(beats), (len(lines), len(beats))
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3], capture_output=True, text=True).stdout)
os.makedirs(outd, exist_ok=True); res = []
for k, (b, ws) in enumerate(zip(beats, lines)):
    a = max(0, ws[0]["start"] - 0.05)
    nxt = lines[k + 1][0]["start"] if k + 1 < len(lines) else dur
    e = min(nxt - 0.03, ws[-1]["end"] + 0.18, dur)
    out = f"{outd}/{b[0]}_{lang}.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-to", f"{e:.3f}", "-i", mp3, "-ac", "1", "-ar", "48000", "-af", "afade=t=in:d=0.015,areverse,afade=t=in:d=0.05,areverse", out])
    # word timings relative to clip start (for numeral pops etc.)
    res.append({"id": b[0], "d": round(e - a, 3), "words": [{"w": x["text"], "t0": round(x["start"] - a, 3), "t1": round(x["end"] - a, 3)} for x in ws]})
json.dump(res, open(f"{outd}/cut_{lang}_{ch}.json", "w"), ensure_ascii=False)
print(lang, ch, " ".join(f"{r['id']}:{r['d']}" for r in res))
