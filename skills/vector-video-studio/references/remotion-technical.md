# Remotion technical hard rules (only when editing `src/`)

Source: `remotion-dev/skills` v4.0.549 — `remotion-markup` and `remotion-render`. These are coding rules for the renderer, not video-production workflow. Load only when changing files under `src/`.

## 1. Animate with `interpolate()`, never CSS animation

CSS `transition`, `animation`, `@keyframes` and Tailwind animation classes do not provide deterministic frame rendering. Use `interpolate()` or pure frame-based sampling (`sample`, deterministic easing/math); never wall-clock time, unseeded randomness or browser animation timers. Preserve neighboring-keyframe dependencies for incremental hashes.

## 2. Keep `useCurrentFrame()` in the smallest component

Put it only in the component that actually needs the frame. Extract frame-dependent audio volume, titles and overlays into their own components, otherwise unrelated descendants re-render every frame. Preserve original frame coordinates when extracting across timing boundaries.

## 3. Convert seconds to frames with `useVideoConfig().fps`

Write `trimBefore={4 * fps}` and similar time props inline on the JSX node, not as precomputed constants. This keeps values editable in Studio and correct if the composition frame rate changes.

## 4. Use `scale` / `translate` / `rotate` shorthand, not `transform` strings

Prefer `style={{scale: interpolate(...)}}` over `style={{transform: \`scale(${x})\`}}`. For scale animations add `output: 'perceptual-scale'` to the interpolate options. Inline keyframes on the item's props rather than hoisting them out.

## 5. Always pass a composition ID when rendering

`npx remotion render [composition-id] out/video.mp4` — without the ID Remotion shows an interactive picker or fails in a non-interactive terminal. The project CLI and remotion.config share `studio/core/settings.mjs`: explicit `REMOTION_CHROME`, then installed Chrome/Edge discovery. An invalid explicit path fails. Keep browser selection consistent and use the project CLI for pipeline renders.

## Scope note

This project drives shots through `direction.json` data and `studio/cli.mjs`, not Studio-editable markup (`Interactive`). Interactivity/Studio-editability guidance applies only if the user explicitly asks to make markup editable in Studio.
