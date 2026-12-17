import fs from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia,renderStill,openBrowser,makeCancelSignal} from '@remotion/renderer';
import {root,hash,fileHash,recipeHash,renderHash,writeJson,readJson,loadProject} from './core/project.mjs';
import {browser,concurrency,renderEnvironment} from './core/settings.mjs';
import {runAsync,ffmpeg,taskSignal} from './core/runtime.mjs';
import {temporaryFile} from './core/io.mjs';
import {verifyMedia} from './core/media.mjs';
import {ensureStage} from './core/cache.mjs';
import {segmentPlan,assertCoverage} from './core/segments.mjs';
import {assertPrepared,stageContext} from './audio/prepare.mjs';
import {mvpSource,mvpProvenance} from './core/review.mjs';

export async function withRenderer(task,{limit}={}) {
  const n=concurrency(limit),cancel=makeCancelSignal();let session;
  const interrupt=()=>cancel.cancel();taskSignal.addEventListener('abort',interrupt,{once:true});
  const get=async()=>{
    taskSignal.throwIfAborted();
    if(!session) {
      const started=Date.now(),serveUrl=await bundle({entryPoint:path.join(root,'src/index.ts'),enableCaching:true,logLevel:'error'});
      const puppeteerInstance=await openBrowser('chrome',{browserExecutable:browser(),chromiumOptions:{gl:'angle'},logLevel:'error'});
      session={serveUrl,puppeteerInstance,browserExecutable:browser(),logLevel:'error',chromiumOptions:{gl:'angle'},cancelSignal:cancel.cancelSignal};
      console.log(JSON.stringify({stage:'renderer-open',milliseconds:Date.now()-started,concurrency:n}));
    }
    return session;
  };
  const media=async options=>{
    const context=await get();let last=0;const started=Date.now();
    await renderMedia({...context,codec:'h264',pixelFormat:'yuv420p',colorSpace:'bt709',crf:18,muted:true,overwrite:true,concurrency:n,...options,onProgress:p=>{
      if(Date.now()-last>2000||p.progress===1){last=Date.now();console.log(JSON.stringify({stage:'render',totalFrames:options.frameRange?options.frameRange[1]-options.frameRange[0]+1:options.composition.durationInFrames,renderedFrames:p.renderedFrames,encodedFrames:p.encodedFrames,progress:p.progress,concurrency:n,milliseconds:Date.now()-started}));}
    }});
  };
  try {return await task({get,media});}
  finally {taskSignal.removeEventListener('abort',interrupt);if(session)await session.puppeteerInstance.close({silent:true});}
}

async function film(renderer,p,timeline,{mvp=false}={}) {
  const context=await renderer.get(),scale=mvp?p.mvp.width/p.video.width:1;
  const props={title:p.title,id:p.id,bpm:timeline.bpm,meter:timeline.meter,scenes:timeline.scenes,audio:false};
  const composition=await selectComposition({...context,id:'StudioFilm',inputProps:props});
  return {...composition,width:Math.round(p.video.width*scale/2)*2,height:Math.round(p.video.height*scale/2)*2,fps:p.video.fps,durationInFrames:timeline.durationInFrames};
}
function videoSettings(p,t,{mvp=false}={}) {
  const scale=mvp?p.mvp.width/p.video.width:1;
  return {width:Math.round(p.video.width*scale/2)*2,height:Math.round(p.video.height*scale/2)*2,fps:p.video.fps,frames:t.durationInFrames};
}

