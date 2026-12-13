import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {root} from './project.mjs';
export const bin=path.join(root,'node_modules/@remotion/compositor-win32-x64-msvc');
export const ffmpeg=process.env.FFMPEG||path.join(bin,'ffmpeg.exe');
export const ffprobe=process.env.FFPROBE||path.join(bin,'ffprobe.exe');
export const audioFfmpeg=process.env.AUDIO_FFMPEG||process.env.FFMPEG||path.join(bin,'ffmpeg.exe');
export function audioTool(){if(process.env.AUDIO_FFMPEG||process.env.FFMPEG)return audioFfmpeg;try{const r=spawnSync('ffmpeg.exe',['-filters'],{encoding:'utf8',windowsHide:true});if(r.status===0&&r.stdout.includes(' sidechaincompress '))return 'ffmpeg.exe';}catch{}return audioFfmpeg;}
export const python=process.env.PYTHON||'python';
export function run(cmd,args){const r=spawnSync(cmd,args,{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024});if(r.error)throw r.error;if(r.status!==0)throw new Error(cmd+' exited '+r.status+'\n'+r.stderr+'\n'+r.stdout);return r;}
export function probe(file){return JSON.parse(run(ffprobe,['-v','error','-show_streams','-show_format','-of','json',file]).stdout);}
export function seconds(file){const s=Number(probe(file).format.duration);if(!Number.isFinite(s)||s<=0)throw new Error('Invalid media '+file);return s;}
export function browser(){const candidates=[process.env.REMOTION_CHROME,...['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].flatMap(e=>[path.join(process.env[e]||'','Google/Chrome/Application/chrome.exe'),path.join(process.env[e]||'','Microsoft/Edge/Application/msedge.exe')])];const found=candidates.find(p=>p&&fs.existsSync(p));if(!found)throw new Error('Set REMOTION_CHROME to an installed Chrome/Edge executable');return found;}
export function doctor(){for(const p of [ffmpeg,ffprobe])if(!fs.existsSync(p))throw new Error('Missing '+p);return {node:process.execPath,python:run(python,['-X','utf8','-c','import sys,numpy,scipy; print(sys.executable); print(numpy.__version__, scipy.__version__)']).stdout.trim(),browser:browser(),ffmpeg,ffprobe};}
