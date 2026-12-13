import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, 'public/pension-classical');
const work = path.join(root, 'output/pension-classical-audio');
const logPath = path.join(root, 'output/classical-audio.log');
const timingPath = path.join(out, 'timing.json');
const ttsDir = path.join(root, 'public/pension-reboot/tts');
const scoreScript = path.join(root, 'scripts/classical-score.py');
const compositor = path.join(root, 'node_modules/@remotion/compositor-win32-x64-msvc');
const ffmpeg = process.env.FFMPEG || path.join(compositor, 'ffmpeg.exe');
const ffprobe = process.env.FFPROBE || path.join(compositor, 'ffprobe.exe');
const python = process.env.PYTHON || 'python';
const sampleRate = 48000;

fs.mkdirSync(work, {recursive: true});
fs.writeFileSync(logPath, '');

function log(message) {
  console.log(message);
  fs.appendFileSync(logPath, message + '\n');
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 2 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(path.basename(command) + ': ' + result.stderr);
  return result;
}

function audio(args) {
  return run(ffmpeg, ['-hide_banner', '-nostats', '-nostdin', ...args]);
}

function measure(file) {
  const {stderr} = audio(['-i', file, '-af',
    'loudnorm=I=-15.5:TP=-1.6:LRA=10:print_format=json', '-f', 'null', 'NUL']);
  const values = JSON.parse(stderr.match(/\{[^{}]+\}/)?.[0] || '{}');
  const loudness = Number(values.input_i);
  const truePeak = Number(values.input_tp);
  if (!Number.isFinite(loudness) || !Number.isFinite(truePeak)) {
    throw new Error('Loudness measurement failed for ' + file);
  }
  return {loudness, truePeak, values};
}

function probe(file) {
  const result = run(ffprobe, ['-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', file]);
  const seconds = Number(result.stdout.trim());
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error('Missing duration: ' + file);
  return seconds;
}

function mixVoice(timing, voicePath) {
  const {beats, fps, totalSeconds} = timing;
  const args = ['-loglevel', 'error', '-y'];
  const filters = [];
  let cursor = 0;
  for (const [index, beat] of beats.entries()) {
    if (!/^[\w-]+$/.test(beat.id) || beat.startFrame !== cursor || beat.startFrame % 15 !== 0) {
      throw new Error('Invalid or unsynchronized scene ' + beat.id);
    }
    cursor += beat.durationInFrames;
    const clip = path.join(ttsDir, beat.id + '.mp3');
    if (!fs.existsSync(clip)) throw new Error('Missing dry speech: ' + clip);
    const actual = probe(clip);
    if (actual > beat.durationInFrames / fps + 0.012
      || Math.abs(actual - beat.speechSeconds) > 0.025) {
      throw new Error(beat.id + ' speech ' + actual + 's differs from its planned duration');
    }
    const delay = Math.round(beat.startFrame * sampleRate / fps);
    args.push('-i', clip);
    filters.push('[' + index + ':a]aformat=sample_rates=' + sampleRate + ':channel_layouts=stereo'
      + ',adelay=' + delay + 'S:all=1[v' + index + ']');
  }
  if (cursor !== timing.durationInFrames) throw new Error('Scene durations do not cover the timeline');
  const sources = beats.map((_, index) => '[v' + index + ']').join('');
  filters.push(sources + 'amix=inputs=' + beats.length + ':normalize=0'
    + ',apad=whole_len=' + (sampleRate * totalSeconds) + '[voice]');
  audio([...args, '-filter_complex', filters.join(';'), '-map', '[voice]', '-c:a', 'pcm_s16le', voicePath]);
}

function normalize(input, output) {
  const {values} = measure(input);
  const filter = 'loudnorm=I=-15.5:TP=-1.6:LRA=10:linear=true'
    + ':measured_I=' + values.input_i + ':measured_TP=' + values.input_tp
    + ':measured_LRA=' + values.input_lra + ':measured_thresh=' + values.input_thresh
    + ':offset=' + values.target_offset;
  audio(['-loglevel', 'error', '-y', '-i', input, '-af', filter
    + ',aresample=48000,apad=whole_len=2880000,atrim=end_sample=2880000',
  '-c:a', 'pcm_s16le', output]);
}

function main() {
  const timing = JSON.parse(fs.readFileSync(timingPath, 'utf8').replace(/^\uFEFF/u, ''));
  if (timing.fps !== 30 || timing.totalSeconds !== 60 || timing.durationInFrames !== 1800) {
    throw new Error('Expected the 60-second, 30 fps classical timing');
  }
  const score = path.join(work, 'score.wav');
  const voice = path.join(work, 'voice.wav');
  const bed = path.join(work, 'bed-with-ducking.wav');
  const premix = path.join(work, 'premix.wav');
  const mix = path.join(work, 'mix.wav');
  const preview = path.join(work, 'music-preview.mp3');

  log('Rendering the 30-bar sample score with scene accents');
  const scoreResult = run(python, ['-X', 'utf8', scoreScript, 'score', score, '--timing', timingPath]);
  const manifest = JSON.parse(scoreResult.stdout);
  mixVoice(timing, voice);
  const rawVoice = measure(voice);
  const rawScore = measure(score);
  const baselineGain = (rawVoice.loudness - rawScore.loudness - 9.5).toFixed(3);
  const result = run(python, ['-X', 'utf8', scoreScript, 'premix', voice, score, premix, bed, baselineGain]);
  const balance = JSON.parse(result.stdout);
  const bedMeasure = measure(bed);
  normalize(premix, mix);
  const final = measure(mix);
  const mixSeconds = probe(mix);
  if (Math.abs(mixSeconds - timing.totalSeconds) > 0.001
    || final.loudness < -16 || final.loudness > -15 || final.truePeak > -1.2) {
    throw new Error('Mix outside delivery limits: ' + JSON.stringify({
      mixSeconds, lufs: final.loudness, truePeak: final.truePeak,
    }));
  }
  audio(['-loglevel', 'error', '-y', '-i', score, '-c:a', 'libmp3lame', '-b:a', '192k', preview]);
  manifest.mix = {
    ...balance,
    dryVoiceLufs: rawVoice.loudness,
    rawScoreLufs: rawScore.loudness,
    duckedBedLufs: bedMeasure.loudness,
    bedRelativeToVoiceLu: Number((bedMeasure.loudness - rawVoice.loudness).toFixed(2)),
    finalLufs: final.loudness,
    finalTruePeakDbtp: final.truePeak,
    durationSeconds: mixSeconds,
  };
  for (const file of [score, voice, mix, preview]) {
    fs.copyFileSync(file, path.join(out, path.basename(file)));
  }
  fs.writeFileSync(path.join(out, 'music-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  log(JSON.stringify(manifest.mix, null, 2));
  log('Score, dry voice, preview and mastered mix are ready in ' + out);
}

try {
  main();
} catch (error) {
  log(error.stack || error.message);
  process.exitCode = 1;
}
