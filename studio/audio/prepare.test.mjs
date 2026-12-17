import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {root,loadProject,writeJson,fileHash,hash} from '../core/project.mjs';
import {cacheName,ttsCacheConfig} from './tts.mjs';
import {prepare,stageContext,assertPrepared} from './prepare.mjs';

test('prepare reuses verified TTS without credentials/network, reuses mix after visual edits, and isolates MVP/final',async t=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-offline-')),cfg=ttsCacheConfig(),id='offline-'+randomUUID(),text='离线缓存测试'+id;
 const data={schemaVersion:1,id,title:'Offline fixture',video:{fps:30,width:360,height:640},mvp:{width:360,seconds:4},music:{preset:'piano-minimal',bpm:113,meter:4},voices:{n:{prompt:'自然清晰',rate:1}},scenes:[{id:'one',voice:'n',narration:text,screen:{objects:[]},visual:{background:'studio'}}]};
 const file=path.join(temp,'project.json');writeJson(file,data);const ctx=loadProject(file),cache=path.join(root,'output/cache/tts',cacheName(text,data.voices.n));
 const samples=cfg.sampleRate,align=cfg.channels*2,wav=Buffer.alloc(44+samples*align);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(cfg.channels,22);wav.writeUInt32LE(cfg.sampleRate,24);wav.writeUInt32LE(cfg.sampleRate*align,28);wav.writeUInt16LE(align,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples*align,40);
 for(let i=0;i<samples;i++)for(let c=0;c<cfg.channels;c++)wav.writeInt16LE(Math.round(Math.sin(i*2*Math.PI*261/cfg.sampleRate)*3000),44+i*align+c*2);
 // This fixture uses WAV; MP3 environments are covered by config validation, not paid synthesis.
 if(cfg.format!=='wav'){t.skip('Fixture requires QWEN_TTS_FORMAT=wav');fs.rmSync(temp,{recursive:true,force:true});return;}
 fs.mkdirSync(path.dirname(cache),{recursive:true});fs.writeFileSync(cache,wav);
 const previousFetch=globalThis.fetch,key=process.env.DASHSCOPE_API_KEY,workspace=process.env.QWEN_TTS_WORKSPACE_ID;
 process.env.DASHSCOPE_API_KEY='';process.env.QWEN_TTS_WORKSPACE_ID='';let requests=0;
 globalThis.fetch=async()=>{requests++;throw new Error('Network is forbidden for offline fixture');};
 t.after(()=>{globalThis.fetch=previousFetch;if(key===undefined)delete process.env.DASHSCOPE_API_KEY;else process.env.DASHSCOPE_API_KEY=key;if(workspace===undefined)delete process.env.QWEN_TTS_WORKSPACE_ID;else process.env.QWEN_TTS_WORKSPACE_ID=workspace;fs.rmSync(cache,{force:true});fs.rmSync(temp,{recursive:true,force:true});fs.rmSync(ctx.outputDir,{recursive:true,force:true});fs.rmSync(ctx.assetDir,{recursive:true,force:true});});
 await prepare(ctx,{mvp:true});const dir=stageContext(ctx,'mvp').assetDir,mix=path.join(dir,'mix.wav'),before=fs.statSync(mix).mtimeMs,digest=fileHash(mix);
 data.scenes[0].visual.background='paper';writeJson(file,data);const changed=loadProject(file);await prepare(changed,{mvp:true});
 assert.equal(requests,0);assert.equal(fs.statSync(mix).mtimeMs,before);assert.equal(fileHash(mix),digest);assert.equal(assertPrepared(changed,{stage:'mvp'}).scenes[0].visual.background,'paper');
 assert.ok(!fs.existsSync(path.join(ctx.assetDir,'final','prepared.json')));
 assert.equal(hash(JSON.parse(fs.readFileSync(path.join(dir,'prepared.json'),'utf8')).assets['mix.wav']),hash(digest));
});
