import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadStory, projectRoot} from './story-config.mjs';

const projectRootDir = projectRoot;
const args = process.argv.slice(2);
const getArg = (key) => {
  const found = args.find((arg) => arg.startsWith(`--${key}=`));
  return found ? found.split('=').slice(1).join('=') : null;
};

const resolveStoryboardPath = () => {
  const explicit = getArg('storyboard');
  if (explicit) {
    const resolved = path.resolve(projectRootDir, explicit);
    if (!fs.existsSync(resolved)) throw new Error(`Storyboard not found: ${resolved}`);
    return resolved;
  }

  const name = getArg('story') ?? process.env.STORY;
  if (!name) throw new Error('Usage: node scripts/measure-storyboard.mjs --story=<name> | --storyboard=<path>');

  const direct = path.join(projectRootDir, 'storyboards', `${name}.json`);
  if (fs.existsSync(direct)) return direct;
  return loadStory(name).storyboardPath;
};

const storyboardPath = resolveStoryboardPath();
const storyboard = JSON.parse(fs.readFileSync(storyboardPath, 'utf8'));
const defaults = JSON.parse(
  fs.readFileSync(path.join(projectRootDir, 'schemas', 'visual-constraints.defaults.json'), 'utf8')
);

const mergeSection = (base, override) => ({...base, ...(override && typeof override === 'object' ? override : {})});
const constraints = (() => {
  const override = storyboard.visualConstraints ?? {};
  return {
    version: override.version ?? defaults.version,
    baseline: mergeSection(defaults.baseline, override.baseline),
    motion: mergeSection(defaults.motion, override.motion),
    cuts: mergeSection(defaults.cuts, override.cuts),
    information: mergeSection(defaults.information, override.information),
    contrast: mergeSection(defaults.contrast, override.contrast),
    scene3d: mergeSection(defaults.scene3d, override.scene3d),
  };
})();

const fps = Number(storyboard.fps ?? 30);
const items = storyboard.shots ?? storyboard.beats ?? storyboard.scenes ?? [];
const seconds = (item) => Number(item?.durationInFrames ?? storyboard.shotDuration ?? 0) / fps;

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const mean = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
const median = (values) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const round = (value, digits = 3) => Number(value.toFixed(digits));

