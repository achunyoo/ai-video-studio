import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {loadStory, projectRoot, resolveStoryName} from './story-config.mjs';

const story = loadStory(resolveStoryName(process.argv.slice(2), process.env));
const ffmpeg = path.join(projectRoot, 'node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe');
const ffprobe = path.join(projectRoot, 'node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe');
const ttsDir = path.join(story.audioDirAbs, 'tts');
const musicPath = path.join(story.audioDirAbs, 'music.wav');
const finalWav = path.join(story.audioDirAbs, 'final.wav');
const timingPath = path.join(ttsDir, 'timing.json');

const fps = story.data.fps;
const voiceVolume = story.data.audio.voiceVolume ?? 1.3;
const musicVolume = story.data.audio.musicVolume ?? 0.14;
const pad = story.data.audio.tailPaddingSeconds ?? 0.25;

const probe = (file) => {
  const r = spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {
    encoding: 'utf8',
  });
  const value = Number((r.stdout ?? '').trim());
  return Number.isFinite(value) ? value : null;
};

const beats = story.data.beats;
const timing = [];
let cursorFrames = 0;
let warnings = 0;

for (const beat of beats) {
  const ttsPath = path.join(ttsDir, `${beat.id}${story.ttsExt}`);
  if (!fs.existsSync(ttsPath)) throw new Error(`Missing TTS: ${ttsPath}`);
  const speech = probe(ttsPath) ?? 0;
  const slot = beat.durationInFrames / fps;
  if (speech + 0.08 > slot) {
    warnings += 1;
    console.warn(
      `[overflow] ${beat.id}: speech ${speech.toFixed(2)}s > slot ${slot.toFixed(2)}s (超出 ${(speech - slot).toFixed(2)}s)`
    );
  }
  timing.push({id: beat.id, start: cursorFrames / fps, slot, speech});
  cursorFrames += beat.durationInFrames;
}

fs.writeFileSync(timingPath, `${JSON.stringify({fps, totalSeconds: cursorFrames / fps, beats: timing}, null, 2)}\n`, 'utf8');

const totalSeconds = cursorFrames / fps;
const inputs = [];
const filters = [];

beats.forEach((beat, i) => {
  const ttsPath = path.join(ttsDir, `${beat.id}${story.ttsExt}`);
  const start = timing[i].start;
  const slot = timing[i].slot;
  inputs.push(ttsPath);
  filters.push(
    `[${i}:a]apad,atrim=duration=${slot.toFixed(4)},adelay=${Math.round(start * 1000)}|${Math.round(start * 1000)},volume=${voiceVolume}[a${i}]`
  );
});

const musicIndex = beats.length;
inputs.push(musicPath);
// Bundled ffmpeg is built with --disable-filters and has no `afade`; do the
// fade with a frame-evaluated volume expression instead (`t` is seconds).
const fadeIn = 1.0;
const fadeOut = 1.4;
// `t` is NaN on the first audio frames, so clamp it before using it.
const tt = 'if(isnan(t),0,t)';
const fadeExpr = `min(1,${tt}/${fadeIn.toFixed(2)})*min(1,max(0,(${totalSeconds.toFixed(4)}-${tt})/${fadeOut.toFixed(2)}))`;
filters.push(
  `[${musicIndex}:a]atrim=duration=${totalSeconds.toFixed(4)},asetpts=PTS-STARTPTS,volume=${musicVolume},volume='${fadeExpr}':eval=frame[bg]`
);

const mixLabels = beats.map((_, i) => `[a${i}]`).join('') + '[bg]';
filters.push(`${mixLabels}amix=inputs=${beats.length + 1}:duration=longest:normalize=0[out]`);

console.log(`Mixing ${beats.length} narration slots over ${totalSeconds.toFixed(2)}s (${warnings} overflow warnings)...`);
const mixArgs = ['-y'];
inputs.forEach((input) => mixArgs.push('-i', input));
mixArgs.push('-filter_complex', filters.join(';'), '-map', '[out]', '-ar', '44100', '-ac', '2', finalWav);
const mix = spawnSync(ffmpeg, mixArgs, {cwd: projectRoot, stdio: 'inherit'});
if (mix.status !== 0) throw new Error('Audio mix failed');

const normalizedWav = path.join(story.audioDirAbs, 'final-normalized.wav');
console.log('Normalizing loudness to -17 LUFS / -2 dBTP...');
const normalize = spawnSync(
  ffmpeg,
  ['-y', '-i', finalWav, '-af', 'loudnorm=I=-17:TP=-2:LRA=11:linear=true', '-ar', '44100', '-ac', '2', normalizedWav],
  {cwd: projectRoot, stdio: 'inherit'}
);
if (normalize.status !== 0) throw new Error('Loudness normalization failed');

if (!fs.existsSync(story.silentVideoAbs)) {
  console.log('Audio only: ' + normalizedWav + ' (no silent video, skipped mux)');
  process.exit(0);
}

console.log('Muxing audio into video...');
const mux = spawnSync(
  ffmpeg,
  ['-y', '-i', story.silentVideoAbs, '-i', normalizedWav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', story.finalVideoAbs],
  {cwd: projectRoot, stdio: 'inherit'}
);
if (mux.status !== 0) throw new Error('Mux failed');
console.log(`Done: ${story.finalVideoAbs}`);
