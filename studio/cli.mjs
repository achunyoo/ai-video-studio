import fs from 'node:fs';
import path from 'node:path';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia,renderStill} from '@remotion/renderer';
import {root,loadProject,writeJson,hash,readJson,recipeHash,renderHash} from './core/project.mjs';
import {doctor,run,ffprobe,ffmpeg,browser} from './core/runtime.mjs';
import {prepare,assertPrepared} from './audio/prepare.mjs';
import {writeScriptReview,approveScript,requireScriptApproval,approveMvp,requireMvpApproval} from './core/review.mjs';

const args=process.argv.slice(2),cmd=args[0]||'help';
const arg=k=>{const i=args.indexOf(k);return i<0?undefined:args[i+1];};
const projectFile=arg('--project')||'projects/studio-starter/project.json';
const help=()=>console.log(`node studio/cli.mjs
  doctor | init --id ID | validate [--project FILE]
  review-script | approve-script | mvp | approve-mvp
  prepare | music | render | build [--project FILE]
  render-scene --scenes=id1,id2 [--force] | assemble [--project FILE]
  catalog | gallery | capabilities | benchmark`);

async function renderProject(ctx,{mvp=false}={}){
 const timeline=assertPrepared(ctx,{stage:mvp?'mvp':'final'});const p=ctx.data;const scale=mvp ? p.mvp.width/p.video.width : 1;
 const serveUrl=await bundle({entryPoint:path.join(root,'src/index.ts'),enableCaching:true,logLevel:'error'});
 const props={title:p.title,id:p.id,bpm:timeline.bpm,meter:timeline.meter,scenes:timeline.scenes,audio:false};
 const id='StudioFilm',composition=await selectComposition({serveUrl,id,inputProps:props,browserExecutable:browser(),logLevel:'error'});
 const renderComposition={...composition,width:Math.round(p.video.width*scale/2)*2,height:Math.round(p.video.height*scale/2)*2,fps:p.video.fps,durationInFrames:timeline.durationInFrames};
 fs.mkdirSync(ctx.outputDir,{recursive:true});
 const tag=mvp?'mvp':'final',still=path.join(ctx.outputDir,tag+'-preview.png');
 await renderStill({serveUrl,composition:renderComposition,output:still,frame:Math.min(45,timeline.durationInFrames-1),imageFormat:'png',browserExecutable:browser(),logLevel:'error',chromiumOptions:{gl:'angle'}});
 const silent=path.join(ctx.outputDir,tag+'-silent.mp4');
 await renderMedia({serveUrl,composition:renderComposition,codec:'h264',pixelFormat:'yuv420p',colorSpace:'bt709',crf:mvp?30:18,outputLocation:silent,browserExecutable:browser(),concurrency:mvp?2:4,muted:true,overwrite:true,logLevel:'error',chromiumOptions:{gl:'angle'}});
 const final=path.join(ctx.outputDir,mvp?'draft-mvp.mp4':p.id+'.mp4'),mix=path.join(ctx.assetDir,'mix.wav'),hasMix=fs.existsSync(mix);
 if(!hasMix&&!mvp)throw new Error('Final mix is missing. Prepare the project again.');
 const muxArgs=['-hide_banner','-loglevel','error','-y','-i',silent];if(hasMix)muxArgs.push('-i',mix);muxArgs.push('-map','0:v:0');if(hasMix)muxArgs.push('-map','1:a:0');muxArgs.push('-c:v','copy');if(hasMix)muxArgs.push('-c:a','aac','-b:a','128k');else muxArgs.push('-an');muxArgs.push('-movflags','+faststart','-t',String(timeline.totalSeconds),final);run(ffmpeg,muxArgs);
 const meta=JSON.parse(run(ffprobe,['-v','error','-count_frames','-show_streams','-show_format','-of','json',final]).stdout);
 const video=meta.streams.find(s=>s.codec_type==='video'),audio=meta.streams.find(s=>s.codec_type==='audio');
 if(!video||(hasMix&&!audio)||(!mvp&&!audio)||video.width!==renderComposition.width||video.height!==renderComposition.height||video.pix_fmt!=='yuv420p'||video.r_frame_rate!==`${p.video.fps}/1`||Number(video.nb_read_frames)!==timeline.durationInFrames||Math.abs(Number(meta.format.duration)-timeline.totalSeconds)>.03)throw new Error('Rendered media verification failed: '+JSON.stringify({video,audio,duration:meta.format.duration}));
 const manifest={schemaVersion:1,stage:tag,projectHash:ctx.projectHash,renderHash:renderHash(p),recipeHash:recipeHash(),composition:id,video:{width:video.width,height:video.height,fps:video.r_frame_rate,frames:Number(video.nb_read_frames),pixelFormat:video.pix_fmt},audio:{codec:audio.codec_name,source:mvp?(p.mvp.music?'mvp-mix':'voice-only'):'final-mix'},seconds:Number(meta.format.duration),file:final};
 writeJson(path.join(ctx.outputDir,mvp?'mvp-manifest.json':'render-manifest.json'),manifest);console.log('Rendered and verified '+final);return manifest;
}

 const sceneHash=(p,s,recipe)=>hash({id:s.id,recipe,video:p.video,bpm:p.music.bpm,meter:p.music.meter,
  screen:s.screen,visual:s.visual,durationInFrames:s.durationInFrames,
  captions:(s.captions??[]).map(c=>({text:c.text,startFrame:c.startFrame-s.startFrame,endFrame:c.endFrame-s.startFrame}))});
 async function renderScenes(ctx,{ids=[],force=false}={}){
  const timeline=assertPrepared(ctx,{stage:'final'});const p=ctx.data,segDir=path.join(ctx.outputDir,'segments');
  const all=timeline.scenes,byId=new Map(all.map(s=>[s.id,s]));
  const targets=ids.length?ids.map(id=>{const s=byId.get(id);if(!s)throw new Error('Unknown scene '+id);return s;}):all;
  if(!targets.length)throw new Error('Timeline has no scenes');
  fs.mkdirSync(segDir,{recursive:true});const recipe=recipeHash();
  const manifestPath=path.join(segDir,'manifest.json'),saved=fs.existsSync(manifestPath)?readJson(manifestPath):{};
  if(saved.recipeHash!==recipe){for(const e of fs.readdirSync(segDir))if(e.endsWith('.mp4'))fs.rmSync(path.join(segDir,e));saved.scenes={};saved.recipeHash=recipe;}
  const serveUrl=await bundle({entryPoint:path.join(root,'src/index.ts'),enableCaching:true,logLevel:'error'});
  const props={title:p.title,id:p.id,bpm:timeline.bpm,meter:timeline.meter,scenes:all,audio:false};
  const composition=await selectComposition({serveUrl,id:'StudioFilm',inputProps:props,browserExecutable:browser(),logLevel:'error'});
  const renderComposition={...composition,width:p.video.width,height:p.video.height,fps:p.video.fps,durationInFrames:timeline.durationInFrames};
  let rendered=0,cached=0;
  for(const s of targets){
   const key=sceneHash(p,s,recipe),out=path.join(segDir,s.id+'.mp4');
   if(!force&&saved.scenes?.[s.id]===key&&fs.existsSync(out)){cached++;console.log('Cached scene '+s.id);continue;}
   const first=s.startFrame,last=s.startFrame+s.durationInFrames-1;
   await renderMedia({serveUrl,composition:renderComposition,codec:'h264',pixelFormat:'yuv420p',colorSpace:'bt709',crf:18,
    frameRange:[first,last],outputLocation:out,browserExecutable:browser(),concurrency:4,muted:true,overwrite:true,logLevel:'error',chromiumOptions:{gl:'angle'}});
   saved.scenes=saved.scenes??{};saved.scenes[s.id]=key;rendered++;console.log('Rendered scene '+s.id+' frames '+first+'-'+last);
  }
  const valid=new Set(all.map(s=>s.id));
  writeJson(manifestPath,{schemaVersion:1,recipeHash:recipe,scenes:Object.fromEntries(Object.entries(saved.scenes??{}).filter(([id])=>valid.has(id)))});
  console.log('Scenes rendered '+rendered+' cached '+cached+' of '+targets.length);
 }
 async function assembleScenes(ctx){
  const timeline=assertPrepared(ctx,{stage:'final'});const p=ctx.data,segDir=path.join(ctx.outputDir,'segments');
  const manifestPath=path.join(segDir,'manifest.json');
  if(!fs.existsSync(manifestPath))throw new Error('No segments. Run render-scene first.');
  const meta=readJson(manifestPath),recipe=recipeHash();
  if(meta.recipeHash!==recipe)throw new Error('Code changed after segments were rendered. Re-render scenes.');
  const all=timeline.scenes,missing=all.filter(s=>meta.scenes?.[s.id]!==sceneHash(p,s,recipe)||!fs.existsSync(path.join(segDir,s.id+'.mp4')));
  if(missing.length)throw new Error('Missing or stale scenes: '+missing.map(s=>s.id).join(', ')+'. Run render-scene for them.');
  const listPath=path.join(segDir,'concat.txt');
  fs.writeFileSync(listPath,all.map(s=>"file '"+path.join(segDir,s.id+'.mp4').replace(/\\/g,'/')+"'").join('\n')+'\n','utf8');
  const silent=path.join(ctx.outputDir,'assembled-silent.mp4');run(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',listPath,'-c','copy',silent]);
  const final=path.join(ctx.outputDir,p.id+'.mp4'),mix=path.join(ctx.assetDir,'mix.wav');
  if(!fs.existsSync(mix))throw new Error('Final mix is missing. Prepare the project again.');
  run(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',silent,'-i',mix,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',String(timeline.totalSeconds),final]);
  const info=JSON.parse(run(ffprobe,['-v','error','-count_frames','-show_streams','-show_format','-of','json',final]).stdout);
  const video=info.streams.find(s=>s.codec_type==='video'),audio=info.streams.find(s=>s.codec_type==='audio');
  if(!video||!audio||video.width!==p.video.width||video.height!==p.video.height||Number(video.nb_read_frames)!==timeline.durationInFrames||Math.abs(Number(info.format.duration)-timeline.totalSeconds)>.03)throw new Error('Assembled media verification failed');
  writeJson(path.join(ctx.outputDir,'render-manifest.json'),{schemaVersion:1,stage:'final',pipeline:'segmented',projectHash:ctx.projectHash,renderHash:renderHash(p),recipeHash:recipe,composition:'StudioFilm',scenes:all.map(s=>s.id),video:{width:video.width,height:video.height,fps:video.r_frame_rate,frames:Number(video.nb_read_frames),pixelFormat:video.pix_fmt},audio:{codec:audio.codec_name,source:'final-mix'},seconds:Number(info.format.duration),file:final});
  console.log('Assembled and verified '+final);
 }