async function mux(ctx,timeline,silent,{mvp=false,pipeline='full'}={}) {
  const p=ctx.data,tag=mvp?'mvp':'final',sc=stageContext(ctx,tag),file=mvp?'draft-mvp.mp4':p.id+'.mp4',mix=path.join(sc.assetDir,'mix.wav');
  const expected={...videoSettings(p,timeline,{mvp}),audio:true};
  let verification;
  if(loadProject(ctx.projectFile).projectHash!==ctx.projectHash)throw new Error('Project changed during render; retry with stable inputs');
  await ensureStage({stateDir:path.join(ctx.outputDir,'render-cache'),directory:ctx.outputDir,name:tag+'-mux',input:{video:fileHash(silent),mix:fileHash(mix),expected,mux:'aac128-bt709-v2'},files:[file],produce:async temp=>{
    const target=path.join(temp,file);
    await runAsync(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',silent,'-i',mix,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',String(timeline.totalSeconds),target]);
    verification=verifyMedia(target,expected);taskSignal.throwIfAborted();
  }});
  verification??=verifyMedia(path.join(ctx.outputDir,file),expected);
  // Both full and segmented pipelines derive the cover from the verified current video.
  // A previous full render must not leave an unrelated cover beside a new assembled film.
  const preview=tag+'-preview.png',previewFrame=Math.min(45,timeline.durationInFrames-1);
  await ensureStage({stateDir:path.join(ctx.outputDir,'render-cache'),directory:ctx.outputDir,name:tag+'-preview',input:{video:fileHash(path.join(ctx.outputDir,file)),frame:previewFrame},files:[preview],produce:async temp=>{
    await runAsync(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',path.join(ctx.outputDir,file),'-ss',String(previewFrame/p.video.fps),'-frames:v','1',path.join(temp,preview)]);
  }});
  const manifest={schemaVersion:2,stage:tag,pipeline,projectHash:ctx.projectHash,renderHash:renderHash(p),recipeHash:recipeHash(),audioRecipeHash:recipeHash('audio'),environment:renderEnvironment(),composition:'StudioFilm',...verification,file:path.join(ctx.outputDir,file),fileHash:fileHash(path.join(ctx.outputDir,file))};
  if(mvp){manifest.source=readJson(path.join(sc.assetDir,'prepared.json')).source;manifest.provenance=mvpProvenance(ctx);if(hash(manifest.source)!==hash(mvpSource(ctx)))throw new Error('MVP source changed during render');}
  writeJson(path.join(ctx.outputDir,mvp?'mvp-manifest.json':'render-manifest.json'),manifest);
  console.log('Rendered and verified '+manifest.file);return manifest;
}

export async function renderProject(ctx,renderer,{mvp=false}={}) {
  const tag=mvp?'mvp':'final',t=assertPrepared(ctx,{stage:tag}),p=ctx.data,file=tag+'-silent.mp4',recipe=recipeHash();
  const input={recipe,video:p.video,scenes:t.scenes.map(({narration,voice,speechFile,speechTranscript,...s})=>s),settings:videoSettings(p,t,{mvp}),environment:renderEnvironment()};
  await ensureStage({stateDir:path.join(ctx.outputDir,'render-cache'),directory:ctx.outputDir,name:tag+'-silent',input,files:[file],produce:async temp=>{
    const composition=await film(renderer,p,t,{mvp});
    await renderer.media({composition,outputLocation:path.join(temp,file),crf:mvp?30:18});
    verifyMedia(path.join(temp,file),videoSettings(p,t,{mvp}));
  }});
  if(recipeHash()!==recipe)throw new Error('Visual code changed during rendering; re-render with stable inputs');
  return mux(ctx,t,path.join(ctx.outputDir,file),{mvp});
}

