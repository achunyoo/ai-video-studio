---
name: vector-video-studio
description: Build or revise short-form videos in this repository using its project schema, code-driven vector scenes, measured speech timing, beat-aware music, and render pipeline.
---

# Vector Video Studio

Use the repository project as the source of truth. Start with `node studio/cli.mjs doctor`. Production requires an established workspace project: `init --id ID --workspace-project DIR`; `--isolated` is only for fixtures/demos. Follow `validate`, `review-script`, explicit `approve-script`, `mvp`, explicit `approve-mvp`, then `prepare`/`music` and `render`/`build`. MVP defaults to at most 15 s, 540 px, dry audio. Never manufacture approvals for a real project. Incremental `render-scene --scenes=id1,id2 [--force]` reuses verified segments; `assemble` reuses valid audio stages and verifies output. For beat mode, first establish complete coverage with `--granularity beat`, then select global zero-based `--beats=0,3`. Missing coverage fails explicitly. build/assemble export versioned deliveries to the bound workspace; `export` retries delivery. Run CLI directly: safe-run is removed. Progress and cache recovery belong to the engine. `benchmark` compares a short clip at 4/8/16 concurrency; do not assume 16 is fastest.

Create characters, backgrounds, props, and motion with SVG/React or deterministic procedural 3D. Do not install or invoke image-generation skills, use image models, or source raster art for authored scenes. Keep reusable composition, cast, palette, typography, transitions, and motion in the studio UI/component library.

Generate the actual TTS before fixing scene durations. Use measured speech timing to lay out narration, captions, and shot boundaries; if narration changes, remeasure and rerender. Keep music and picture on one beat grid derived from BPM, meter, and FPS (`framesPerBeat = fps * 60 / bpm`); let an Agent select a documented music preset and instrument palette, then render through the shared music command. Leave room for voice intelligibility in final mixing.

Review representative frames and the decoded final video, including frame count, caption bounds, and audio sync. Describe 3D/effects capabilities from implemented components or benchmark evidence, not assumptions.

When producing a video, resolve the workspace root from `STUDIO_WORKSPACE_ROOT` or by walking ancestors of the repository and finding `代码/ai-video-rules/SKILL.md`. Read that workspace rule file; do not resolve it relative to the globally installed skill. If absent, report the missing workspace rules before production. Consult the bundled `references/directing-principles.md` for directing quality. Keep subtitles described as estimated phrases; `mvp-quality-report.json` is advisory and does not replace frame review.

When editing code under `src/`, read `references/remotion-technical.md` for frame-driven deterministic animation, minimal `useCurrentFrame`, fps-based timing and explicit composition IDs. Do not load it for video-production tasks.