async function main(){
 if(cmd==='help'||cmd==='--help'){help();return;}
 if(cmd==='doctor'){console.log(JSON.stringify(doctor(),null,2));return;}
 if(cmd==='catalog'){console.log(fs.readFileSync(path.join(root,'studio/audio/music/catalog.json'),'utf8'));return;}
 if(cmd==='init'){const id=arg('--id')||'new-story';if(!/^[a-z][a-z0-9-]{0,63}$/.test(id))throw new Error('Use a lowercase safe project slug');const dir=path.join(root,'projects',id);if(fs.existsSync(dir))throw new Error('Project already exists: '+dir);fs.mkdirSync(dir,{recursive:true});for(const name of ['project.json','content.json','direction.json'])fs.copyFileSync(path.join(root,'projects/studio-starter',name),path.join(dir,name));const file=path.join(dir,'project.json'),p=readJson(file);p.id=id;p.title='新故事';writeJson(file,p);console.log('Created '+file);return;}
 if(cmd==='gallery'||cmd==='capabilities'){const serveUrl=await bundle({entryPoint:path.join(root,'src/index.ts'),enableCaching:true,logLevel:'error'}),id=cmd==='gallery'?'StudioGallery':'CapabilityLab',c=await selectComposition({serveUrl,id,browserExecutable:browser(),logLevel:'error'}),out=path.join(root,'output/showcases');fs.mkdirSync(out,{recursive:true});const dest=path.join(out,id+'.mp4');await renderMedia({serveUrl,composition:c,codec:'h264',pixelFormat:'yuv420p',crf:18,outputLocation:dest,browserExecutable:browser(),concurrency:4,overwrite:true,logLevel:'error',chromiumOptions:{gl:'angle'}});console.log('Rendered '+dest);return;}
 const ctx=loadProject(projectFile);
 if(cmd==='validate'){console.log('Valid '+ctx.data.id+' '+ctx.data.scenes.length+' scenes · '+ctx.data.video.fps+'fps · '+ctx.data.music.bpm+'BPM · sha256 '+ctx.projectHash);return;}
 if(cmd==='review-script'){console.log('Review '+writeScriptReview(ctx));return;}
 if(cmd==='approve-script'){console.log('Recorded explicit script/voice approval '+approveScript(ctx).digest);return;}
 if(cmd==='approve-mvp'){console.log('Recorded explicit MVP approval '+approveMvp(ctx).videoHash);return;}
 if(cmd==='mvp'){requireScriptApproval(ctx);await prepare(ctx,{mvp:true});await renderProject(ctx,{mvp:true});return;}
 if(cmd==='prepare'||cmd==='music'){requireScriptApproval(ctx);await prepare(ctx);console.log('Prepared '+ctx.data.id);return;}
 if(cmd==='build'||cmd==='render'){requireMvpApproval(ctx);await prepare(ctx);await renderProject(ctx);return;}
 if(cmd==='render-scene'){requireMvpApproval(ctx);await prepare(ctx);const opt=args.find(a=>a.startsWith('--scenes=')),scenesArg=arg('--scenes')||(opt?opt.slice('--scenes='.length):''),ids=scenesArg?scenesArg.split(',').map(s=>s.trim()).filter(Boolean):[];await renderScenes(ctx,{ids,force:args.includes('--force')});return;}
 if(cmd==='assemble'){requireMvpApproval(ctx);await prepare(ctx);await assembleScenes(ctx);return;}
 if(cmd==='benchmark'){const serveUrl=await bundle({entryPoint:path.join(root,'src/index.ts'),enableCaching:true,logLevel:'error'}),bench=await selectComposition({serveUrl,id:'CapabilityBench3D',browserExecutable:browser(),logLevel:'error'});fs.mkdirSync(ctx.outputDir,{recursive:true});for(const [w,h]of [[1080,1920],[1920,1080],[3840,2160]]){const c={...bench,width:w,height:h,durationInFrames:60},t=Date.now();await renderStill({serveUrl,composition:c,output:path.join(ctx.outputDir,'benchmark-'+w+'x'+h+'.png'),frame:30,browserExecutable:browser(),logLevel:'error',chromiumOptions:{gl:'angle'}});console.log(JSON.stringify({scene:'procedural-3d',width:w,height:h,seconds:(Date.now()-t)/1000,frames:1,frame:30}));}return;}
 help();throw new Error('Unknown command '+cmd);
}
main().catch(e=>{console.error(e.stack||e.message);process.exitCode=1;});
