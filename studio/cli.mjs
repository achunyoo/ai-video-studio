// 统一命令行入口：所有阶段从仓库根用 `node studio/cli.mjs <命令>` 调用，无 safe-run 包装。
// 命令分三类：项目/校验（doctor/init/validate）、人工关口（review-script/approve-script/mvp/approve-mvp）、
// 制作与导出（prepare/music/build/render-scene/assemble/export）、查看与基准（catalog/gallery/capabilities/benchmark）。
// 默认 --project 指向 projects/studio-starter/project.json；生产必须绑定 workspaceProject，--isolated 仅供夹具/演示。
// 每个项目独占 output/studio/<id>/ 作为阶段状态与日志目录，用 withLock 防并发串写。
import fs from 'node:fs';
import path from 'node:path';
import {root,loadProject,writeJson,readJson,hash} from './core/project.mjs';
import {doctor,cancelWork,taskSignal} from './core/runtime.mjs';
import {concurrency} from './core/settings.mjs';
import {withLock} from './core/io.mjs';
import {prepare} from './audio/prepare.mjs';
import {writeScriptReview,approveScript,requireScriptApproval,approveMvp,requireMvpApproval} from './core/review.mjs';
import {requireWorkspace,workspaceProject,claimProject,exportProject} from './core/workspace.mjs';
import {withRenderer,renderProject,renderScenes,assembleScenes,showcase} from './render.mjs';

const args=process.argv.slice(2),cmd=args[0]||'help';
const arg=k=>{const direct=args.find(a=>a.startsWith(k+'='));if(direct)return direct.slice(k.length+1);const i=args.indexOf(k);return i<0?undefined:args[i+1];};
const projectFile=arg('--project')||'projects/studio-starter/project.json';
const help=()=>console.log(`node studio/cli.mjs
  doctor | init --id ID [--workspace-project DIR | --isolated]
  validate | review-script | approve-script | mvp | approve-mvp
  prepare | music | build | export [--project FILE]
  render-scene [--scenes=id1,id2] [--granularity scene|beat] [--beats=0,3] [--force]
  assemble [--project FILE]
  catalog | gallery | capabilities | benchmark
  Rendering: --concurrency N (or STUDIO_CONCURRENCY; default CPU count, capped at 16)
  Beat indexes are global and zero-based. Assemble requires complete coverage.
  Production binds an established workspace project. --isolated is for fixtures/demos.`);