const luminance = (hex) => {
  if (typeof hex !== 'string') return null;
  const raw = hex.trim().replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const channels = [0, 2, 4].map((i) => {
    const value = parseInt(full.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
};

const upperColor = (item) =>
  item?.sky ?? item?.background ?? item?.bg ?? storyboard.tokens?.bg ?? storyboard.theme?.background ?? null;

const motionMap = {
  mountain: 0.3,
  water: 0.55,
  porcelain: 0.35,
  bamboo: 0.5,
  ink: 0.5,
  silk: 0.75,
  stars: 0.45,
  terrace: 0.3,
  lantern: 0.6,
  architecture: 0.25,
  sparks: 0.9,
  seal: 0.2,
  scene: 0.65,
  define: 0.4,
  chart: 0.55,
  spiral: 0.8,
  myth: 0.55,
  wallet: 0.55,
  checklist: 0.35,
  cta: 0.35,
  end: 0.3,
  title: 0.3,
  bullets: 0.3,
  cards: 0.4,
  compare: 0.45,
  summary: 0.35,
};

const motionDensity = (item) => {
  if (typeof item?.motion === 'number') return clamp01(item.motion);
  if (typeof item?.motion?.density === 'number') return clamp01(item.motion.density);
  if (typeof item?.motion === 'string') {
    const named = {none: 0.05, low: 0.25, medium: 0.55, high: 0.85};
    if (named[item.motion] !== undefined) return named[item.motion];
  }
  let density = motionMap[item?.v] ?? motionMap[item?.type] ?? 0.3;
  if (item?.narration || item?.characters?.length) density = Math.max(density, 0.55);
  return density;
};

const motionDirection = (item) => item?.motion?.direction ?? item?.direction ?? null;

const textFields = ['title', 'subtitle', 'statement', 'note', 'callout', 'eyebrow', 'headline', 'body', 'text'];

const collectText = (item) => {
  const blocks = [];
  for (const field of textFields) {
    if (typeof item?.[field] === 'string' && item[field].trim()) blocks.push(item[field].trim());
  }
  for (const key of ['bullets', 'items']) {
    const list = item?.[key];
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (typeof entry === 'string') blocks.push(entry);
      else if (entry && typeof entry === 'object') {
        for (const field of ['head', 'body', 'label', 'title', 'text']) {
          if (typeof entry[field] === 'string' && entry[field].trim()) blocks.push(entry[field].trim());
        }
      }
    }
  }
  return {count: blocks.length, chars: blocks.join('').length, blocks};
};

const elementCount = (item) => {
  let count = 1;
  for (const key of ['items', 'bullets', 'cards', 'points', 'characters', 'series']) {
    if (Array.isArray(item?.[key])) count = Math.max(count, item[key].length);
  }
  return count;
};

const statusFor = (violations, warnings = []) =>
  violations.length ? 'fail' : warnings.length ? 'warn' : 'pass';

const weights = {baseline: 25, cuts: 20, contrast: 15, motion: 20, information: 20};

const sections = {};

const baselineSource = storyboard[constraints.baseline.source] ?? storyboard.arcApex;
if (!constraints.baseline.enabled || typeof baselineSource !== 'number') {
  sections.baseline = {status: 'skip', measured: null, reason: 'baseline disabled or no source field'};
} else {
  const reference = constraints.baseline.referenceHeight ?? storyboard.height ?? 1080;
  const measured = baselineSource / reference;
  const delta = Math.abs(measured - constraints.baseline.position);
  sections.baseline = {
    status: delta <= constraints.baseline.tolerance ? 'pass' : 'fail',
    measured: round(measured),
    target: constraints.baseline.position,
    tolerance: constraints.baseline.tolerance,
    delta: round(delta),
  };
}

const durations = items.map(seconds).filter((value) => value > 0);
if (!durations.length) {
  sections.cuts = {status: 'skip', reason: 'no beat/shot durations found'};
} else {
  const tooShort = durations.filter((d) => d < constraints.cuts.minSeconds);
  const tooLong = durations.filter((d) => d > constraints.cuts.maxSeconds);
  const offTarget = durations.filter(
    (d) => Math.abs(d - constraints.cuts.targetSeconds) > constraints.cuts.toleranceSeconds
  );
  const transitions = items.filter((item) => item?.transition && item.transition !== 'hard');
  const shotFrames = Number(storyboard.shotDuration ?? 0);
  const titleOnsets = (storyboard.titles ?? []).filter((title) =>
    shotFrames > 0 ? Number(title.from ?? 0) % shotFrames === 0 : false
  ).length;
  const onsetAnnotated =
    items.filter((item) => item?.onset || item?.narration || item?.titleAt !== undefined).length +
    titleOnsets;
  sections.cuts = {
    status: statusFor([...tooShort, ...tooLong], [...offTarget, ...(constraints.cuts.alignToAudioOnset && onsetAnnotated === 0 ? ['no onset annotations'] : [])]),
    count: durations.length,
    minSeconds: round(Math.min(...durations)),
    maxSeconds: round(Math.max(...durations)),
    meanSeconds: round(mean(durations)),
    medianSeconds: round(median(durations)),
    tooShort: tooShort.length,
    tooLong: tooLong.length,
    offTarget: offTarget.length,
    nonHardTransitions: transitions.length,
    onsetAnnotations: onsetAnnotated,
  };
}

if (!constraints.contrast.enforceAtCuts) {
  const globalLum = luminance(storyboard.tokens?.bg ?? storyboard.theme?.background);
  const inkLum = luminance(storyboard.tokens?.ink ?? storyboard.theme?.text);
  sections.contrast = {
    status: 'skip',
    reason: 'enforceAtCuts disabled',
    globalDelta: globalLum !== null && inkLum !== null ? round(Math.abs(globalLum - inkLum)) : null,
  };
} else {
  const lums = items.map((item) => luminance(upperColor(item, storyboard)));
  const available = lums.every((value) => value !== null);
  if (!available) {
    sections.contrast = {status: 'skip', reason: 'cut colors not available on every shot'};
  } else {
    const deltas = lums.slice(1).map((value, i) => Math.abs(value - lums[i]));
    const violations = deltas.filter((d) => d < constraints.contrast.minLuminanceDelta);
    sections.contrast = {
      status: violations.length ? 'warn' : 'pass',
      minDelta: round(Math.min(...deltas)),
      meanDelta: round(mean(deltas)),
      violations: violations.length,
      threshold: constraints.contrast.minLuminanceDelta,
    };
  }
}

const densities = items.map(motionDensity);
if (!densities.length) {
  sections.motion = {status: 'skip', reason: 'no shots found'};
} else {
  let run = 0;
  let longestStatic = 0;
  items.forEach((item, i) => {
    if (densities[i] < 0.2) {
      run += seconds(item);
      longestStatic = Math.max(longestStatic, run);
    } else {
      run = 0;
    }
  });
  const average = mean(densities);
  const directionCoverage = items.filter((item) => motionDirection(item)).length / items.length;
  const warnings = [];
  if (longestStatic > constraints.motion.maxStaticSeconds) warnings.push('static run too long');
  if (average < constraints.motion.minDensity) warnings.push('motion density too low');
  if (constraints.motion.requireDirectionAnnotations && directionCoverage < 0.5) {
    warnings.push('motion direction mostly unannotated');
  }
  sections.motion = {
    status: warnings.length ? 'warn' : 'pass',
    averageDensity: round(average),
    minDensity: constraints.motion.minDensity,
    longestStaticSeconds: round(longestStatic),
    maxStaticSeconds: constraints.motion.maxStaticSeconds,
    primaryDirection: constraints.motion.primaryDirection,
    requireDirectionAnnotations: constraints.motion.requireDirectionAnnotations,
    directionCoverage: round(directionCoverage),
    warnings,
  };
}

const textChecks = items.map((item) => {
  const text = collectText(item);
  const dwell = seconds(item);
  return {
    id: item?.id ?? null,
    dwell,
    textBlocks: text.count,
    chars: text.chars,
    elements: elementCount(item),
  };
});
const titleDurations = (storyboard.titles ?? []).map((title) => Number(title.duration ?? 0) / fps).filter(Boolean);
const allDwells = [...textChecks.filter((check) => check.textBlocks > 0).map((check) => check.dwell), ...titleDurations];
const dwellViolations = allDwells.filter((d) => d < constraints.information.minTextDwellSeconds);
const blockViolations = textChecks.filter((check) => check.textBlocks > constraints.information.maxTextBlocksPerShot);
const charViolations = textChecks.filter((check) => check.chars > constraints.information.maxCharsPerShot);
const elementViolations = textChecks.filter((check) => check.elements > constraints.information.maxElementsPerShot);
sections.information = {
  status: statusFor([...blockViolations, ...charViolations, ...elementViolations], dwellViolations),
  maxTextBlocksPerShot: constraints.information.maxTextBlocksPerShot,
  maxCharsPerShot: constraints.information.maxCharsPerShot,
  maxElementsPerShot: constraints.information.maxElementsPerShot,
  minTextDwellSeconds: constraints.information.minTextDwellSeconds,
  checkedShots: textChecks.length,
  titleDurations: titleDurations.map((d) => round(d)),
  dwellViolations: dwellViolations.map((d) => round(d)),
  blockViolations: blockViolations.map((check) => check.id).filter(Boolean),
  charViolations: charViolations.map((check) => check.id).filter(Boolean),
  elementViolations: elementViolations.map((check) => check.id).filter(Boolean),
};

const scene3d = constraints.scene3d;
if (!scene3d.enabled) {
  sections.scene3d = {status: 'skip', reason: 'scene3d disabled'};
} else {
  const valid =
    scene3d.engine === 'three' &&
    scene3d.renderer === 'webgl' &&
    scene3d.determinism === 'frame-driven' &&
    scene3d.assetMode === 'staticFile-only';
  sections.scene3d = {
    status: valid ? 'pass' : 'warn',
    engine: scene3d.engine,
    renderer: scene3d.renderer,
    determinism: scene3d.determinism,
    assetMode: scene3d.assetMode,
    note: valid ? 'three/webgl/frame-driven/staticFile-only' : 'expected three/webgl/frame-driven/staticFile-only',
  };
}

const score = Object.entries(sections).reduce((total, [key, section]) => {
  const weight = weights[key] ?? 0;
  if (section.status === 'pass' || section.status === 'skip') return total + weight;
  if (section.status === 'warn') return total + weight * 0.6;
  return total;
}, 0);
const overall = Object.values(sections).some((section) => section.status === 'fail')
  ? 'fail'
  : Object.values(sections).some((section) => section.status === 'warn')
    ? 'warn'
    : 'pass';

const report = {
  storyboard: path.relative(projectRootDir, storyboardPath).replace(/\\/g, '/'),
  id: storyboard.id ?? null,
  fps,
  durationSeconds: round((storyboard.durationInFrames ?? 0) / fps),
  shotCount: items.length,
  constraintsVersion: constraints.version,
  overall: {status: overall, score: round(score, 1), maxScore: 100},
  sections,
  generatedAt: new Date().toISOString(),
};

const measureDir = path.join(projectRootDir, 'output', 'measure');
fs.mkdirSync(measureDir, {recursive: true});
const name = path.basename(storyboardPath, '.json');
const jsonPath = path.join(measureDir, `${name}.json`);
const mdPath = path.join(measureDir, `${name}.md`);
fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

const lines = [
  `# Measure: ${name}`,
  '',
  `- status: **${overall}** (${report.overall.score}/100)`,
  `- storyboard: ${report.storyboard}`,
  `- shots: ${items.length}, duration: ${report.durationSeconds}s, fps: ${fps}`,
  '',
  '| section | status | key values |',
  '|---|---|---|',
];
for (const [key, section] of Object.entries(sections)) {
  const values = Object.entries(section)
    .filter(([field]) => !['status', 'reason', 'warnings'].includes(field))
    .slice(0, 5)
    .map(([field, value]) => `${field}=${Array.isArray(value) ? value.length : value}`)
    .join(', ');
  lines.push(`| ${key} | ${section.status} | ${values || section.reason || ''} |`);
}
lines.push('', 'See JSON report for full details.', '');
fs.writeFileSync(mdPath, lines.join('\n'), 'utf8');

const logPath = path.join(projectRootDir, 'output', 'measure.log');
fs.appendFileSync(
  logPath,
  `${new Date().toISOString()} ${name} ${overall} ${report.overall.score}/100\n`
);

console.log(`Measure ${name}: ${overall} ${report.overall.score}/100`);
console.log(`  JSON: ${path.relative(projectRootDir, jsonPath).replace(/\\/g, '/')}`);
console.log(`  MD:   ${path.relative(projectRootDir, mdPath).replace(/\\/g, '/')}`);
for (const [key, section] of Object.entries(sections)) {
  if (section.status !== 'pass' && section.status !== 'skip') {
    console.log(`  - ${key}: ${section.status}${section.warnings?.length ? ` (${section.warnings.join(', ')})` : ''}`);
  }
}
