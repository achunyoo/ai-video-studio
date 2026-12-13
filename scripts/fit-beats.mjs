import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {loadStory, projectRoot, resolveStoryName} from './story-config.mjs';

const story = loadStory(resolveStoryName(process.argv.slice(2), process.env));
const ffprobe = path.join(projectRoot, 'node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe');
const ttsDir = path.join(story.audioDirAbs, 'tts');
const fps = story.data.fps;
const target = Number(story.data.baseDurationInFrames ?? story.data.durationInFrames);
const speechClock = story.data.clock === 'speech';
const gap = speechClock ? 0.1 : 0.14;
const minFrames = Math.round((speechClock ? 1.65 : 2.3) * fps);

const probe = (file) => {
  const r = spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {
    encoding: 'utf8',
  });
  const value = Number((r.stdout ?? '').trim());
  return Number.isFinite(value) ? value : 0;
};

const rows = story.data.beats.map((beat) => {
  const speech = probe(path.join(ttsDir, `${beat.id}${story.ttsExt}`));
  const pause = speechClock ? Number(beat.pauseAfter ?? 0) : 0;
  const need = Math.max(minFrames, Math.ceil((speech + gap + pause) * fps));
  const base = Math.max(need, Number(beat.baseDurationInFrames ?? beat.durationInFrames ?? need));
  const frames = speechClock ? need : base;
  return {beat, speech, need, base, frames};
});

if (!rows.length) throw new Error('Storyboard has no beats');

let total = rows.reduce((sum, row) => sum + row.frames, 0);
const delta = total - target;

if (speechClock) {
  // Voice owns the clock. Do not crush lines back into a fixed runtime.
} else if (delta > 0) {
  const candidates = rows
    .map((row) => ({row, slack: row.frames - row.need}))
    .filter((item) => item.slack > 0)
    .sort((a, b) => b.slack - a.slack);
  let remaining = delta;
  for (const item of candidates) {
    if (remaining <= 0) break;
    const cut = Math.min(item.slack, remaining);
    item.row.frames -= cut;
    remaining -= cut;
  }
  if (remaining > 0) {
    throw new Error(`Cannot fit narration into ${target} frames: still ${remaining} frames over. Shorten lines.`);
  }
} else if (delta < 0) {
  let extra = -delta;
  let index = 0;
  while (extra > 0) {
    const row = rows[index % rows.length];
    const add = Math.min(extra, Math.max(1, Math.round((-delta) / rows.length)));
    row.frames += add;
    extra -= add;
    index += 1;
  }
}

for (const row of rows) {
  if (row.frames < row.need - 1) throw new Error(`${row.beat.id} shorter than its narration needs`);
}

const data = {
  ...story.data,
  baseDurationInFrames: target,
  beats: rows.map(({beat, frames, base}) => ({
    ...beat,
    baseDurationInFrames: base,
    durationInFrames: frames,
  })),
};
const total2 = data.beats.reduce((sum, beat) => sum + beat.durationInFrames, 0);
data.durationInFrames = total2;
if (!speechClock && total2 !== target) throw new Error(`Frame total mismatch: ${total2} vs ${target}`);

fs.writeFileSync(story.storyboardPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');

console.log(`${'beat'.padEnd(16)} ${'speech'.padStart(7)} ${'slot'.padStart(7)} ${'gap'.padStart(6)}`);
for (const row of rows) {
  const slot = row.frames / fps;
  console.log(
    `${row.beat.id.padEnd(16)} ${row.speech.toFixed(2).padStart(7)} ${slot.toFixed(2).padStart(7)} ${(slot - row.speech).toFixed(2).padStart(6)}`
  );
}
const speechTotal = rows.reduce((sum, row) => sum + row.speech, 0);
console.log(`\nSpeech ${speechTotal.toFixed(1)}s / video ${(total2 / fps).toFixed(1)}s (${total2} frames @ ${fps}fps)`);