function segmentDirectory(ctx,recipe){return path.join(ctx.outputDir,'segments',recipe);}
function recordValid(record,plan,dir){try{return record?.hash===plan.hash&&fileHash(path.join(dir,record.file))===record.fileHash;}catch{return false;}}
export async function renderScenes(ctx,renderer,{ids=[],beats,granularity='scene',force=false}={}) {
  const t=assertPrepared(ctx),p=ctx.data,recipe=hash({visual:recipeHash(),environment:renderEnvironment()}),dir=segmentDirectory(ctx,recipe),manifestFile=path.join(dir,'manifest.json');
  fs.mkdirSync(dir,{recursive:true});let saved;
  try{saved=readJson(manifestFile);}catch{saved={schemaVersion:2,recipe,segments:{},modes:{}};}
  const plan=segmentPlan(p,t,{ids,beats,granularity,recipe}),missing=plan.filter(item=>force||!recordValid(saved.segments[item.key],item,dir));
  console.log(JSON.stringify({stage:'segment-plan',total:plan.length,cached:plan.length-missing.length,render:missing.length}));
  if(!missing.length){for(const item of plan)saved.modes[item.sceneId]=item.granularity;writeJson(manifestFile,saved);return;}
  const composition=await film(renderer,p,t);
  for(const item of missing) {
    const file=item.key.replace(':','-beat-')+'-'+item.hash+'.mp4',dest=path.join(dir,file),temp=temporaryFile(dest);
    try {
      await renderer.media({composition,frameRange:[item.startFrame,item.endFrame-1],outputLocation:temp});
      const media=verifyMedia(temp,{...p.video,frames:item.endFrame-item.startFrame});
      if(hash({visual:recipeHash(),environment:renderEnvironment()})!==recipe)throw new Error('Visual code changed during segment rendering');
      taskSignal.throwIfAborted();fs.renameSync(temp,dest);
      saved.segments[item.key]={...item,file,fileHash:fileHash(dest),media};saved.modes[item.sceneId]=item.granularity;
      writeJson(manifestFile,saved);
      console.log('Rendered '+item.key+' frames '+item.startFrame+'-'+(item.endFrame-1));
    }finally{fs.rmSync(temp,{force:true});}
  }
}

export async function assembleScenes(ctx) {
  const t=assertPrepared(ctx),p=ctx.data,recipe=hash({visual:recipeHash(),environment:renderEnvironment()}),dir=segmentDirectory(ctx,recipe),file=path.join(dir,'manifest.json');
  if(!fs.existsSync(file))throw new Error('No current segments. Run render-scene first.');
  const saved=readJson(file),plan=[];
  for(const scene of t.scenes)plan.push(...segmentPlan(p,{...t,scenes:[scene]},{granularity:saved.modes[scene.id]||'scene',recipe}));
  assertCoverage(plan,t.durationInFrames);
  const missing=plan.filter(item=>!recordValid(saved.segments[item.key],item,dir));
  if(missing.length)throw new Error('Missing or stale segments: '+missing.map(s=>s.key).join(', ')+'. Complete beat coverage with render-scene --granularity beat, or render these scenes.');
  const codecs=new Set(plan.map(item=>{const v=saved.segments[item.key].media.video;return JSON.stringify([v.width,v.height,v.fps,v.codec,v.pixelFormat,v.timeBase]);}));
  if(codecs.size!==1)throw new Error('Incompatible segment encoding parameters');
  const concat=path.join(dir,'concat.txt');
  // Relative generated ASCII file names avoid escaping workspace Unicode, apostrophes or drive letters.
  fs.writeFileSync(concat,plan.map(item=>"file '"+saved.segments[item.key].file+"'").join('\n')+'\n','utf8');
  const silent='assembled-silent.mp4';
  await ensureStage({stateDir:path.join(ctx.outputDir,'render-cache'),directory:ctx.outputDir,name:'assembled-silent',input:plan.map(item=>({range:[item.startFrame,item.endFrame],file:saved.segments[item.key].fileHash})),files:[silent],produce:async temp=>{
    const target=path.join(temp,silent);
    await runAsync(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',concat,'-c','copy',target]);
    verifyMedia(target,videoSettings(p,t));
  }});
  return mux(ctx,t,path.join(ctx.outputDir,silent),{pipeline:'segmented'});
}

export async function showcase(renderer,id,destination,{frames}={}) {
  const context=await renderer.get(),composition=await selectComposition({...context,id});
  if(frames)composition.durationInFrames=frames;
  await renderer.media({composition,outputLocation:destination});
  return verifyMedia(destination,{width:composition.width,height:composition.height,fps:composition.fps,frames:composition.durationInFrames});
}
export async function benchmarkStill(renderer,directory){
 const context=await renderer.get(),base=await selectComposition({...context,id:'CapabilityBench3D'}),records=[];
 for(const [width,height]of [[1080,1920],[1920,1080],[3840,2160]]){
  const start=Date.now();await renderStill({...context,composition:{...base,width,height},output:path.join(directory,'benchmark-'+width+'x'+height+'.png'),frame:30});
  records.push({width,height,frame:30,milliseconds:Date.now()-start});
 }
 return records;
}
