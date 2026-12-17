// All approvals below belong exclusively to this generated fixture, never a real project.
import fs from 'node:fs';
import path from 'node:path';
import {root,writeJson,readJson,hash,recipeHash,fileHash} from '../studio/core/project.mjs';
import {renderEnvironment} from '../studio/core/settings.mjs';
import {runAsync} from '../studio/core/runtime.mjs';

const directory=path.join(root,'output/validation/pipeline-smoke'),project=path.join(directory,'project.json');
fs.mkdirSync(directory,{recursive:true});
const rate=24000,samples=Math.round(rate*1.05),audio=Buffer.alloc(44+samples*2);
audio.write('RIFF');audio.writeUInt32LE(audio.length-8,4);audio.write('WAVEfmt ',8);audio.writeUInt32LE(16,16);audio.writeUInt16LE(1,20);audio.writeUInt16LE(1,22);audio.writeUInt32LE(rate,24);audio.writeUInt32LE(rate*2,28);audio.writeUInt16LE(2,32);audio.writeUInt16LE(16,34);audio.write('data',36);audio.writeUInt32LE(samples*2,40);
for(let i=0;i<samples;i++)audio.writeInt16LE(Math.round(Math.sin(i*2*Math.PI*220/rate)*2800),44+i*2);
fs.writeFileSync(path.join(directory,'fixture.wav'),audio);
writeJson(project,{schemaVersion:1,id:'pipeline-smoke-fixture',title:'Isolated pipeline validation',video:{fps:30,width:360,height:640},mvp:{width:360,seconds:5},music:{preset:'piano-minimal',bpm:113,meter:4},voices:{n:{prompt:'清晰自然',rate:1}},scenes:[
 {id:'first',voice:'n',narration:'本地测试音频。',speechTranscript:'本地测试音频。',speechFile:'fixture.wav',screen:{headline:'Pipeline fixture',objects:[{id:'chart',type:'bars',values:[20,50,80],labels:['A','B','C']}]},visual:{background:'studio',template:'layers',layers:[{id:'chart',contentRef:'chart',x:.5,y:.58,width:.75,tracks:{scale:[{at:0,value:.85},{at:1,value:1}]}}]}},
 {id:'second',voice:'n',narration:'验证拼接与字幕。',speechTranscript:'验证拼接与字幕。',speechFile:'fixture.wav',screen:{headline:'30 fps',objects:[{id:'card',type:'card',text:'Incremental render',value:'Verified'}]},visual:{background:'paper',template:'layers',camera:{fromScale:1,toScale:1.03}}},
]});
const recoverOnly=process.argv.includes('--recover-only');
const observations=recoverOnly?readJson(path.join(directory,'result.json')).observations:[];
const cli=async(command,extra=[])=>{
 const start=Date.now(),result=await runAsync(process.execPath,['studio/cli.mjs',command,'--project',project,'--isolated','--concurrency','16',...extra]);
 fs.appendFileSync(path.join(directory,'smoke.log'),result.stdout+result.stderr,'utf8');
 console.log(command+' '+extra.join(' ')+' '+(Date.now()-start)+'ms');
 observations.push({command,extra,milliseconds:Date.now()-start,stdout:result.stdout});return result.stdout;
};
let full;
if(!recoverOnly){
for(const command of ['review-script','approve-script','mvp','approve-mvp','build'])await cli(command);
full=readJson(path.join(root,'output/studio/pipeline-smoke-fixture/render-manifest.json'));
fs.copyFileSync(full.file,path.join(directory,'full.mp4'));
await cli('build');
await cli('render-scene');await cli('assemble');
fs.copyFileSync(full.file,path.join(directory,'scenes.mp4'));
await cli('render-scene',['--granularity','beat']);await cli('assemble');
fs.copyFileSync(full.file,path.join(directory,'beats.mp4'));
}else full=readJson(path.join(directory,'result.json')).full;
const hot=await cli('render-scene',['--granularity','beat']);
if(hot.includes('renderer-open')||!hot.includes('"render":0'))throw new Error('Hot segment run unnecessarily initialized renderer');
const recipe=hash({visual:recipeHash(),environment:renderEnvironment()}),segments=path.join(root,'output/studio/pipeline-smoke-fixture/segments',recipe);
const records=readJson(path.join(segments,'manifest.json')).segments;
const preserved=Object.fromEntries(Object.entries(records).filter(([key])=>key!=='first:0').map(([key,record])=>[key,fileHash(path.join(segments,record.file))]));
fs.writeFileSync(path.join(segments,records['first:0'].file),'deliberately corrupted isolated fixture');
const recovered=await cli('render-scene',['--beats=0']);
if(!recovered.includes('"total":1,"cached":0,"render":1'))throw new Error('Corrupt segment was not detected');
for(const [key,digest]of Object.entries(preserved))if(fileHash(path.join(segments,records[key].file))!==digest)throw new Error('Unrelated segment changed during recovery: '+key);
await cli('assemble');
const final=readJson(path.join(root,'output/studio/pipeline-smoke-fixture/render-manifest.json'));
if(full.video.frames!==final.video.frames)throw new Error('Full/segmented frame count mismatch');
writeJson(path.join(directory,'result.json'),{schemaVersion:1,full,segmented:final,observations,fixtureHash:hash(audio)});
console.log('Validation result '+path.join(directory,'result.json'));
