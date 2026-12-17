// 工作区交付层：把生产项目绑定到含四阶段目录的工作区，并在 build/export 后版本化回流成品。
// claimProject 用 owner.json 防止同 id 被不同项目文件串写；exportProject 校验成片/字幕/封面哈希后，
// 写入 04_成片/<version>、01_思路口播 与 02_素材，且已有交付被用户改动时拒绝覆盖。
// 引擎夹具（--isolated / studio-starter）不要求工作区绑定。
import fs from 'node:fs';
import path from 'node:path';
import {root,readJson,writeJson,fileHash,hash} from './project.mjs';
import {atomicWrite} from './io.mjs';

const folders=['01_思路口播','02_素材','03_过程','04_成片'];
export function workspaceProject(directory){
 const absolute=path.resolve(directory);
 for(const folder of folders)if(!fs.existsSync(path.join(absolute,folder))||!fs.statSync(path.join(absolute,folder)).isDirectory())throw new Error('Bind an established workspace project containing '+folder+': '+absolute);
 return absolute;
}
export function requireWorkspace(ctx,{isolated=false}={}){
 if(ctx.data.workspaceProject)return workspaceProject(path.resolve(ctx.projectDir,ctx.data.workspaceProject));
 if(isolated||ctx.data.id==='studio-starter')return null;
 throw new Error('Production requires workspaceProject pointing to an established project. Use --isolated only for engine fixtures/demos.');
}
export function claimProject(ctx){
 for(const ownerFile of [path.join(ctx.outputDir,'owner.json'),path.join(ctx.assetDir,'owner.json')]){
  if(fs.existsSync(ownerFile)&&path.resolve(readJson(ownerFile).projectFile)!==ctx.projectFile)throw new Error('Project id is already owned by a different project file: '+ctx.data.id);
 }
 for(const directory of [ctx.outputDir,ctx.assetDir])writeJson(path.join(directory,'owner.json'),{projectFile:ctx.projectFile});
}
export function exportProject(ctx){
 const workspace=requireWorkspace(ctx),manifest=readJson(path.join(ctx.outputDir,'render-manifest.json'));
 if(!workspace)throw new Error('Export requires a bound workspaceProject');
 if(manifest.projectHash!==ctx.projectHash)throw new Error('Final delivery is stale: render the current project first');
 if(manifest.fileHash!==fileHash(manifest.file))throw new Error('Final delivery video changed after verification');
 const video=manifest.file,subtitle=path.join(ctx.assetDir,'final','subtitles.srt'),cover=path.join(ctx.outputDir,'final-preview.png');
 const input={projectHash:ctx.projectHash,video:fileHash(video),subtitle:fileHash(subtitle),cover:fs.existsSync(cover)?fileHash(cover):null};
 const version=ctx.data.id+'-'+hash(input).slice(0,16),directory=path.join(workspace,'04_成片',version);
 if(fs.existsSync(directory)){
  const old=readJson(path.join(directory,'delivery.json'));
  for(const [name,digest]of Object.entries(old.files))if(fileHash(path.join(directory,name))!==digest)throw new Error('Existing delivery was edited: '+directory);
  console.log('Verified existing delivery '+directory);
 }
 if(!fs.existsSync(directory)){
 const temp=directory+'.'+process.pid+'.tmp';fs.mkdirSync(temp,{recursive:true});
 try{
  fs.copyFileSync(video,path.join(temp,ctx.data.id+'.mp4'));fs.copyFileSync(subtitle,path.join(temp,'subtitles.srt'));
  if(input.cover)fs.copyFileSync(cover,path.join(temp,'cover.png'));
  const files=Object.fromEntries(fs.readdirSync(temp).map(name=>[name,fileHash(path.join(temp,name))]));
  writeJson(path.join(temp,'delivery.json'),{schemaVersion:1,input,files,source:manifest});
  fs.renameSync(temp,directory);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
 }
 // Each version has its own text/asset directory; user-edited files are never overwritten.
 const textDir=path.join(workspace,'01_思路口播',version);fs.mkdirSync(textDir,{recursive:true});
 const narration=ctx.data.scenes.map(s=>'## '+s.id+'\n\n'+s.narration).join('\n\n');
 const narrationFile=path.join(textDir,'口播.md');
 if(fs.existsSync(narrationFile)&&fs.readFileSync(narrationFile,'utf8')!==narration+'\n')throw new Error('Existing delivery narration was edited: '+narrationFile);
 if(!fs.existsSync(narrationFile))atomicWrite(narrationFile,narration+'\n');
 const review=path.join(ctx.outputDir,'script-review.md');
 const reviewTarget=path.join(textDir,'script-review.md');
 if(fs.existsSync(reviewTarget)&&fileHash(reviewTarget)!==fileHash(review))throw new Error('Existing delivery review was edited: '+reviewTarget);
 if(fs.existsSync(review)&&!fs.existsSync(reviewTarget))fs.copyFileSync(review,reviewTarget);
 const assets=path.join(workspace,'02_素材',version);fs.mkdirSync(assets,{recursive:true});
 const timing=readJson(path.join(ctx.assetDir,'final','timing.json'));
 for(const scene of timing.scenes){const source=path.join(root,'public',scene.speechFile),target=path.join(assets,path.basename(source));if(fs.existsSync(target)&&fileHash(target)!==fileHash(source))throw new Error('Existing delivery asset was edited: '+target);if(!fs.existsSync(target))fs.copyFileSync(source,target);}
 const delivery=readJson(path.join(directory,'delivery.json'));writeJson(path.join(directory,'delivery.json'),{...delivery,complete:true});
 console.log('Exported '+directory);return directory;
}
