import fs from 'node:fs';
import path from 'node:path';
import {loadStory, projectRoot, resolveStoryName} from './story-config.mjs';

const story = loadStory(resolveStoryName(process.argv.slice(2), process.env));
const outPath = path.join(story.audioDirAbs, 'music.wav');
const logPath = path.join(projectRoot, 'output', 'music.log');
fs.mkdirSync(path.dirname(logPath), {recursive: true});
const log = (line) => {
  fs.appendFileSync(logPath, line + '\n');
  console.log(line);
};

const beats = story.data.beats;
const fps = story.data.fps;
const duration = story.data.durationInFrames / fps;
const sections = [];
let cursor = 0;
for (const beat of beats) {
  sections.push({act: beat.act ?? 1, id: beat.id, start: cursor / fps});
  cursor += beat.durationInFrames;
}

const actFor = (t) => {
  let act = sections[0]?.act ?? 1;
  for (const section of sections) {
    if (t >= section.start) act = section.act;
    else break;
  }
  return act;
};

const actStart = {};
const actEnd = {};
for (const section of sections) {
  if (actStart[section.act] === undefined) actStart[section.act] = section.start;
  actEnd[section.act] = section.start;
}
const lastEnd = duration;

const writeWav = (sampleRate, samples) => {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const norm = peak > 0.0001 ? 0.34 / peak : 1;
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i++) {
    const value = Math.max(-1, Math.min(1, samples[i] * norm));
    buffer.writeInt16LE((value * 32767) | 0, 44 + i * 2);
  }
  fs.mkdirSync(story.audioDirAbs, {recursive: true});
  fs.writeFileSync(outPath, buffer);
};

const renderSimple = (sampleRate) => {
  const total = Math.floor(sampleRate * duration);
  const samples = new Float32Array(total);
  const rootsByAct = {1: [261.63, 220.0, 174.61, 196.0], 2: [261.63, 220.0, 174.61, 196.0], 3: [261.63, 220.0, 174.61, 196.0], 4: [261.63, 220.0, 174.61, 196.0], 5: [261.63, 220.0, 174.61, 196.0]};
  const gainByAct = {1: 0.8, 2: 0.88, 3: 0.72, 4: 1.0, 5: 0.66};
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const act = actFor(t);
    const pulse = 0.75;
    const beatIndex = Math.floor(t / pulse);
    const root = rootsByAct[act][beatIndex % 4];
    const local = t - beatIndex * pulse;
    const envelope = Math.min(1, local / 0.22) * Math.min(1, (pulse - local) / 0.35);
    const pad = Math.sin(2 * Math.PI * root * t) * 0.055 + Math.sin(2 * Math.PI * root * 1.5 * t) * 0.03;
    const fade = Math.min(1, t / 1.2, (duration - t) / 1.4);
    samples[i] = pad * envelope * (gainByAct[act] ?? 0.8) * fade;
  }
  return samples;
};

