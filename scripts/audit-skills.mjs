// 只读技能审计（npm run skills:list）：列出 vendored/仓库源/Codex 已安装三处的实际文件与 SHA256，
// 并逐文件比对仓库源与已安装副本；不一致时以退出码 1 报错。不修改任何文件，目录缺失按 (not present) 处理。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

// Read-only skill inventory: list actual files and hashes at the known skill
// locations, and verify the installed copy matches the repository source.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'skills', 'vector-video-studio');
const installed = path.join(os.homedir(), '.codex', 'skills', 'vector-video-studio');
const vendored = path.join(root, '.claude', 'skills');

function listFiles(directory) {
  if (!fs.existsSync(directory)) return null;
  const files = [];
  const walk = current => {
    for (const entry of fs.readdirSync(current, {withFileTypes: true})) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        const relative = path.relative(directory, full).split(path.sep).join('/');
        const digest = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
        files.push({relative, digest});
      }
    }
  };
  walk(directory);
  files.sort((a, b) => a.relative.localeCompare(b.relative));
  return files;
}

function print(label, directory, files) {
  console.log('[' + label + '] ' + directory);
  if (files === null) {
    console.log('  (not present)');
    return;
  }
  if (files.length === 0) {
    console.log('  (empty)');
    return;
  }
  for (const file of files) console.log('  ' + file.relative + '  sha256:' + file.digest);
}

const sourceFiles = listFiles(source);
const installedFiles = listFiles(installed);
const vendoredFiles = listFiles(vendored);

console.log('Skill inventory (read-only)');
console.log('');
print('vendored', vendored, vendoredFiles);
console.log('');
print('repository', source, sourceFiles);
console.log('');
print('installed', installed, installedFiles);
console.log('');

const sourceMap = new Map((sourceFiles || []).map(file => [file.relative, file.digest]));
const installedMap = new Map((installedFiles || []).map(file => [file.relative, file.digest]));
const problems = [];
for (const [relative, digest] of sourceMap) {
  if (!installedMap.has(relative)) problems.push('installed copy missing ' + relative);
  else if (installedMap.get(relative) !== digest) problems.push('hash mismatch ' + relative);
}
for (const relative of installedMap.keys()) {
  if (!sourceMap.has(relative)) problems.push('installed copy has extra ' + relative);
}
if (problems.length) {
  console.log('Consistency: MISMATCH');
  for (const problem of problems) console.log('  - ' + problem);
  process.exitCode = 1;
} else {
  console.log('Consistency: MATCH (repository source equals installed copy)');
}
