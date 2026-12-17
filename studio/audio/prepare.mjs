// 音频准备阶段：在渲染前把口播变成「实测时间线 + 混音 + 配乐 + 字幕」。
// prepare 是主入口，先确认审批（mvpSource），再按 ensureStage 逐阶段产出：音乐预检/score、
// TTS 或导入音频的 voice、mix，最后 buildTimeline 生成 timing 与 srt；各阶段哈希命中则跳过。
// mvp/final 分目录（stageContext + public/studio/<id>/<stage>/），不互相覆盖；mvp 默认干声。
// 时间以实测音频为准，不按字数估算；口播一改，依赖的时间线与画面段全部失效需重测。
import fs from 'node:fs';
import path from 'node:path';
import {hash,fileHash,writeJson,readJson,root,recipeHash} from '../core/project.mjs';
import {runAsync,ffmpeg,audioTool,python} from '../core/runtime.mjs';
import {buildTimeline,srt} from '../core/timeline.mjs';
import {synthesize,cacheName,validateAudio,ttsCacheConfig} from './tts.mjs';
import {ensureStage,mapLimit,validFiles} from '../core/cache.mjs';
import {atomicWrite} from '../core/io.mjs';
import {qualityReport} from '../core/quality.mjs';
import {mvpSource} from '../core/review.mjs';

export function stageContext(ctx,stage='final') {
  return {...ctx,assetDir:path.join(ctx.assetDir,stage),assetPrefix:'studio/'+ctx.data.id+'/'+stage};
}
const audioTiming=t=>({fps:t.fps,durationInFrames:t.durationInFrames,scenes:t.scenes.map(s=>({id:s.id,startFrame:s.startFrame,durationInFrames:s.durationInFrames,speechFile:s.speechFile}))});