const renderCrisis = (sampleRate) => {
  const total = Math.floor(sampleRate * duration);
  const samples = new Float32Array(total);
  const scales = {
    1: [146.83, 174.61, 220.0, 196.0],
    2: [196.0, 246.94, 293.66, 220.0],
    3: [146.83, 110.0, 174.61, 130.81],
    4: [138.59, 155.56, 130.81, 103.83],
    5: [130.81, 164.81, 196.0, 146.83],
  };
  const bpm = {1: 69, 2: 86, 3: 54, 4: 108, 5: 58};
  const pluckAmp = {1: 0.07, 2: 0.085, 3: 0.028, 4: 0.055, 5: 0.04};
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const act = actFor(t);
    const start = actStart[act] ?? 0;
    const end = act === 5 ? lastEnd : (actStart[act + 1] ?? lastEnd);
    const span = Math.max(0.001, end - start);
    const progress = Math.min(1, Math.max(0, (t - start) / span));
    const beatDur = 60 / bpm[act];
    const step = Math.floor(Math.max(0, t - start) / beatDur);
    const into = Math.max(0, t - start - step * beatDur);
    const scale = scales[act];
    const note = scale[step % scale.length];
    const decay = act === 4 ? 9 : act === 3 ? 2.4 : act === 5 ? 3.2 : 4.8;
    const pluckEnv = Math.exp(-into * decay);
    const lift = act === 2 ? 0.72 + progress * 0.55 : act === 4 ? 0.85 + progress * 0.35 : 1;
    const quiet = act === 5 ? 1 - progress * 0.45 : 1;
    const pluck =
      Math.sin(2 * Math.PI * note * t) * pluckEnv * pluckAmp[act] +
      Math.sin(2 * Math.PI * note * 0.5 * t) * pluckEnv * pluckAmp[act] * 0.55;
    let clash = 0;
    if (act === 4) clash = Math.sin(2 * Math.PI * note * 1.05946 * t) * pluckEnv * pluckAmp[act] * 0.28;
    let pad = 0;
    const voices = act === 3 ? scale.slice(0, 2) : scale.slice(0, 3);
    for (const hz of voices) pad += Math.sin(2 * Math.PI * hz * 2 * t);
    pad *= act === 3 ? 0.01 : 0.016;
    let drive = 0;
    if (act === 4) {
      const half = into % (beatDur / 2);
      drive = Math.sin(2 * Math.PI * 73.42 * t) * Math.exp(-half * 16) * 0.07;
    }
    let tick = 0;
    if (act === 3) {
      const p = (t - start) % 1.35;
      tick = Math.sin(2 * Math.PI * 740 * t) * Math.exp(-p * 28) * 0.015;
    }
    const edge = Math.min(1, (t - start) / 0.7, (end - t) / 0.7);
    const fade = Math.min(1, t / 1.4, (duration - t) / 2.2);
    samples[i] = (pluck + clash + pad + drive + tick) * lift * quiet * edge * fade;
  }
  return samples;
};


const renderForest = (sampleRate) => {
  const total = Math.floor(sampleRate * duration);
  const samples = new Float32Array(total);
  const roots = {1: 196.0, 2: 174.61, 3: 146.83, 4: 164.81, 5: 130.81};
  const weight = {1: 0.85, 2: 1, 3: 0.62, 4: 0.78, 5: 0.48};
  const hits = new Set(['hook', 'payg', 'illusion', 'three', 'ask']);
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const act = actFor(t);
    let section = sections[0];
    let next = duration;
    for (let s = 0; s < sections.length; s++) {
      if (t >= sections[s].start) {
        section = sections[s];
        next = sections[s + 1]?.start ?? duration;
      }
    }
    const local = Math.max(0, t - section.start);
    const len = Math.max(0.35, next - section.start);
    const root = roots[act] ?? 174.61;
    const phrase = Math.sin(Math.PI * Math.min(1, local / len));
    const pad =
      Math.sin(2 * Math.PI * root * t) * 0.046 +
      Math.sin(2 * Math.PI * root * 1.498 * t) * 0.018;
    const hit = hits.has(section.id);
    const pluckEnv = hit ? Math.exp(-local * 2.6) : Math.exp(-local * 1.35) * 0.18;
    const pluck = Math.sin(2 * Math.PI * root * 2 * t) * pluckEnv * (hit ? 0.055 : 0.02);
    const low = act === 3 || act === 5 ? Math.sin(2 * Math.PI * root * 0.5 * t) * 0.016 : 0;
    const fade = Math.min(1, t / 1.8, (duration - t) / 2.6);
    samples[i] = (pad * (0.45 + phrase * 0.55) + pluck + low) * (weight[act] ?? 0.8) * fade;
  }
  return samples;
};

const score = story.data.audio?.score ?? (story.name.startsWith('crisis') ? 'crisis' : 'simple');
const isCrisis = score === 'crisis';
const isForest = score === 'forest';
const sampleRate = isCrisis || isForest ? 44100 : 22050;
fs.writeFileSync(logPath, '');
const samples = isForest ? renderForest(sampleRate) : isCrisis ? renderCrisis(sampleRate) : renderSimple(sampleRate);
writeWav(sampleRate, samples);
log(`Music: ${outPath} (${duration.toFixed(1)}s, ${score}, ${sampleRate}Hz)`);
