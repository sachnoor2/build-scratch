# video-crispr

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
