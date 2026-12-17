---
name: vector-video-studio
description: Build or revise short-form videos in this repository using its project schema, code-driven vector scenes, measured speech timing, beat-aware music, and render pipeline.
---

# Vector Video Studio

Use the repository's project file as the source of truth. Start with `node studio/cli.mjs doctor`; edit `projects/studio-starter/project.json` (or a copied project), then follow the gated pipeline in order: `init`, `validate`, `review-script`, `approve-script`, `mvp`, `approve-mvp`, `prepare`/`music`, `render`/`build`. `review-script` and `approve-script` lock the script before any TTS is synthesized; `mvp` renders a sample (default 15 s, 540 px, dry audio) and `approve-mvp` is required before the full `build`. For incremental delivery, `render-scene --scenes=id1,id2 [--force]` re-renders only the named scenes (unchanged scenes are reused by hash) and `assemble` concatenates them, re-mixes audio and verifies; prefer these over a full rebuild when only part of the film changes. Run `catalog` and `benchmark` when choosing components or checking the renderer ceiling. Follow CLI help and project validation errors; do not invent a parallel command protocol.

Create characters, backgrounds, props, and motion with SVG/React or deterministic procedural 3D. Do not install or invoke image-generation skills, use image models, or source raster art for authored scenes. Keep reusable composition, cast, palette, typography, transitions, and motion in the studio UI/component library.

Generate the actual TTS before fixing scene durations. Use measured speech timing to lay out narration, captions, and shot boundaries; if narration changes, remeasure and rerender. Keep music and picture on one beat grid derived from BPM, meter, and FPS (`framesPerBeat = fps * 60 / bpm`); let an Agent select a documented music preset and instrument palette, then render through the shared music command. Leave room for voice intelligibility in final mixing.

Review representative frames and the decoded final video, including frame count, caption bounds, and audio sync. Describe 3D/effects capabilities from implemented components or benchmark evidence, not assumptions.

When producing a video, first read `代码/ai-video-rules/SKILL.md` (shot/subtitle/delivery constraints) and consult `references/directing-principles.md` for directing quality (story, pacing, transitions, type, motion, self-check).

When editing code under `src/`, read `references/remotion-technical.md` for Remotion-specific coding rules (interpolate-only animation, minimal `useCurrentFrame`, fps-based timing, transform shorthands, composition ID on render). Do not load it for video-production tasks.
