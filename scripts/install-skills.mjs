// 技能安装器（npm run skills:install）：把仓库内 skills/vector-video-studio 整目录（含 references）
// 复制到 ~/.codex/skills/vector-video-studio。只安装本仓库自有技能，不拉取第三方仓库/图片生成技能；
// 变更后可用 skills:list 核对安装副本与源逐文件一致。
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
