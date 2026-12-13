import fs from 'node:fs';
import path from 'node:path';
import {MsEdgeTTS, OUTPUT_FORMAT} from 'msedge-tts';
import {loadStory, projectRoot, resolveStoryName} from './story-config.mjs';

const args = process.argv.slice(2);
const story = loadStory(resolveStoryName(args, process.env));
const beatsArg = args.find((arg) => arg.startsWith('--beats='));
const requested = beatsArg ? beatsArg.split('=')[1].split(',') : [];
const beats = requested.length
  ? story.data.beats.filter((beat) => requested.includes(beat.id))
  : story.data.beats;

const ttsDir = path.join(story.audioDirAbs, 'tts');
fs.mkdirSync(ttsDir, {recursive: true});

const logPath = path.join(projectRoot, 'output', 'tts.log');
fs.mkdirSync(path.dirname(logPath), {recursive: true});
fs.writeFileSync(logPath, 'story=' + story.name + ' beats=' + beats.length + '\n');
const log = (line) => {
  fs.appendFileSync(logPath, line + '\n');
  console.log(line);
};

const escapeXml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const voice = story.data.audio.voice ?? 'zh-CN-XiaoxiaoNeural';
const rate = story.data.audio.rate ?? '-5%';
const pitch = story.data.audio.pitch ?? '-2Hz';

const tts = new MsEdgeTTS({
  connectionTimeoutMs: 20000,
  synthesisTimeoutMs: 60000,
});
await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const failures = [];

const synth = async (beat) => {
  const output = path.join(ttsDir, `${beat.id}.mp3`);
  const template = path.join(ttsDir, `${beat.id}.part.mp3`);
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const beatRate = beat.speechRate ?? rate;
      const {audioStream} = await tts.toStream(escapeXml(beat.narration), {rate: beatRate, pitch});
      await new Promise((resolve, reject) => {
        const fileStream = fs.createWriteStream(template);
        const timer = setTimeout(() => reject(new Error('synthesis timeout')), 60000);
        audioStream.on('data', (chunk) => fileStream.write(chunk));
        audioStream.on('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
        audioStream.on('close', () => {
          clearTimeout(timer);
          fileStream.end(resolve);
        });
        fileStream.on('error', (err) => {
          clearTimeout(timer);
          reject(err);
        });
      });
      const size = fs.statSync(template).size;
      if (size < 2000) throw new Error(`audio too small (${size} bytes)`);
      fs.renameSync(template, output);
      log(`Edge TTS: ${beat.id} -> ${output} (${(size / 1024).toFixed(0)}KB, try ${attempt})`);
      return true;
    } catch (error) {
      fs.rmSync(template, {force: true});
      log(`[tts] ${beat.id} attempt ${attempt} failed: ${error.message}`);
      await sleep(1200 * attempt);
    }
  }
  failures.push(beat.id);
  return false;
};

for (const beat of beats) {
  await synth(beat);
}

try {
  tts.close();
} catch (error) {
  log(`[tts] close failed: ${error.message}`);
}

if (failures.length) {
  log(`[tts] failed beats: ${failures.join(', ')}`);
  process.exit(1);
}
log(`Edge TTS done: ${beats.length} beats`);
process.exit(0);
