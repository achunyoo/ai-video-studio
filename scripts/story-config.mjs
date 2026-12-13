import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
export const projectRoot = path.resolve(scriptsDir, '..');

const STORIES = {
  'forest-pension': {
    name: 'forest-pension',
    storyboard: 'storyboards/forest-pension.json',
    composition: 'ForestPension',
    segmentDir: 'output/forest-pension-segments',
    silentVideo: '../../视频最终产出/森林养老_silent.mp4',
    finalVideo: '../../视频最终产出/森林养老.mp4',
    audioDir: 'audio/forest-pension',
    ttsExt: '.mp3',
  },
};

export const resolveStoryName = (argv = process.argv.slice(2), env = process.env) => {
  const storyArg = argv.find((arg) => arg.startsWith('--story='));
  const name = storyArg ? storyArg.split('=')[1] : env.STORY;
  if (!name) {
    throw new Error('Missing --story=<name>. Register the story in scripts/story-config.mjs first.');
  }
  if (!STORIES[name]) {
    const available = Object.keys(STORIES);
    throw new Error(
      available.length
        ? `Unknown story "${name}". Available: ${available.join(', ')}`
        : `Unknown story "${name}". No stories are registered.`,
    );
  }
  return name;
};

export const loadStory = (name) => {
  const resolved = name || resolveStoryName();
  const config = STORIES[resolved];
  if (!config) throw new Error(`Unknown story "${resolved}"`);
  const storyboardPath = path.join(projectRoot, config.storyboard);
  const data = JSON.parse(fs.readFileSync(storyboardPath, 'utf8'));
  return {
    ...config,
    data,
    storyboardPath,
    segmentDirAbs: path.join(projectRoot, config.segmentDir),
    silentVideoAbs: path.resolve(projectRoot, config.silentVideo),
    finalVideoAbs: path.resolve(projectRoot, config.finalVideo),
    audioDirAbs: path.join(projectRoot, config.audioDir),
  };
};
