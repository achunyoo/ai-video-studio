# Canonical video protocol

Use `projects/studio-starter/project.json` as the starter source. Canonical CLI contract: `node studio/cli.mjs doctor|init|validate|prepare|music|render|build|catalog|benchmark`. Run `doctor` first and trust CLI help for arguments. Existing `scripts/*.mjs` and earlier `PensionReboot` notes are legacy implementation records unless explicitly reached by the shared CLI.

Pipeline: project → measured TTS and scene timing (`prepare`) → music composition (`music`) → render (`render`) → final checks (`build` or the relevant render validation). Do not fix duration from character count; synthesize speech, measure actual audio, then derive cuts and captions. Any narration edit invalidates dependent timing and renders.

Author scenes with deterministic SVG/React components and procedural 3D where useful. Keep character, background, prop, typography, palette, camera, transitions, and motion reusable in the UI library. No image-generation skill installation or image-model scene generation. Raster exports may be used only as derived previews/covers if the current CLI supports them.

Use one musical clock for sound and picture: `framesPerBeat = fps * 60 / bpm`; read the generated music manifest's beat grid and align motion, cuts, and accents to it. Final mix must preserve voice clarity.

Explore limits with `catalog` and `benchmark`; report only tested effects, renderer constraints, output dimensions, duration, and performance. Programmatic 3D capability depends on implemented components and runtime measurements; do not promise arbitrary modeling or effects without a working example.
