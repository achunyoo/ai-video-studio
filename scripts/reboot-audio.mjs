import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {MsEdgeTTS, OUTPUT_FORMAT} from 'msedge-tts';

const root = fileURLToPath(new URL('../', import.meta.url));
const storyPath = path.join(root, 'storyboards/pension-reboot.json');
const publicDir = path.join(root, 'public/pension-reboot');
const speechDir = path.join(publicDir, 'tts');
const workDir = path.join(root, 'output/pension-reboot-audio');
const logPath = path.join(root, 'output/reboot-audio.log');
const compositor = path.join(root, 'node_modules/@remotion/compositor-win32-x64-msvc');
const ffmpeg = process.env.FFMPEG || path.join(compositor, 'ffmpeg.exe');
const ffprobe = process.env.FFPROBE || path.join(compositor, 'ffprobe.exe');
const sampleRate = 48000;
const tailSeconds = 0.14;
const voices = {
  narrator: ['zh-CN-YunyangNeural', '+8%', '-1Hz'],
  bear: ['zh-CN-YunxiNeural', '+12%', '+12Hz'],
  worker: ['zh-CN-YunjianNeural', '+7%', '-2Hz'],
  elder: ['zh-CN-YunyangNeural', '+2%', '-12Hz'],
};
const aliases = {
  '旁白': 'narrator', '熊二': 'bear', xionger: 'bear',
  '光头强': 'worker', qiang: 'worker', '熊大': 'elder', xiongda: 'elder',
};

fs.mkdirSync(workDir, {recursive: true});
fs.mkdirSync(speechDir, {recursive: true});
fs.writeFileSync(logPath, '');

function log(message) {
  console.log(message);
  fs.appendFileSync(logPath, message + '\n');
}

function run(command, args) {
  const result = spawnSync(command, args, {cwd: root, encoding: 'utf8', windowsHide: true});
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(path.basename(command) + ' exited ' + result.status + '\n' + result.stderr);
  }
  return result.stdout;
}

function duration(file) {
  const value = Number(run(ffprobe, [
    '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file,
  ]).trim());
  if (!Number.isFinite(value) || value <= 0) throw new Error('No audio duration for ' + file);
  return value;
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function xml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  }[char]));
}

async function synthesize(beat) {
  const role = aliases[beat.voice] || beat.voice || 'narrator';
  const [voice, rate, pitch] = voices[role] || [role, voices.narrator[1], voices.narrator[2]];
  const prosody = {rate: beat.speechRate || rate, pitch: beat.pitch || pitch};
  const key = JSON.stringify({voice, prosody, narration: beat.narration});
  const raw = path.join(workDir, beat.id + '.raw.mp3');
  const metadataPath = path.join(workDir, beat.id + '.json');
  if (fs.existsSync(raw) && fs.existsSync(metadataPath) && !process.argv.includes('--refresh')) {
    const memo = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    if (memo.key === key) {
      log(beat.id + ' reused TTS');
      return {raw, duration: duration(raw), marks: memo.marks};
    }
  }

  for (let attempt = 1; attempt <= 3; attempt++) {
    const tts = new MsEdgeTTS({connectionTimeoutMs: 12000, synthesisTimeoutMs: 20000});
    try {
      await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, {
        wordBoundaryEnabled: true,
      });
      const {audioStream, metadataStream} = tts.toStream(xml(beat.narration), prosody);
      const audio = [];
      const marks = [];
      audioStream.on('data', (chunk) => audio.push(chunk));
      metadataStream?.on('data', (chunk) => {
        try {
          for (const entry of JSON.parse(chunk.toString()).Metadata || []) {
            if (entry.Type !== 'WordBoundary') continue;
            const data = entry.Data;
            const label = data?.text?.Text;
            if (label && Number.isFinite(data.Offset)) {
              marks.push({text: label, at: data.Offset / 10000000});
            }
          }
        } catch (error) {
          log(beat.id + ' skipped invalid word timing: ' + error.message);
        }
      });
      await new Promise((resolve, reject) => {
        audioStream.once('close', resolve);
        audioStream.once('error', reject);
      });
      const buffer = Buffer.concat(audio);
      if (buffer.length < 1200) throw new Error('received incomplete audio');
      fs.writeFileSync(raw, buffer);
      const seconds = duration(raw);
      writeJson(metadataPath, {key, marks});
      log(beat.id + ' ' + voice + ' ' + seconds.toFixed(2) + 's, ' + marks.length + ' word marks');
      return {raw, duration: seconds, marks};
    } catch (error) {
      log(beat.id + ' attempt ' + attempt + ': ' + error.message);
      if (attempt === 3) throw error;
    } finally {
      tts.close();
    }
    await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
  }
}

