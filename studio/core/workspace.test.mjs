import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {claimProject,workspaceProject,exportProject} from './workspace.mjs';
import {root,writeJson,fileHash} from './project.mjs';

test('project ownership rejects same-slug aliases in both output and asset directories',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-owner-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const ctx={projectFile:path.join(dir,'one.json'),outputDir:path.join(dir,'output'),assetDir:path.join(dir,'assets'),data:{id:'same'}};
 claimProject(ctx);claimProject(ctx);
 assert.throws(()=>claimProject({...ctx,projectFile:path.join(dir,'two.json')}),/owned/);
 fs.rmSync(ctx.outputDir,{recursive:true,force:true});assert.throws(()=>claimProject({...ctx,projectFile:path.join(dir,'two.json')}),/owned/);
});
test('export is repeatable, repairs interrupted supporting copies and rejects user edits',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-delivery-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const workspace=path.join(dir,'workspace');for(const name of ['01_思路口播','02_素材','03_过程','04_成片'])fs.mkdirSync(path.join(workspace,name),{recursive:true});
 assert.equal(workspaceProject(workspace),workspace);assert.throws(()=>workspaceProject(dir),/01_/);
 const outputDir=path.join(dir,'output'),assetDir=path.join(dir,'assets'),voice='studio/delivery-test-'+process.pid+'/final/one.wav',source=path.join(root,'public',voice);
 fs.mkdirSync(path.dirname(source),{recursive:true});fs.writeFileSync(source,'test voice');t.after(()=>fs.rmSync(path.dirname(path.dirname(source)),{recursive:true,force:true}));
 const ctx={outputDir,assetDir,projectDir:dir,projectHash:'project',data:{id:'example',workspaceProject:workspace,scenes:[{id:'one',narration:'Verified text'}]}};
 fs.mkdirSync(outputDir,{recursive:true});fs.mkdirSync(path.join(assetDir,'final'),{recursive:true});
 const video=path.join(outputDir,'example.mp4');fs.writeFileSync(video,'fixture video');
 writeJson(path.join(outputDir,'render-manifest.json'),{projectHash:'project',file:video,fileHash:fileHash(video)});
 fs.writeFileSync(path.join(assetDir,'final','subtitles.srt'),'subtitle');writeJson(path.join(assetDir,'final','timing.json'),{scenes:[{speechFile:voice}]});
 const delivery=exportProject(ctx);assert.equal(exportProject(ctx),delivery);
 const version=path.basename(delivery),text=path.join(workspace,'01_思路口播',version,'口播.md');fs.rmSync(text);exportProject(ctx);assert.ok(fs.existsSync(text));
 fs.writeFileSync(text,'user edit');assert.throws(()=>exportProject(ctx),/edited/);
 fs.writeFileSync(video,'tampered video');assert.throws(()=>exportProject(ctx),/changed after verification/);
});
