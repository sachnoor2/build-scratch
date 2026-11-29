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

## Render

- GitHub Actions dispatch is not available to this account's GitHub App (`Resource not accessible by
  integration` on both repo creation and `workflow_dispatch`), so the film was rendered in-session with
  the sandbox's Chrome for Testing, in 11 frame chunks, then concatenated and muxed with the narration.
- 3040 frames, 720x1280, 30 fps, h264 + aac, 101.33 s.
- QA: PASS — h264/aac, duration 101.33 vs 101.33, audio mean -21.4 dB peak -6.4 dB, 0 black segments.
- Motion check: mean abs diff between mid-frame and mid+12 for all 16 shots is 0.98-11.65, so no shot is a still.
- Layout checked frame by frame: 16 scene frames pulled from the MP4 and viewed; clipped text, a
  crescent that rendered as a circle, and two counters out of sync were fixed and re-rendered.
