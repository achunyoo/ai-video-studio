// 进程与外部工具层：定位项目自带 FFmpeg/FFprobe/Python，封装同步与异步子进程调用。
// run/runAsync 统一了 cwd、编码、错误抛出与 output 日志；taskSignal 是全局中断信号，
// 供渲染/TTS 在收到中断时协作退出。默认 FFmpeg 来自 node_modules 内 compositor，不依赖全局 PATH。
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync,spawn} from 'node:child_process';
import {root} from './project.mjs';
export {browser} from './settings.mjs';
import {browser} from './settings.mjs';
export const bin=path.join(root,'node_modules/@remotion/compositor-win32-x64-msvc');
export const ffmpeg=process.env.FFMPEG||path.join(bin,'ffmpeg.exe');
export const ffprobe=process.env.FFPROBE||path.join(bin,'ffprobe.exe');
export const audioFfmpeg=process.env.AUDIO_FFMPEG||process.env.FFMPEG||path.join(bin,'ffmpeg.exe');
export function audioTool(){if(process.env.AUDIO_FFMPEG||process.env.FFMPEG)return audioFfmpeg;try{const r=spawnSync('ffmpeg.exe',['-filters'],{encoding:'utf8',windowsHide:true});if(r.status===0&&r.stdout.includes(' sidechaincompress '))return 'ffmpeg.exe';}catch{}return audioFfmpeg;}
export const python=process.env.PYTHON||'python';
export function run(cmd,args){const r=spawnSync(cmd,args,{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024});if(r.error)throw r.error;if(r.status!==0)throw new Error(cmd+' exited '+r.status+'\n'+r.stderr+'\n'+r.stdout);return r;}
const controller=new AbortController(),children=new Set();
export const taskSignal=controller.signal;
export function cancelWork(){
 controller.abort(new Error('Task interrupted'));
 for(const child of children)if(child.pid){
  if(process.platform==='win32')spawnSync('taskkill.exe',['/PID',String(child.pid),'/T','/F'],{windowsHide:true});
  else child.kill('SIGTERM');
 }
}
export function runAsync(cmd,args,{progress=false}={}){
 taskSignal.throwIfAborted();
 return new Promise((resolve,reject)=>{
  const child=spawn(cmd,args,{cwd:root,windowsHide:true,env:{...process.env,PYTHONUTF8:'1',PYTHONIOENCODING:'utf-8'}});
  children.add(child);let stdout='',stderr='';
  child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
  child.stdout.on('data',s=>{stdout+=s;if(progress)process.stdout.write(s);});
  child.stderr.on('data',s=>{stderr+=s;if(progress)process.stderr.write(s);if(stderr.length>16*1024*1024)stderr=stderr.slice(-16*1024*1024);});
  child.once('error',error=>{children.delete(child);reject(error);});
  child.once('close',status=>{children.delete(child);if(status!==0)reject(new Error(cmd+' exited '+status+'\n'+stderr));else resolve({stdout,stderr,status});});
 });
}
export function probe(file){return JSON.parse(run(ffprobe,['-v','error','-show_streams','-show_format','-of','json',file]).stdout);}
export function seconds(file){const s=Number(probe(file).format.duration);if(!Number.isFinite(s)||s<=0)throw new Error('Invalid media '+file);return s;}
export function doctor(){for(const p of [ffmpeg,ffprobe])if(!fs.existsSync(p))throw new Error('Missing '+p);return {node:process.execPath,python:run(python,['-X','utf8','-c','import sys,numpy,scipy; print(sys.executable); print(numpy.__version__, scipy.__version__)']).stdout.trim(),browser:browser(),ffmpeg,ffprobe};}
