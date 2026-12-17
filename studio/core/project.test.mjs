import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadProject,root,writeJson,recipeHash,renderHash} from './project.mjs';
import {scriptDigest,writeScriptReview,approveScript,requireScriptApproval,approveMvp,requireMvpApproval,mvpSource,mvpProvenance} from './review.mjs';
import {hash,fileHash} from './project.mjs';

function sampleManifest(ctx){
 const dir=path.join(ctx.assetDir,'mvp');fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'mix.wav'),'isolated test audio');writeJson(path.join(dir,'timing.json'),{scenes:[]});
 writeJson(path.join(dir,'prepared.json'),{assets:{'mix.wav':fileHash(path.join(dir,'mix.wav'))},timelineHash:hash({scenes:[]}),timingFileHash:fileHash(path.join(dir,'timing.json'))});
 const file=path.join(ctx.outputDir,'draft-mvp.mp4');fs.mkdirSync(ctx.outputDir,{recursive:true});fs.writeFileSync(file,'test media');
 writeJson(path.join(ctx.outputDir,'mvp-manifest.json'),{schemaVersion:2,renderHash:renderHash(ctx.data),recipeHash:recipeHash(),audioRecipeHash:recipeHash('audio'),source:mvpSource(ctx),provenance:mvpProvenance(ctx),file,fileHash:fileHash(file)});
}

