// 项目基础层：定义仓库根、统一 hash/readJson/writeJson 工具，并加载校验 project.json。
// resolveModules 把 content.json + direction.json 合并进项目，且禁止导演字段越权改口播/屏幕内容。
// 三套 hash 用途不同：fileHash 校验单文件，recipeHash 对配方源码（src+渲染核心或 studio/audio）取指纹，
// renderHash 只对影响画面的字段取指纹；缓存键与审批绑定都建立在这些 hash 之上。
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {resolveModules} from './contracts.mjs';
import {atomicWrite} from './io.mjs';
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
export const hash=value=>createHash('sha256').update(Buffer.isBuffer(value)?value:(JSON.stringify(value)??'undefined')).digest('hex');
export const readJson=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/u,''));
export function writeJson(file,value){atomicWrite(file,JSON.stringify(value,null,2)+'\n');}
export const fileHash=file=>hash(fs.readFileSync(file));
export function recipeHash(scope='visual'){
 const files=[];
 const add=f=>{if(fs.existsSync(f))files.push([path.relative(root,f).replace(/\\/g,'/'),fileHash(f)]);};
 const walk=dir=>{for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const f=path.join(dir,e.name);if(e.isDirectory()&&!['output','samples','__pycache__'].includes(e.name))walk(f);else if(e.isFile()&&!/^test_|\.test\./.test(e.name)&&/\.(tsx?|mjs|py|json)$/.test(e.name))add(f);}};
 if(scope==='audio')walk(path.join(root,'studio/audio'));
 else {walk(path.join(root,'src'));for(const n of ['motion.mjs','settings.mjs','segments.mjs'])add(path.join(root,'studio/core',n));add(path.join(root,'studio/render.mjs'));add(path.join(root,'studio/catalog.json'));}
 for(const n of ['package.json','package-lock.json','remotion.config.ts'])add(path.join(root,n));
 return hash(files);
}
export function renderHash(p){return hash({...p,creative:undefined,voices:undefined,scenes:p.scenes.map(({voice,narration,subtitles,speechFile,speechTranscript,...visual})=>visual)});}
const check=(ok,message)=>{if(!ok)throw new Error(message);};
const finite=n=>typeof n==='number'&&Number.isFinite(n);
export function validateProject(p){
 check(p.schemaVersion===1,'Project schemaVersion must be 1');check(/^[a-z][a-z0-9-]{0,63}$/.test(p.id),'Invalid project id');check(typeof p.title==='string'&&p.title.trim(),'Project title required');
 check(p.video&&[p.video.width,p.video.height,p.video.fps].every(n=>Number.isInteger(n)&&n>0),'Positive integer video width, height, fps required');check(p.video.width%2===0&&p.video.height%2===0,'Video dimensions must be even');
 if(p.video.durationSeconds!==undefined)check(finite(p.video.durationSeconds)&&p.video.durationSeconds>0,'Invalid durationSeconds');
 p.mvp={seconds:15,width:540,...p.mvp};check(finite(p.mvp.seconds)&&p.mvp.seconds>0&&Number.isInteger(p.mvp.width)&&p.mvp.width>=2&&p.mvp.width%2===0,'Invalid MVP seconds/width');
 check(p.music&&finite(p.music.bpm)&&p.music.bpm>=30&&p.music.bpm<=300&&Number.isInteger(p.music.meter)&&p.music.meter>0,'Invalid music tempo/meter');
 const catalog=readJson(path.join(root,'studio/catalog.json'));check(catalog.musicPresets.includes(p.music.preset),'Unknown music preset');
 check(p.voices&&typeof p.voices==='object','Voices required');for(const [name,v]of Object.entries(p.voices)){
 check(v&&((typeof v.prompt==='string'&&v.prompt.trim())||(typeof v.name==='string'&&v.name.trim())),'Voice prompt or legacy name required: '+name);
 if(v.rate!==undefined){const rate=typeof v.rate==='string'&&/^[+-]?\d+(\.\d+)?%$/.test(v.rate.trim())?1+Number(v.rate.trim().slice(0,-1))/100:Number(v.rate);check(Number.isFinite(rate)&&rate>=.5&&rate<=2,'Invalid voice rate: '+name);}}
 check(Array.isArray(p.scenes)&&p.scenes.length>0,'At least one scene required');const ids=new Set();
 for(const s of p.scenes){check(/^[a-z][a-z0-9-]{0,63}$/.test(s.id)&&!ids.has(s.id),'Invalid/duplicate scene id');ids.add(s.id);check(typeof s.narration==='string'&&s.narration.trim(),'Narration required: '+s.id);check(p.voices[s.voice],'Unknown voice: '+s.voice);if(s.speechFile)check(s.speechTranscript===s.narration,'Imported speechTranscript must match narration');if(s.subtitles)check(Array.isArray(s.subtitles)&&s.subtitles.length>0&&s.subtitles.every(x=>typeof x==='string'&&x.trim()),'Invalid subtitle phrases');if(s.pauseAfterSeconds!==undefined)check(finite(s.pauseAfterSeconds)&&s.pauseAfterSeconds>=0,'Invalid pause');
 const objects=s.screen?.objects??[];check(Array.isArray(objects),'screen.objects must be an array');const objectIds=new Set();for(const o of objects){check(typeof o.id==='string'&&!objectIds.has(o.id),'Invalid/duplicate object id');objectIds.add(o.id);check(catalog.objects.includes(o.type),'Unknown object type '+o.type);if(o.type==='bars')check(Array.isArray(o.values)&&o.values.length>0&&o.values.every(n=>finite(n)&&n>=0),'Invalid chart values');if(o.action!==undefined)check(['idle','walk','point','react'].includes(o.action),'Invalid object action');if(o.durationSeconds!==undefined)check(finite(o.durationSeconds)&&o.durationSeconds>0,'Invalid object durationSeconds');}
 for(const o of objects)if(o.targetRef!==undefined)check(objectIds.has(o.targetRef),'Unknown targetRef '+o.targetRef);
 const v=s.visual;check(v&&typeof v==='object','Visual direction required: '+s.id);if(v.background)check(catalog.backgrounds.includes(v.background),'Unknown background');if(v.template)check(catalog.templates.includes(v.template),'Unknown template');if(v.transition)check(catalog.transitions.includes(v.transition.type)&&(v.transition.durationFrames===undefined||(Number.isInteger(v.transition.durationFrames)&&v.transition.durationFrames>0)),'Invalid transition');
 if(v.camera)for(const [key,value]of Object.entries(v.camera)){check(['fromScale','toScale','fromX','toX'].includes(key)&&finite(value),'Invalid camera '+key);if(key.endsWith('Scale'))check(value>0,'Camera scale must be positive');}
 const layers=new Set();for(const l of v.layers??[]){check(typeof l.id==='string'&&!layers.has(l.id),'Invalid/duplicate layer id');layers.add(l.id);check(objectIds.has(l.contentRef),'Unknown contentRef '+l.contentRef);check(!l.unit||['seconds','beats'].includes(l.unit),'Invalid track unit');for(const k of ['x','y','width','scale','rotation','opacity','beatAccent','enterSeconds','exitSeconds'])if(l[k]!==undefined)check(finite(l[k])&&(!['width','scale'].includes(k)||l[k]>0)&&(!['enterSeconds','exitSeconds'].includes(k)||l[k]>=0),'Invalid layer '+k);for(const [key,track] of Object.entries(l.tracks??{})){check(catalog.motions.includes(key)&&Array.isArray(track)&&track.length>0,'Invalid track '+key);let last=-1;for(const frame of track){check(finite(frame.at)&&frame.at>=0&&frame.at>last&&finite(frame.value)&&(!frame.ease||['linear','smooth','out'].includes(frame.ease)),'Invalid/unsorted keyframe');last=frame.at;}}}
 }return p;
}
export function loadProject(file){const absolute=path.resolve(root,file),projectDir=path.dirname(absolute),data=validateProject(resolveModules(readJson(absolute),projectDir));return {data,projectDir,projectFile:absolute,projectHash:hash(data),assetDir:path.join(root,'public/studio',data.id),outputDir:path.join(root,'output/studio',data.id)};}
