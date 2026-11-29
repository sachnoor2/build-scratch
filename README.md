# video-crispr

A 101-second vertical explainer on CRISPR gene editing, in Hinglish, built from the
`sachnoor2/video-3d-template` skeleton.

- **Format:** 720x1280, 30 fps, 3040 frames, h264 + aac.
- **Voice:** piper `hi_IN-pratham-medium` through `scripts/hinglish_voice.py`.
- **Picture:** 2D Remotion — 16 scene components in `src/scenes.tsx`, one continuous
  camera push (`src/Video.tsx`), captions burned in word by word.
- **Render:** `.github/workflows/render.yml` → voice job, then assemble (typecheck, render, QA).
  `notify.yml` reports the outcome.

Scene length comes from `src/manifest.json`, which `hinglish_voice.py` writes from measured
audio. Never edit those numbers by hand.