async function withProjectRun(ctx,task){
 return withLock(path.join(ctx.outputDir,'project.lock'),async()=>{
  claimProject(ctx);const started=Date.now(),log=path.join(ctx.outputDir,'run.log');
  const previous=console.log;console.log=(...items)=>{previous(...items);fs.appendFileSync(log,items.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ')+'\n','utf8');};
  const state={command:cmd,projectHash:ctx.projectHash,startedAt:new Date().toISOString(),pid:process.pid,status:'running'};
  writeJson(path.join(ctx.outputDir,'run.json'),state);
  try {
   const result=await task();taskSignal.throwIfAborted();
   writeJson(path.join(ctx.outputDir,'run.json'),{...state,status:'completed',milliseconds:Date.now()-started});return result;
  }catch(error){writeJson(path.join(ctx.outputDir,'run.json'),{...state,status:taskSignal.aborted?'interrupted':'failed',error:error.message,milliseconds:Date.now()-started});throw error;}
  finally{console.log=previous;}
 });
}
const render=task=>withRenderer(task,{limit:arg('--concurrency')});
async function main(){
 if(cmd==='help'||cmd==='--help'){help();return;}
 if(cmd==='doctor'){console.log(JSON.stringify({...doctor(),concurrency:concurrency(arg('--concurrency'))},null,2));return;}
 if(cmd==='catalog'){console.log(fs.readFileSync(path.join(root,'studio/catalog.json'),'utf8'));return;}
 if(cmd==='init'){
  const id=arg('--id')||'new-story';if(!/^[a-z][a-z0-9-]{0,63}$/.test(id))throw new Error('Use a lowercase safe project slug');
  const binding=arg('--workspace-project');if(!binding&&!args.includes('--isolated'))throw new Error('init requires an established --workspace-project DIR or --isolated for a demo');
  const workspace=binding?workspaceProject(binding):null,dir=path.join(root,'projects',id);
  if(fs.existsSync(dir))throw new Error('Project already exists: '+dir);
  fs.mkdirSync(dir,{recursive:true});for(const name of ['project.json','content.json','direction.json'])fs.copyFileSync(path.join(root,'projects/studio-starter',name),path.join(dir,name));
  const file=path.join(dir,'project.json'),p=readJson(file);p.id=id;p.title='新故事';if(workspace)p.workspaceProject=workspace;writeJson(file,p);console.log('Created '+file);return;
 }
 if(cmd==='gallery'||cmd==='capabilities'){
  const id=cmd==='gallery'?'StudioGallery':'CapabilityLab',dir=path.join(root,'output/showcases');fs.mkdirSync(dir,{recursive:true});
  await render(r=>showcase(r,id,path.join(dir,id+'.mp4')));return;
 }
 const ctx=loadProject(projectFile);
 if(cmd==='validate'){console.log('Valid '+ctx.data.id+' '+ctx.data.scenes.length+' scenes · '+ctx.data.video.fps+'fps · '+ctx.data.music.bpm+'BPM · sha256 '+ctx.projectHash);return;}
 if(!['review-script','approve-script','approve-mvp','mvp','prepare','music','build','render-scene','assemble','export','benchmark'].includes(cmd)){help();throw new Error('Unknown command '+cmd);}
 if(cmd!=='benchmark')requireWorkspace(ctx,{isolated:args.includes('--isolated')});
 await withProjectRun(ctx,async()=>{
  if(cmd==='review-script'){console.log('Review '+writeScriptReview(ctx));return;}
  if(cmd==='approve-script'){console.log('Recorded explicit script/voice approval '+approveScript(ctx).digest);return;}
  if(cmd==='approve-mvp'){console.log('Recorded explicit MVP approval '+approveMvp(ctx).videoHash);return;}
  if(cmd==='export'){requireMvpApproval(ctx);exportProject(ctx);return;}
  if(cmd==='benchmark'){
   const records=[];
   for(const n of [4,8,16]) {
    const dest=path.join(ctx.outputDir,'benchmark-'+n+'.mp4'),start=Date.now();
    const media=await withRenderer(r=>showcase(r,'StudioGallery',dest,{frames:60}),{limit:n});
    records.push({concurrency:n,milliseconds:Date.now()-start,media,bytes:fs.statSync(dest).size,nodeMaxRssKb:process.resourceUsage().maxRSS,memoryScope:'Node process only; excludes browser/encoder children'});
   }
   writeJson(path.join(ctx.outputDir,'benchmark.json'),records);console.log(JSON.stringify(records,null,2));return;
  }
  if(cmd==='mvp'){requireScriptApproval(ctx);await prepare(ctx,{mvp:true});await render(r=>renderProject(ctx,r,{mvp:true}));return;}
  if(cmd==='prepare'||cmd==='music'){requireScriptApproval(ctx);await prepare(ctx,{musicOnly:cmd==='music'});return;}
  requireMvpApproval(ctx);await prepare(ctx);
  if(cmd==='build'){await render(r=>renderProject(ctx,r));if(ctx.data.workspaceProject)exportProject(ctx);return;}
  if(cmd==='render-scene'){
   const scenes=arg('--scenes'),beatsArg=arg('--beats');
   const ids=scenes===undefined?[]:scenes.split(',').map(s=>s.trim());
   if(ids.some(s=>!s))throw new Error('Empty --scenes selection');
   const beats=beatsArg===undefined?undefined:beatsArg.split(',').map(s=>s.trim()===''?NaN:Number(s));
   await render(r=>renderScenes(ctx,r,{ids,beats,granularity:arg('--granularity')||'scene',force:args.includes('--force')}));return;
  }
  if(cmd==='assemble'){await assembleScenes(ctx);if(ctx.data.workspaceProject)exportProject(ctx);}
 });
}
process.once('SIGINT',cancelWork);process.once('SIGTERM',cancelWork);
main().catch(e=>{console.error(e.stack||e.message);process.exitCode=taskSignal.aborted?130:1;});
