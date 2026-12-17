import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ensureStage,mapLimit} from './cache.mjs';
import {withLock,atomicWrite} from './io.mjs';
import {concurrency,browser} from './settings.mjs';
import {segmentPlan,assertCoverage} from './segments.mjs';

test('stage cache verifies outputs and preserves committed result on failure',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-cache-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let count=0;
 const settings={directory:dir,stateDir:path.join(dir,'state'),name:'sample',input:{version:1},files:['result.txt'],produce:async temp=>{count++;atomicWrite(path.join(temp,'result.txt'),'ok');}};
 await ensureStage(settings);await ensureStage(settings);assert.equal(count,1);
 fs.writeFileSync(path.join(dir,'result.txt'),'corrupt');await ensureStage(settings);assert.equal(count,2);
 await assert.rejects(ensureStage({...settings,input:{version:2},produce:async()=>{throw new Error('interrupted');}}),/interrupted/);
 assert.equal(fs.readFileSync(path.join(dir,'result.txt'),'utf8'),'ok');
 await ensureStage(settings);assert.equal(count,2);
});
test('exclusive lock rejects another writer and releases after exceptions',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-lock-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const file=path.join(dir,'lock');
 await withLock(file,async()=>assert.rejects(withLock(file,async()=>{}),/locked/));
 await assert.rejects(withLock(file,async()=>{throw new Error('fail');}),/fail/);assert.ok(!fs.existsSync(file));
});
test('configuration validates concurrency and an invalid explicit browser',()=>{
 assert.equal(concurrency('16',{}),16);assert.throws(()=>concurrency('NaN',{}));assert.throws(()=>concurrency('0',{}));assert.throws(()=>browser({REMOTION_CHROME:'missing-browser'}));
});
test('bounded task pool keeps order and waits for started tasks on failure',async()=>{
 let active=0,max=0;const result=await mapLimit([1,2,3,4],2,async n=>{active++;max=Math.max(active,max);await new Promise(r=>setTimeout(r,5));active--;return n*2;});
 assert.deepEqual(result,[2,4,6,8]);assert.equal(max,2);
 await assert.rejects(mapLimit([1,2,3],2,async n=>{if(n===1)throw new Error('failure');await new Promise(r=>setTimeout(r,5));}),/failure/);
});
test('beat plans cover rounded boundaries and include crossing subtitles',()=>{
 const p={video:{fps:30,width:360,height:640},music:{bpm:113,meter:4}},scene={id:'one',startFrame:0,durationInFrames:97,screen:{objects:[]},visual:{layers:[{id:'a',contentRef:'object',unit:'seconds',tracks:{x:[{at:0,value:0},{at:1,value:1},{at:2,value:0},{at:3,value:1}]}}]},captions:[{text:'crossing',startFrame:5,endFrame:50}]},timeline={scenes:[scene]};
 const plan=segmentPlan(p,timeline,{granularity:'beat',recipe:'r'});assertCoverage(plan,97);
 const changed=structuredClone(timeline);changed.scenes[0].captions[0].text='changed';const next=segmentPlan(p,changed,{granularity:'beat',recipe:'r'});
 assert.notEqual(plan[1].hash,next[1].hash);assert.equal(plan.at(-1).hash,next.at(-1).hash);
 const local=structuredClone(timeline);local.scenes[0].visual.layers[0].tracks.x.at(-1).value=5;
 const after=segmentPlan(p,local,{granularity:'beat',recipe:'r'});assert.equal(plan[0].hash,after[0].hash);assert.notEqual(plan.at(-1).hash,after.at(-1).hash);
 assert.throws(()=>assertCoverage(plan.slice(1),97),/gap/);assert.throws(()=>segmentPlan(p,timeline,{beats:[99],recipe:'r'}),/does not intersect/);
});
