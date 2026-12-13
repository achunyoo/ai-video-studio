# Skill and agent protocol audit — 2026-12-12

## Findings

- The repo had conflicting generations of instructions: `agents/studio/VECTOR-PROTOCOL.md` prescribed code SVG, while `picture-judge.md` mandated imagegen and `prompt-writer.md` produced model prompts. `PROTOCOL.md` and `audio-fit.md` described a story-specific segmented pipeline, while the starter project contract is `projects/studio-starter/project.json`.
- `scripts/install-skills.mjs` cloned seven unrelated public skill repositories and installed into `%USERPROFILE%/.workbuddy/skills`; it did not install a local Codex skill. It is now restricted to copying this repo's vector-video skill into `%USERPROFILE%/.codex/skills/vector-video-studio`. No image-generation skill is installed by this script.
- `skills-lock.json` is unchanged. It pins nine Remotion skills to commit `95b307d6c8b2de01548b5c8f8a1e396c18c83bbd`; matching vendored instructions are in `.claude/skills/remotion-*`. It does not enumerate all repo-local or globally installed skills and is not evidence of the global skill inventory. Keep it for the existing Remotion integrations; review each vendored guide before using it with the new CLI.
- `.claude/skills` also contains third-party workflows including HyperFrames/media-use, reverse-any-video, slideshow, and style-sampling. Some support generated/raster imagery or a different CLI. They remain separate local integrations; do not route this vector studio workflow through them. The `video-factory` skill, which prescribed the removed storyboard/`scripts/*.mjs` pipeline, has been deleted; no story-specific workflow remains. The four previously requested image-related skills were moved out of the discovered skill directory as recorded below.
- The unified CLI is implemented at `studio/cli.mjs`; its runnable commands include doctor, init, validate, prepare/music, render/build, render-scene, assemble, catalog, gallery, capabilities, and benchmark. The starter is `projects/studio-starter/project.json`.

## Revised contract

The canonical workflow uses project JSON; deterministic SVG/React and procedural 3D; actual TTS synthesis and measured speech timing before final scene/caption layout; BPM/meter/FPS-derived beat timing shared between motion and music; and decoded-output review. Installing or invoking image-generation skills for authored scenes is disallowed. Capability claims about 3D/effects require implemented examples or benchmark results.

Updated `agents/studio/PROTOCOL.md`, `VECTOR-PROTOCOL.md`, `prompt-writer.md`, `picture-judge.md`, and `audio-fit.md` to remove obsolete imagegen and story-only instructions. The skill is installed by the narrowed local installer. `skills-lock.json` was left unchanged because this task neither upgrades nor removes the pinned Remotion integration set.

## Verification and scope

The skill-creator `quick_validate.py` passed both the repository source and installed copy. Its first run found PyYAML missing from the host Python; PyYAML was installed into ignored `output/skill-validation-deps` solely for validation, without changing project dependencies or global Python packages. The installer was run successfully and reported the actual target `C:\Users\81557\.codex\skills\vector-video-studio`.

This report audits the listed studio agent protocol and repository skill installer. The previously requested four image-generation/design skills were moved out of the discovered skills folder to `C:\Users\81557\.codex\removed-skills\2026-12-12-image-cleanup`; the vector-video-studio skill is installed at `C:\Users\81557\.codex\skills\vector-video-studio`. Other independent third-party skills were not removed or declared compatible.
