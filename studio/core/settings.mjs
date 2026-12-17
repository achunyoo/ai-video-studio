// 运行环境设置：解析浏览器路径与渲染并发（--concurrency / STUDIO_CONCURRENCY，默认按 CPU 封顶 16）。
// renderEnvironment 采集浏览器可执行文件、字体、Remotion 版本等指纹，作为缓存键的一部分——
// 环境变化会使渲染缓存失效，避免复用在其他机器上生成的画面。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

let environment;
export function renderEnvironment(){
 if(environment)return environment;
 const executable=browser(),digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 const fontDir=path.join(process.env.WINDIR||'C:/Windows','Fonts');
 const fonts=(process.env.STUDIO_FONT_FILES?process.env.STUDIO_FONT_FILES.split(path.delimiter):['msyh.ttc','msyhbd.ttc','arial.ttf'].map(n=>path.join(fontDir,n))).filter(f=>fs.existsSync(f));
 const versions=Object.fromEntries(['remotion','@remotion/renderer','@remotion/bundler'].map(name=>{
  const file=fileURLToPath(new URL('../../node_modules/'+name+'/package.json',import.meta.url));
  return [name,JSON.parse(fs.readFileSync(file,'utf8')).version];
 }));
 environment={browser:executable,browserHash:digest(executable),browserVersions:fs.readdirSync(path.dirname(executable)).filter(n=>/^\d+\.\d+/.test(n)).sort(),fonts:fonts.map(f=>({file:f,hash:digest(f)})),versions,platform:process.platform,arch:process.arch};
 return environment;
}

export function concurrency(value, env = process.env) {
  const configured = value ?? env.STUDIO_CONCURRENCY;
  const result = configured === undefined ? Math.min(16, os.availableParallelism?.() ?? os.cpus().length) : Number(configured);
  if (!Number.isInteger(result) || result < 1 || result > 256) throw new Error('Concurrency must be an integer between 1 and 256');
  return result;
}

export function browser(env = process.env, {optional = false} = {}) {
  if (env.REMOTION_CHROME) {
    if (!fs.existsSync(env.REMOTION_CHROME) || !fs.statSync(env.REMOTION_CHROME).isFile()) throw new Error('REMOTION_CHROME does not name an executable file');
    return env.REMOTION_CHROME;
  }
  const candidates = ['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].filter(e => env[e]).flatMap(e => [
    path.join(env[e], 'Google/Chrome/Application/chrome.exe'),
    path.join(env[e], 'Microsoft/Edge/Application/msedge.exe'),
  ]);
  const found = candidates.find(p => fs.existsSync(p));
  if (!found && !optional) throw new Error('Set REMOTION_CHROME to an installed Chrome/Edge executable');
  return found;
}
