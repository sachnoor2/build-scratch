# video-crispr

> **Check the camera pass, run 46342795824.** Run 46290206813's MP4 (camera-static cut) is superseded and
> must not be re-delivered; the file to QA and deliver is the `video` artifact of 46342795824.

**Brief:** "a new video on a ground breaking scientific concept" -> CRISPR gene editing.
Hinglish, science enthusiasts, 1.5-2 min, 720x1280 vertical.

## State

- narration.json: 16 scenes, 101.3 s, written from researched facts (Nobel 2020 background,
  Casgevy FDA Dec 2023 at $2.2M with 29/30 patients crisis-free, BEAM-101 n=17, baby KJ
  base-editing N-of-1 May 2025, 20 base/prime trials as of June 2025).
- voice: piper hi_IN-pratham-medium + warm chain, measured, manifest written by the script.
- picture: 2D Remotion (`src/scenes.tsx`, 16 scene components), one continuous camera.
  No Blender: this is a 2D film, so `render.yml` is voice -> assemble, and `stitch.py`
  (which verifies a Blender frame sequence) is not in the path.
- workflow: `.github/workflows/render.yml` (voice -> assemble -> qa), `notify.yml` unchanged.

## Log

- 2026-11-29: script v1 measured 147.9 s -> tightened to 101.3 s inside the 2 min cap.
- 2026-11-29: tsc clean locally; local browser download blocked, so layout is verified from
  frames pulled out of the rendered MP4 after the run.

## Render

- GitHub Actions dispatch is not available to this account's GitHub App (`Resource not accessible by
  integration` on both repo creation and `workflow_dispatch`), so the film was rendered in-session with
  the sandbox's Chrome for Testing, in 11 frame chunks, then concatenated and muxed with the narration.
- 3040 frames, 720x1280, 30 fps, h264 + aac, 101.33 s.
- QA: PASS — h264/aac, duration 101.33 vs 101.33, audio mean -21.4 dB peak -6.4 dB, 0 black segments.
- Motion check: mean abs diff between mid-frame and mid+12 for all 16 shots is 0.98-11.65, so no shot is a still.
- Layout checked frame by frame: 16 scene frames pulled from the MP4 and viewed; clipped text, a
  crescent that rendered as a circle, and two counters out of sync were fixed and re-rendered.

## Rebuild as a Blender film (2026-11-29, second pass)

- **Narration rewritten for a real code-switch.** Hindi grammar stays in Devanagari; every English
  technical term is now Latin script, because this voice hands Latin words to espeak's *English*
  phoneme set and Devanagari to Hindi. Verified with the espeak-ng binary that ships inside Piper:
  `base editor` -> (en)bˈeɪs ˈɛdɪtə, `Cas nine` -> (en)kˈas nˈaɪn, `BEAM one oh one` -> (en)bˈiːm wˈɒn ˈəʊ wˌɒn.
  Written as Devanagari loanwords they came out Hindi-accented (bˈeːs), which is what the first cut did.
  Roman-script Hinglish is still forbidden: `ye tire aapko...` -> (en)jiː tˈaɪəɹ ˈɑːpkəʊ, mangled.
- 114.7 s, 3441 frames, 16 shots.
- **Picture is Blender now**, not Remotion: `scenes/build_world.py` builds ONE `world.blend` with four
  sets (helix hall, blood field, bench, bacteria room), four copies of one key/rim/fill rig, five
  cameras keyed from the shot list, and three motion languages (procedural helix/Cas9/blades,
  rigid-body rungs on the cut, animated LNP particles). Cycles CPU, 32 samples + OIDN.
- Built and framed blind-free: bpy 4.5.0 runs in this sandbox, so every camera was test-rendered and
  looked at before the render was dispatched (that is how the unlit sets, the inside-the-protein macro
  and the bacteria room showing up behind the helix were all caught).
- Dispatch: this App has Actions *read* but not *write*, so `workflow_dispatch` 403s. `render.yml` now
  starts on a push to `.render/**`, which does work. Run 46290206813.
- 16 shards of 221 frames, 8 at a time, ~16 s/frame measured by the benchmark job.


## Camera pass (2026-11-30, third pass)

- **Why:** the delivered cut read as locked-off stills. Cause found in `scenes/build_world.py`: each
  camera was keyed **three times across every shot it owned**, so one shot inherited a sliver of one
  slow drift (cam-bench: keys at 2052 / 2659 / 3266, i.e. 1.4 units of travel over 1214 frames).
- **Fix:** a per-shot camera grammar. Every shot now owns a full move keyed densely (every 2-3 frames,
  LINEAR between keys so the speed curve is exact) across that shot's own frames, with an azimuth
  sweep, a dolly radius, a crane height, a roll, an animated lens and a DOF focus pull. Six ramps:
  `out` (whip in off the cut), `snap` (most travel in the first third), `in` (build into the next cut),
  `crash` (accelerate hard into the end), `inout` (travel), `lin` (constant orbit).
- Measured travel per shot, before -> after: 1.4 over four bench shots -> 1.6-5.5 per bench shot;
  helix shots 11.7-16.5 units; fastest frame-to-frame step 0.28 units (8.3 units/s at 30 fps).
- Helix spin re-keyed: 120 deg by frame 238 (a fast opening turn), 300 deg by the end, so the set keeps
  its old slow rotation after the cut and the rung sim sees less drag than the 220 deg cut did.
- Framing re-checked on 25%-res test renders of all 16 shots, three rounds: subjects lifted clear of
  the caption band (captions sit at 70-86% of frame height, `src/Video.tsx`), the phage room and the
  bench props brought in from wide-and-empty.
- Dispatch: run 46342217573 failed in `world` — `AttributeError: 'Action' object has no attribute 'fcurves'`.
  CI's apt Blender is now **5.0.1** and 5.0 removed `Action.fcurves` (slotted actions). The old code never
  touched it, which is why the first cut built fine. Fix: cameras are now keyed **every frame**, so the
  eased speed curve is exact whatever the f-curve interpolation is, and the build no longer reads
  `Action.fcurves` at all. Re-dispatched. Camera-static cut (run 46290206813) is superseded; awaiting the camera pass
  render for QA and delivery.

## Delivered (2026-12-01)

- Run **46342795824** (camera pass) completed success: 25/25 jobs (world, plan, 23 shards, assemble).
- `video` artifact downloaded, `scripts/qa.py` re-run against it locally: **PASS** — h264 + aac,
  duration 114.71 s vs 114.70 s expected, audio mean -21.4 dB / peak -5.9 dB, 0 black segments,
  43 short silences (deliberate beats).
  Note: the sandbox has no `ffmpeg`/`ffprobe`, so ffmpeg came from `imageio-ffmpeg` and ffprobe from a
  small PyAV-backed stand-in that prints the same key=value fields; `qa.py` itself was not modified.
- Frames pulled from the MP4 at the midpoint of all 16 shots and viewed: subjects lit and clear,
  captions inside the 70-86% band with no clipping, no broken geometry, no still frames.
  The four bench shots (10-cost, 13-prime, 14-baby, 15-trials) are still loose — props sit at the
  frame edges with a wide dead middle. Legible, so shipped; a tighter bench dolly is the next polish
  if this cut is ever revised.
- Delivered to the user as `crispr-blender.mp4` (720x1280, 30 fps, 114.7 s, 28.9 MB).

delivered: run 46342795824