export async function prepare(ctx,{mvp=false,musicOnly=false}={}) {
  const stage=mvp?'mvp':'final',sc=stageContext(ctx,stage),{data:p,assetDir,projectDir}=sc;
  fs.mkdirSync(assetDir,{recursive:true});
  const stateDir=path.join(ctx.outputDir,'preparation',stage),cache=path.join(root,'output/cache/tts');
  fs.mkdirSync(cache,{recursive:true});
  const useMusic=!mvp||p.mvp.music===true;
  const source=mvpSource(ctx);
  let musicIdentity;
  if(useMusic) {
    const bank=process.env.STUDIO_DLS||path.join(process.env.WINDIR||'C:/Windows','System32/drivers/gm.dls');
    const preflight=await ensureStage({stateDir,directory:assetDir,name:'music-preflight',
      input:{plan:p.music,audioRecipe:recipeHash('audio'),bank:fileHash(bank),python},files:['music-preflight.json'],
      produce:async temp=>{
        const planFile=path.join(temp,'plan.json');writeJson(planFile,p.music);
        const result=JSON.parse((await runAsync(python,['-X','utf8','studio/audio/music/engine.py','--plan',planFile,'--duration',String(p.video.durationSeconds??600),'--check'])).stdout);
        writeJson(path.join(temp,'music-preflight.json'),result);return result;
      }});
    musicIdentity=preflight.data;
  }
  for(const scene of p.scenes)if(scene.speechFile)validateAudio(path.resolve(projectDir,scene.speechFile));
  const speechFor=async scene=>{
    const voice=p.voices[scene.voice],cfg=scene.speechFile?undefined:ttsCacheConfig();
    const file=scene.speechFile?path.resolve(projectDir,scene.speechFile):path.join(cache,cacheName(scene.narration,voice));
    if(!fs.existsSync(file))await synthesize(scene.narration,voice,file);
    const digest=fileHash(file),measureFile=path.join(cache,digest+'.measurement.json');
    let measurement;
    try {measurement=readJson(measureFile);}catch {}
    if(!measurement||measurement.digest!==digest||hash(measurement.cfg)!==hash(cfg??null)) {
      measurement={digest,cfg:cfg??null,seconds:validateAudio(file,cfg)};writeJson(measureFile,measurement);
    }
    return {id:scene.id,seconds:measurement.seconds,assetFile:sc.assetPrefix+'/'+scene.id+path.extname(file),source:file,digest};
  };
  let speech=[],selected=[],timeline;
  if(mvp) {
    for(const scene of p.scenes) {
      const measured=await speechFor(scene);
      const candidate=buildTimeline({...p,video:{...p.video,durationSeconds:undefined},scenes:[...selected,scene]},[...speech,measured]);
      if(candidate.totalSeconds>p.mvp.seconds) {
        if(!selected.length)throw new Error('First scene exceeds MVP budget; shorten its narration or increase mvp.seconds. Speech was not cropped.');
        break;
      }
      selected.push(scene);speech.push(measured);timeline=candidate;
      if(timeline.totalSeconds>=p.mvp.seconds)break;
    }
  } else {
    speech=await mapLimit(p.scenes,Number(process.env.STUDIO_TTS_CONCURRENCY||2),speechFor);
    selected=p.scenes;timeline=buildTimeline(p,speech);
  }
  for(const s of speech) {
    const dest=path.join(root,'public',s.assetFile);
    if(!fs.existsSync(dest)||fileHash(dest)!==s.digest)atomicWrite(dest,fs.readFileSync(s.source));
  }
  writeJson(path.join(assetDir,'timing.json'),timeline);
  atomicWrite(path.join(assetDir,'subtitles.srt'),srt(timeline));
  if(useMusic) {
    const musicPlan={...p.music};
    if(Array.isArray(musicPlan.sections)) {
      const limit=timeline.totalSeconds*musicPlan.bpm/60;
      musicPlan.sections=musicPlan.sections.filter(s=>s.fromBeat<limit).map(s=>({...s,toBeat:Math.min(s.toBeat,limit)}));
    }
    await ensureStage({stateDir,directory:assetDir,name:'score',input:{musicPlan,musicIdentity,seconds:timeline.totalSeconds,audioRecipe:recipeHash('audio')},files:['score.wav','manifest.json'],produce:async temp=>{
      const plan=path.join(temp,'plan.json');writeJson(plan,musicPlan);
      await runAsync(python,['-X','utf8','studio/audio/music/engine.py','--plan',plan,'--duration',String(timeline.totalSeconds),'--output',temp]);
      validateAudio(path.join(temp,'score.wav'));
    }});
  }
  if(musicOnly)return timeline;
  const voiceRecord=await ensureStage({stateDir,directory:assetDir,name:'voice',input:{timing:audioTiming(timeline),speech:speech.map(s=>s.digest),format:'pcm_s16le-48000-stereo-v2',ffmpeg},files:['voice.wav'],produce:async temp=>{
    const args=['-hide_banner','-loglevel','error','-y'],filters=[];
    for(const [i,s]of timeline.scenes.entries()) {
      args.push('-i',path.join(root,'public',s.speechFile));
      filters.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${Math.round(s.startFrame*48000/timeline.fps)}S:all=1[v${i}]`);
    }
    filters.push(timeline.scenes.map((_,i)=>`[v${i}]`).join('')+`amix=inputs=${timeline.scenes.length}:normalize=0,apad,atrim=duration=${timeline.totalSeconds}[voice]`);
    await runAsync(ffmpeg,[...args,'-filter_complex',filters.join(';'),'-map','[voice]','-c:a','pcm_s16le',path.join(temp,'voice.wav')]);
    validateAudio(path.join(temp,'voice.wav'));
  }});
  const voice=path.join(assetDir,'voice.wav'),score=path.join(assetDir,'score.wav');
  const af=useMusic?audioTool():ffmpeg;
  const mixFilter=af===ffmpeg?'[1:a]volume=0.16[bed];[0:a]volume=1.15[voice];[voice][bed]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=10,aresample=48000[a]':'[0:a]asplit=outputs=2[v][side];[1:a]volume=0.24[bed];[bed][side]sidechaincompress=threshold=0.025:ratio=4:attack=15:release=260[duck];[v][duck]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=10,aresample=48000[a]';
  const mixRecord=await ensureStage({stateDir,directory:assetDir,name:'mix',input:{voice:voiceRecord.files['voice.wav'],score:useMusic?fileHash(score):null,af,filter:useMusic?mixFilter:'dry-copy',seconds:timeline.totalSeconds},files:['mix.wav'],produce:async temp=>{
    const mix=path.join(temp,'mix.wav');let loudness={};
    if(useMusic) {
      await runAsync(af,['-hide_banner','-loglevel','error','-y','-i',voice,'-i',score,'-filter_complex',mixFilter,'-map','[a]','-t',String(timeline.totalSeconds),'-c:a','pcm_s16le',mix]);
      const result=await runAsync(ffmpeg,['-hide_banner','-i',mix,'-af','loudnorm=I=-16:TP=-1.5:LRA=10:print_format=json','-f','null','NUL']);
      loudness=JSON.parse(result.stderr.match(/\{[^{}]+\}/)?.[0]||'{}');
      if(!Number.isFinite(Number(loudness.input_i))||Number(loudness.input_tp)>-1)throw new Error('Mix peak/loudness verification failed');
    }else fs.copyFileSync(voice,mix);
    validateAudio(mix);return loudness;
  }});
  if(hash(source)!==hash(mvpSource(ctx)))throw new Error('Source audio/configuration changed during preparation; retry with stable inputs');
  writeJson(path.join(ctx.outputDir,stage+'-quality-report.json'),qualityReport(p,timeline));
  writeJson(path.join(assetDir,'prepared.json'),{schemaVersion:2,stage,source,projectHash:ctx.projectHash,timelineHash:hash(timeline),timingFileHash:fileHash(path.join(assetDir,'timing.json')),
    assets:Object.fromEntries([...speech.map(s=>path.basename(s.assetFile)),...(useMusic?['score.wav']:[]),'voice.wav','mix.wav'].map(n=>[n,fileHash(path.join(assetDir,n))])),
    loudness:mixRecord.data,subtitleAlignment:'estimated-phrases',totalSeconds:timeline.totalSeconds});
  return timeline;
}

export function assertPrepared(ctx,{stage='final'}={}) {
  const sc=stageContext(ctx,stage),meta=readJson(path.join(sc.assetDir,'prepared.json'));
  if(meta.stage!==stage||meta.projectHash!==ctx.projectHash)throw new Error('Project/stage changed: run prepare again');
  const t=readJson(path.join(sc.assetDir,'timing.json'));
  if(hash(t)!==meta.timelineHash||!validFiles(sc.assetDir,meta.assets))throw new Error('Prepared timeline/assets changed: run prepare again');
  return t;
}
