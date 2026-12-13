import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {loadStory, projectRoot, resolveStoryName} from './story-config.mjs';

const args = process.argv.slice(2);
const story = loadStory(resolveStoryName(args, process.env));
const beatsArg = args.find((arg) => arg.startsWith('--beats='));
const noConcat = args.includes('--no-concat');
const positional = args.filter((arg) => !arg.startsWith('-'));
const requested = beatsArg
  ? beatsArg.split('=')[1].split(',').map((id) => id.trim()).filter(Boolean)
  : positional;

const browserExecutable =
  process.env.REMOTION_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ffmpeg = path.join(
  projectRoot,
  'node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
);

const totalTabs = Number(process.env.RENDER_TABS ?? 16);
const poolSize = Math.min(4, Math.max(1, Math.floor(totalTabs / 4)));
const tabsPerRender = Math.max(1, Math.floor(totalTabs / poolSize));

let cursor = 0;
const ranges = story.data.beats.reduce((acc, beat) => {
  const start = cursor;
  cursor += beat.durationInFrames;
  acc.push({id: beat.id, start, end: cursor - 1});
  return acc;
}, []);

const targets = requested.length
  ? ranges.filter((range) => requested.includes(range.id))
  : ranges;

if (targets.length === 0) {
  console.error('No matching beat ids. Available:', ranges.map((r) => r.id).join(', '));
  process.exit(1);
}

fs.mkdirSync(story.segmentDirAbs, {recursive: true});

console.log(
  `Story=${story.name} composition=${story.composition} beats=${targets.length}/${ranges.length} ` +
    `pool=${poolSize}x${tabsPerRender} tabs=${totalTabs}`
);

const startedAt = Date.now();
const serveUrl = await bundle({
  entryPoint: path.join(projectRoot, 'src/index.ts'),
  enableCaching: true,
  logLevel: 'error',
});

const composition = await selectComposition({
  serveUrl,
  id: story.composition,
  browserExecutable,
  logLevel: 'error',
});

const renderBeat = async (range) => {
  const output = path.join(story.segmentDirAbs, `${range.id}.mp4`);
  console.log(`Rendering ${range.id}: frames ${range.start}-${range.end}`);
  await renderMedia({
    serveUrl,
    composition,
    codec: 'h264',
    crf: 18,
    imageFormat: 'jpeg',
    jpegQuality: 82,
    browserExecutable,
    chromiumOptions: {headless: true, gl: 'angle'},
    frameRange: [range.start, range.end],
    outputLocation: output,
    concurrency: tabsPerRender,
    muted: true,
    overwrite: true,
    logLevel: 'error',
  });
  console.log(`Done ${range.id}`);
};

let next = 0;
const worker = async () => {
  while (next < targets.length) {
    const range = targets[next++];
    await renderBeat(range);
  }
};
await Promise.all(Array.from({length: poolSize}, () => worker()));

if (!noConcat) {
  const missing = ranges.filter(
    (range) => !fs.existsSync(path.join(story.segmentDirAbs, `${range.id}.mp4`))
  );
  if (missing.length) {
    throw new Error(`Missing segments for concat: ${missing.map((r) => r.id).join(', ')}`);
  }

  const listPath = path.join(story.segmentDirAbs, 'concat.txt');
  fs.writeFileSync(
    listPath,
    `${ranges
      .map(
        (range) =>
          `file '${path.join(story.segmentDirAbs, `${range.id}.mp4`).replace(/\\/g, '/')}'`
      )
      .join('\n')}\n`,
    'utf8'
  );

  console.log('Concatenating story segments...');
  const concat = spawnSync(
    ffmpeg,
    ['-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', story.silentVideoAbs],
    {cwd: projectRoot, stdio: 'inherit'}
  );
  if (concat.status !== 0) throw new Error('FFmpeg concat failed');
  console.log(`Silent video: ${story.silentVideoAbs}`);
}

console.log(`Elapsed: ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
