# kids-kit v1 — "Pıtır'ın Maceraları 1-2-3" (2-6 yaş, TR + EN)

Flat 2D kit for the kids channel. Same world, same characters in every episode. Read KARAKTERLER (Drive) first.

## Layout
```
web/kit.js        characters (pitir, mimi, pofi), props, backgrounds, fx, find-cards, title badge, wipes; timeline evaluator
web/index.html    loads timeline.json, exposes window.renderAt(t) -> jpeg dataURL
web/LuckiestGuy.ttf  numerals font (OFL)
tools/render.mjs  node tools/render.mjs web <timeline.json> <outdir> <w> <h> <fps> <t0> <t1> [maxSeconds]   (resumes; ~0.035 s/frame)
tools/shots.mjs   node tools/shots.mjs web <timeline.json> <outdir> <w> <h> t1,t2,...   (QA stills)
tools/sheet.py    python3 tools/sheet.py <dir> <out.jpg> [cols] [tile_w]   (contact sheet)
tools/cut.py      cut a narration chunk into per-line clips from ElevenLabs forced-alignment words.json
tools/kidsaudio.py  original music bed + SFX + voice placement -> -14 LUFS wav per language
tools/shorts.py   re-renders beat ranges in 1080x1920 and muxes TR/EN audio from the episode mixes
ep01/beats.py     example script: (id, chunk, gap_after, tr, en); `python3 beats.py tr A` prints the chunk prompt
ep01/build.py     example storyboard -> timeline.json + timing.json (READ THIS: it is the pattern for new episodes)
```
Run from the kit root with `ln -s <histora-engine>/histora-3d/node_modules node_modules` (playwright 1.59) and
Chromium at /opt/pw-browsers/chromium-1243/chrome-linux64/chrome.

## Pipeline per episode (what episode 1 did)
1. `epNN/beats.py`: one teaching goal, ~70-80 short lines, chunks A-E (~10-20 lines each). Lines separated by
   " [long pause] " in each chunk prompt. Turkish written natively (not translated). Call-and-response lines get gap 2.0 s,
   find questions 2.5 s.
2. ElevenLabs: `creative_create_flow`, then 5 chunks x 2 languages with `creative_generate_speech`
   (eleven_v4, voice_id from SES SEÇİMİ, generations_count 1, never retry). Then `creative_transcribe_audio`
   (eleven_scribe_v1, connect_from = the speech node id; costs 0 credits) -> it returns forced-alignment word times;
   curl `source.url` (mp3) and `words_download_url` into epNN/vo/<lang>_<chunk>.mp3 / words_<lang>_<chunk>.json.
   `python3 ../tools/cut.py beats.py <lang> <chunk> vo/<lang>_<chunk>.mp3 vo/words_<lang>_<chunk>.json clips`
   (silence-based splitting was unreliable, use the transcripts).
3. `build.py`: beat start S[id] = previous + max(tr, en) + gap. Write scenes/actors/props/fx against S/E/N and
   `wt()` (word times, min of both languages) so numerals pop on the counted word in either language.
   Every scene change: `wipe(S[id])` and `cut()` keys for actors (prevents sliding between scenes).
   Portrait: give `px` (and `py` for fx) where the landscape x would not fit 1080 wide.
4. QA: shots.mjs at 20-25 key times in 1920x1080 AND 1080x1920, look at the contact sheets.
5. Render 30 fps full episode (~6 min), `kidsaudio.py` per language, encode video once (crf 24) and mux each language.
6. Shorts: edit SH in tools/shorts.py (beat ranges; remove wipes at a short's first frame via timeline_shorts.json).
7. Thumbnails: tiny custom timeline (see ep01/thumb.json), render 1920x1080 -> 1280x720 and 1080x1920.

## Timeline JSON (kit.js)
- scenes [{bg: home|tree|garden|meadow|pond|vine|sky, t0, t1, z0, z1}]
- actors {pitir|mimi|pofi: {keys:[{t,x,y,px,s,hop,arc}], acts:[{a,t0,t1,...}], t0,t1, mood (pofi 0 sad..1 happy)}}
  acts: wave(side), cheer, jump(h), listen(side), point(side), pull, talk, munch, surprise, look(dir), bounce(h), flap, happy
- props [{kind, t0, t1, keys, r, z, wob, o, acts(puff/talk/shake/spin)}]
  kinds: apple carrot carrotTop banana balloon grapes leaf frog lily sun swatch numeral note
- fx [{type: burst|sparkle|confetti|notes|hearts|swatch|numeral|ring|bubbles, t0, t1, x, y, px, py, c, cs, n, r, v}]
- finds [{t0, t1, tAns, items:[{kind, r, dy}], correct}]  (screen-space 3-card game; portrait stacks vertically)
- titles [{t0,t1}] series sting; wipes [t]; rainbow [{t,n}] meter over Pofi; rainbowMeter {t0,t1}; bigRainbow {t0}
- sfx [{t, k}] k: pop whoosh swoosh chime chime_soft sparkle yay boing tweet splash jingle rainbow
x is -1..1 of the landscape spread, y is design px above the ground line (scaled by k: 1.25 landscape, 1.45 portrait).

## Ideas for next episodes
Pofi's rainbow can stay as the series' "reward meter" (e.g. 10 stars for numbers). Add new props/backgrounds in kit.js,
keep the palette and character code unchanged so the world stays identical.