const temp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-contract-'));
const testPrefix='case-'+process.pid+'-'+Date.now();
let projectIndex=0;
const makeProject=()=>{
 const index=projectIndex++,id=testPrefix+'-'+index;const dir=path.join(temp,id);fs.mkdirSync(dir);
 writeJson(path.join(dir,'project.json'),{schemaVersion:1,id,title:'Generic video',contentFile:'content.json',directionFile:'direction.json',video:{fps:30,width:1080,height:1920},mvp:{seconds:15,width:540},music:{preset:'baroque-bright',bpm:112,meter:4}});
 writeJson(path.join(dir,'content.json'),{schemaVersion:1,brief:{audience:'viewers',takeaway:'one idea'},voices:{n:{name:'voice',rate:'+0%',pitch:'+0Hz'}},scenes:[{id:'intro',voice:'n',narration:'A complete sentence.',screen:{headline:'The point',objects:[{id:'card',type:'card',text:'Text',value:'Value'}]}}]});
 writeJson(path.join(dir,'direction.json'),{schemaVersion:1,scenes:[{sceneId:'intro',visual:{background:'studio',layers:[{id:'entry',contentRef:'card',tracks:{x:[{at:0,value:1},{at:1,value:.5}]}}]}}]});
 return loadProject(path.join(dir,'project.json'));
};
test('module merge keeps visual nested correctly and rejects cross-role writes',(t)=>{
 const ctx=makeProject();t.after(()=>fs.rmSync(ctx.projectDir,{recursive:true,force:true}));assert.equal(ctx.data.scenes[0].visual.background,'studio');assert.equal(ctx.data.scenes[0].visual.layers[0].contentRef,'card');
 const content=JSON.parse(fs.readFileSync(path.join(ctx.projectDir,'content.json')));content.scenes[0].visual={background:'paper'};writeJson(path.join(ctx.projectDir,'content.json'),content);assert.throws(()=>loadProject(ctx.projectFile),/Content agent cannot provide visual/);
 const direction=JSON.parse(fs.readFileSync(path.join(ctx.projectDir,'direction.json')));direction.scenes[0].screen={headline:'forbidden'};writeJson(path.join(ctx.projectDir,'direction.json'),direction);assert.throws(()=>loadProject(ctx.projectFile),/cannot override content/i);
});
test('script review and MVP approvals are explicit and invalidate on changes',(t)=>{
 const ctx=makeProject();t.after(()=>{fs.rmSync(ctx.outputDir,{recursive:true,force:true});fs.rmSync(ctx.assetDir,{recursive:true,force:true});fs.rmSync(ctx.projectDir,{recursive:true,force:true});});assert.throws(()=>requireScriptApproval(ctx),/approval is required/);writeScriptReview(ctx);assert.throws(()=>requireScriptApproval(ctx),/approval is required/);approveScript(ctx);requireScriptApproval(ctx);
 const direction=JSON.parse(fs.readFileSync(path.join(ctx.projectDir,'direction.json')));direction.scenes[0].visual.background='paper';writeJson(path.join(ctx.projectDir,'direction.json'),direction);const visualCtx=loadProject(ctx.projectFile);assert.equal(scriptDigest(visualCtx.data),scriptDigest(ctx.data));requireScriptApproval(visualCtx);
 assert.throws(()=>approveMvp(visualCtx),/Render an MVP/);sampleManifest(visualCtx);approveMvp(visualCtx);requireMvpApproval(visualCtx);direction.scenes[0].visual.background='light';writeJson(path.join(visualCtx.projectDir,'direction.json'),direction);assert.throws(()=>requireMvpApproval(loadProject(visualCtx.projectFile)),/stale/);direction.scenes[0].visual.background='paper';writeJson(path.join(visualCtx.projectDir,'direction.json'),direction);
 direction.scenes[0].visual.background='paper';writeJson(path.join(visualCtx.projectDir,'direction.json'),direction);const content=JSON.parse(fs.readFileSync(path.join(visualCtx.projectDir,'content.json')));content.scenes[0].screen.headline='Changed';writeJson(path.join(visualCtx.projectDir,'content.json'),content);const changed=loadProject(visualCtx.projectFile);assert.notEqual(scriptDigest(changed.data),scriptDigest(visualCtx.data));assert.throws(()=>requireScriptApproval(changed),/changed after approval/);
});
test('newly approved narration cannot approve an old MVP',(t)=>{
 const ctx=makeProject();t.after(()=>{fs.rmSync(ctx.outputDir,{recursive:true,force:true});fs.rmSync(ctx.assetDir,{recursive:true,force:true});fs.rmSync(ctx.projectDir,{recursive:true,force:true});});
 writeScriptReview(ctx);approveScript(ctx);sampleManifest(ctx);approveMvp(ctx);
 const content=readJsonForTest(path.join(ctx.projectDir,'content.json'));content.scenes[0].narration='Changed narration';content.voices.n={prompt:'Changed voice',rate:1};writeJson(path.join(ctx.projectDir,'content.json'),content);
 const changed=loadProject(ctx.projectFile);writeScriptReview(changed);approveScript(changed);
 assert.throws(()=>approveMvp(changed),/stale/);assert.throws(()=>requireMvpApproval(changed),/stale/);
});
const readJsonForTest=file=>JSON.parse(fs.readFileSync(file,'utf8'));
test('same-path imported audio replacement invalidates the MVP',(t)=>{
 const ctx=makeProject();t.after(()=>{fs.rmSync(ctx.outputDir,{recursive:true,force:true});fs.rmSync(ctx.assetDir,{recursive:true,force:true});fs.rmSync(ctx.projectDir,{recursive:true,force:true});});
 const file=path.join(ctx.projectDir,'recording.wav');fs.writeFileSync(file,'version one');
 const content=readJsonForTest(path.join(ctx.projectDir,'content.json'));content.scenes[0].speechFile='recording.wav';content.scenes[0].speechTranscript=content.scenes[0].narration;writeJson(path.join(ctx.projectDir,'content.json'),content);
 const imported=loadProject(ctx.projectFile);writeScriptReview(imported);approveScript(imported);sampleManifest(imported);approveMvp(imported);
 fs.writeFileSync(file,'version two');assert.throws(()=>approveMvp(imported),/stale/);assert.throws(()=>requireMvpApproval(imported),/stale/);
});
test('editing the review document invalidates a recorded approval',(t)=>{
 const ctx=makeProject();t.after(()=>{fs.rmSync(ctx.outputDir,{recursive:true,force:true});fs.rmSync(ctx.projectDir,{recursive:true,force:true});});writeScriptReview(ctx);approveScript(ctx);fs.appendFileSync(path.join(ctx.outputDir,'script-review.md'),'\nchanged');assert.throws(()=>requireScriptApproval(ctx),/document changed/);
});