function normalized(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

function captionPhrases(beat) {
  const display = beat.subtitles || beat.captions || beat.subtitle || beat.narration;
  if (Array.isArray(display) && display.every((item) => typeof item === 'string')) return display;
  const text = typeof display === 'string' ? display : beat.narration;
  return (text.match(/[^，。！？；、：,.!?;:\n｜|]+[，。！？；、：,.!?;:]*/gu) || [text]).map(
    (phrase) => phrase.trim().replace(/[，、；：,;:]$/u, ''),
  ).filter(Boolean);
}

function captionsFor(beat, speech, tempo, startFrame, fps, lastFrame) {
  const phrases = captionPhrases(beat);
  const fullText = normalized(beat.narration);
  let lastChar = 0;
  const alignedWords = [];
  for (const mark of speech.marks) {
    const label = normalized(mark.text);
    const index = fullText.indexOf(label, lastChar);
    if (!label || index < 0) continue;
    alignedWords.push({index, seconds: mark.at / tempo});
    lastChar = index + label.length;
  }
  const lengths = phrases.map((phrase) => Math.max(1, normalized(phrase).length));
  const totalLength = lengths.reduce((sum, length) => sum + length, 0);
  let consumed = 0;
  let searched = 0;
  const starts = phrases.map((phrase, index) => {
    const label = normalized(phrase);
    const position = fullText.indexOf(label, searched);
    if (position >= 0) searched = position + label.length;
    const aligned = position < 0 ? undefined : alignedWords.find((word) => word.index >= position);
    const estimated = consumed / totalLength * (speech.seconds - 0.09);
    consumed += lengths[index];
    const seconds = index === 0 ? 0 : aligned?.seconds ?? estimated;
    return startFrame + Math.round(seconds * fps);
  });
  for (let index = 1; index < starts.length; index++) {
    const latest = Math.max(starts[index - 1] + 1, lastFrame - (starts.length - index));
    starts[index] = Math.min(latest, Math.max(starts[index], starts[index - 1] + 1));
  }
  return phrases.map((phrase, index) => ({
    text: phrase,
    startFrame: starts[index],
    endFrame: starts[index + 1] ?? lastFrame,
  }));
}

function srtTime(frame, fps) {
  const ms = Math.round(frame * 1000 / fps);
  const two = (n) => String(n).padStart(2, '0');
  return two(Math.floor(ms / 3600000)) + ':' + two(Math.floor(ms / 60000) % 60)
    + ':' + two(Math.floor(ms / 1000) % 60) + ',' + String(ms % 1000).padStart(3, '0');
}

async function main() {
  const {fps, beats, targetSeconds = 60} = JSON.parse(fs.readFileSync(storyPath, 'utf8'));
  if (fps !== 30 || !Array.isArray(beats) || beats.length === 0) {
    throw new Error('Expected a 30 fps storyboard containing beats');
  }
  const ids = new Set();
  for (const beat of beats) {
    if (!/^[\w-]+$/.test(beat.id) || ids.has(beat.id)
      || typeof beat.narration !== 'string' || !beat.narration.trim()) {
      throw new Error('Invalid or duplicate beat: ' + beat.id);
    }
    ids.add(beat.id);
  }
  const recordings = [];
  for (const beat of beats) recordings.push(await synthesize(beat));
  const spokenSeconds = recordings.reduce((sum, item) => sum + item.duration, 0);
  const unadjustedSeconds = spokenSeconds + beats.length * tailSeconds;
  const tempo = unadjustedSeconds < targetSeconds - 4 || unadjustedSeconds > targetSeconds + 3
    ? Math.max(0.86, Math.min(1.22, spokenSeconds / (targetSeconds - 1 - beats.length * tailSeconds)))
    : 1;
  log('Raw timeline ' + unadjustedSeconds.toFixed(2) + 's, speech tempo ' + tempo.toFixed(3));

  const clips = beats.map((beat, index) => {
    const recording = recordings[index];
    const clip = path.join(speechDir, beat.id + '.mp3');
    const speed = index === 0 && tempo < 1 ? 1 : tempo;
    if (speed === 1) {
      fs.copyFileSync(recording.raw, clip);
    } else {
      run(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', recording.raw,
        '-af', 'atempo=' + speed.toFixed(6), '-c:a', 'libmp3lame', '-b:a', '64k', clip]);
    }
    const seconds = duration(clip);
    return {file: clip, speed, seconds, frames: Math.ceil((seconds + tailSeconds) * fps)};
  });

  const baseFrames = clips.reduce((sum, clip) => sum + clip.frames, 0);
  const extraFrames = Math.max(0, Math.round(targetSeconds * fps) - baseFrames);
  const weights = beats.map((_, index) => index === 0 ? 0 : (index === beats.length - 1 ? 2 : 1));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = 0;
  let cumulativeWeight = 0;
  const timeline = beats.map((beat, index) => {
    const {speed, seconds, frames} = clips[index];
    const startFrame = cursor;
    const startPadding = totalWeight ? Math.round(extraFrames * cumulativeWeight / totalWeight) : 0;
    cumulativeWeight += weights[index];
    const endPadding = totalWeight ? Math.round(extraFrames * cumulativeWeight / totalWeight) : 0;
    const durationInFrames = frames + endPadding - startPadding;
    cursor += durationInFrames;
    const captions = captionsFor(beat, {...recordings[index], seconds}, speed, startFrame, fps,
      startFrame + Math.max(1, Math.ceil(seconds * fps)));
    return {
      id: beat.id, startFrame, durationInFrames, speechSeconds: seconds,
      narration: beat.narration, captions,
    };
  });
  const data = {fps, durationInFrames: cursor, totalSeconds: cursor / fps, beats: timeline};
  const pendingTiming = path.join(workDir, 'timing.json');
  const scorePath = path.join(workDir, 'score.wav');
  const mixPath = path.join(workDir, 'mix.wav');
  writeJson(pendingTiming, data);
  run(process.env.PYTHON || 'python', [path.join(root, 'scripts/reboot-score.py'), pendingTiming, scorePath]);

  const args = ['-hide_banner', '-loglevel', 'error', '-y'];
  for (const clip of clips) args.push('-i', clip.file);
  args.push('-i', scorePath);
  const filters = timeline.map((beat, index) => {
    const delay = Math.round(beat.startFrame * sampleRate / fps);
    return '[' + index + ':a]aformat=sample_rates=' + sampleRate + ':channel_layouts=stereo'
      + ',adelay=' + delay + 'S:all=1,volume=1.15[v' + index + ']';
  });
  filters.push('[' + clips.length + ':a]volume=0.60[bed]');
  const labels = timeline.map((_, index) => '[v' + index + ']').join('') + '[bed]';
  filters.push(labels + 'amix=inputs=' + (clips.length + 1)
    + ':duration=longest:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=10'
    + ',aresample=' + sampleRate + ',apad=whole_len=' + Math.round(data.totalSeconds * sampleRate) + '[mix]');
  args.push('-filter_complex', filters.join(';'), '-map', '[mix]', '-ar', String(sampleRate),
    '-ac', '2', '-t', data.totalSeconds.toFixed(6), '-c:a', 'pcm_s16le', mixPath);
  run(ffmpeg, args);
  const mixDuration = duration(mixPath);
  if (Math.abs(mixDuration - data.totalSeconds) > 0.001) {
    throw new Error('Mix duration differs from storyboard: ' + mixDuration + 's');
  }
  const srt = timeline.flatMap((beat) => beat.captions).map((cue, index) =>
    (index + 1) + '\n' + srtTime(cue.startFrame, fps) + ' --> ' + srtTime(cue.endFrame, fps)
      + '\n' + cue.text + '\n',
  ).join('\n');
  fs.copyFileSync(mixPath, path.join(publicDir, 'mix.wav'));
  fs.copyFileSync(pendingTiming, path.join(publicDir, 'timing.json'));
  fs.writeFileSync(path.join(publicDir, 'subtitles.srt'), srt);
  log('Ready: ' + data.durationInFrames + ' frames, ' + data.totalSeconds.toFixed(2) + 's');
}

try {
  await main();
} catch (error) {
  log(error.stack || error.message);
  process.exitCode = 1;
}
