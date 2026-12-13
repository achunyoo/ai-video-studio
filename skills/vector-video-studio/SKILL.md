---
name: vector-video-studio
description: Build or revise short-form videos in this repository using its project schema, code-driven vector scenes, measured speech timing, beat-aware music, and render pipeline.
---

# Vector Video Studio

Use the repository's project file as the source of truth. Start with `node studio/cli.mjs doctor`; edit `projects/studio-starter/project.json` (or a copied project), then run the applicable `init`, `validate`, `prepare`, `music`, `render`, or `build` commands. Run `catalog` and `benchmark` when choosing components or checking the renderer ceiling. Follow CLI help and project validation errors; do not invent a parallel command protocol.

Create characters, backgrounds, props, and motion with SVG/React or deterministic procedural 3D. Do not install or invoke image-generation skills, use image models, or source raster art for authored scenes. Keep reusable composition, cast, palette, typography, transitions, and motion in the studio UI/component library.

Generate the actual TTS before fixing scene durations. Use measured speech timing to lay out narration, captions, and shot boundaries; if narration changes, remeasure and rerender. Keep music and picture on one beat grid derived from BPM, meter, and FPS (`framesPerBeat = fps * 60 / bpm`); let an Agent select a documented music preset and instrument palette, then render through the shared music command. Leave room for voice intelligibility in final mixing.

Review representative frames and the decoded final video, including frame count, caption bounds, and audio sync. Describe 3D/effects capabilities from implemented components or benchmark evidence, not assumptions.
