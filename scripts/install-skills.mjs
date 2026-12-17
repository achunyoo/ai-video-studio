import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const source = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../skills/vector-video-studio');
const target = path.join(os.homedir(), '.codex', 'skills', 'vector-video-studio');
if (!fs.existsSync(path.join(source, 'SKILL.md'))) {
  throw new Error(`Missing repository skill: ${path.join(source, 'SKILL.md')}`);
}
fs.mkdirSync(path.dirname(target), {recursive: true});
fs.cpSync(source, target, {recursive: true, force: true});
console.log(`Installed ${source} -> ${target}`);
