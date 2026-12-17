import fs from 'node:fs';
import path from 'node:path';
import {hash,writeJson,readJson,root} from '../core/project.mjs';
import {run,seconds,ffmpeg,audioTool,python} from '../core/runtime.mjs';
import {buildTimeline,srt} from '../core/timeline.mjs';
import {synthesize,cacheName} from './tts.mjs';
export async function prepare(ctx,{mvp=false}={}){
 const {data:p,assetDir,outputDir,projectDir,projectHash}=ctx;fs.mkdirSync(assetDir,{recursive:true});fs.mkdirSync(outputDir,{recursive:true});const cache=path.join(root,'output/cache/tts');fs.mkdirSync(cache,{recursive:true});const speech=[];
 const selected=[];let timeline;
 for(const scene of p.scenes){const voice=p.voices[scene.voice];let file;if(scene.speechFile){file=path.resolve(projectDir,scene.speechFile);}else{file=path.join(cache,cacheName(scene.narration,voice));if(!fs.existsSync(file))await synthesize(scene.narration,voice,file);}
 const measured={id:scene.id,seconds:seconds(file),assetFile:'studio/'+p.id+'/'+scene.id+path.extname(file)};
 const candidate=buildTimeline({...p,video:{...p.video,durationSeconds:mvp?undefined:p.video.durationSeconds},scenes:[...selected,scene]},[...speech,measured]);
 if(mvp&&candidate.totalSeconds>p.mvp.seconds){if(!selected.length)throw new Error('First scene exceeds MVP budget; shorten its narration or increase mvp.seconds. Speech was not cropped.');break;}
 const dest=path.join(root,'public',measured.assetFile);fs.copyFileSync(file,dest);speech.push(measured);selected.push(scene);timeline=candidate;console.log('Speech '+scene.id+' '+measured.seconds+'s');
 if(mvp&&timeline.totalSeconds>=p.mvp.seconds)break;
 }
 writeJson(path.join(assetDir,'timing.json'),timeline);fs.writeFileSync(path.join(assetDir,'subtitles.srt'),srt(timeline),'utf8');
 if(!mvp||p.mvp.music===true){const musicPlan={...p.music};if(Array.isArray(musicPlan.sections)){const beatLimit=timeline.totalSeconds*musicPlan.bpm/60;musicPlan.sections=musicPlan.sections.filter(s=>s.fromBeat<beatLimit).map(s=>({...s,toBeat:Math.min(s.toBeat,beatLimit)}));}writeJson(path.join(outputDir,'music-plan.json'),musicPlan);run(python,['-X','utf8','studio/audio/music/engine.py','--plan',path.join(outputDir,'music-plan.json'),'--duration',String(timeline.totalSeconds),'--output',assetDir]);}
 const args=['-hide_banner','-loglevel','error','-y'];const filters=[];for(const [i,s] of timeline.scenes.entries()){args.push('-i',path.join(root,'public',s.speechFile));filters.push('['+i+':a]aformat=sample_rates=48000:channel_layouts=stereo,adelay='+Math.round(s.startFrame*48000/timeline.fps)+'S:all=1[v'+i+']');}
 filters.push(timeline.scenes.map((_,i)=>'[v'+i+']').join('')+'amix=inputs='+timeline.scenes.length+':normalize=0,apad,atrim=duration='+timeline.totalSeconds+'[voice]');run(ffmpeg,[...args,'-filter_complex',filters.join(';'),'-map','[voice]','-c:a','pcm_s16le',path.join(assetDir,'voice.wav')]);
 const voice=path.join(assetDir,'voice.wav'),score=path.join(assetDir,'score.wav'),mix=path.join(assetDir,'mix.wav');let loudness={};
 if(!mvp||p.mvp.music===true){const af=audioTool(),mixFilter=af===ffmpeg?'[1:a]volume=0.16[bed];[0:a]volume=1.15[voice];[voice][bed]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=10,aresample=48000[a]':'[0:a]asplit=outputs=2[v][side];[1:a]volume=0.24[bed];[bed][side]sidechaincompress=threshold=0.025:ratio=4:attack=15:release=260[duck];[v][duck]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=10,aresample=48000[a]';run(af,['-hide_banner','-loglevel','error','-y','-i',voice,'-i',score,'-filter_complex',mixFilter,'-map','[a]','-t',String(timeline.totalSeconds),'-c:a','pcm_s16le',mix]);const result=run(ffmpeg,['-hide_banner','-i',mix,'-af','loudnorm=I=-16:TP=-1.5:LRA=10:print_format=json','-f','null','NUL']);loudness=JSON.parse(result.stderr.match(/\{[^{}]+\}/)?.[0]||'{}');if(!Number.isFinite(Number(loudness.input_i))||Number(loudness.input_tp)>-1)throw new Error('Mix peak/loudness verification failed');}else fs.copyFileSync(voice,mix);
 writeJson(path.join(assetDir,'prepared.json'),{schemaVersion:1,stage:mvp?'mvp':'final',projectHash,timelineHash:hash(timeline),assets:Object.fromEntries([...speech.map(s=>path.basename(s.assetFile)),...(mvp?[]:['score.wav']),'voice.wav','mix.wav'].map(n=>[n,hash(fs.readFileSync(path.join(assetDir,n)))])),loudness,subtitleAlignment:'estimated-phrases',totalSeconds:timeline.totalSeconds});return timeline;
}
export function assertPrepared(ctx,{stage}={}){const meta=readJson(path.join(ctx.assetDir,'prepared.json'));if(stage&&meta.stage!==stage)throw new Error('Prepared stage mismatch: expected '+stage);if(meta.projectHash!==ctx.projectHash)throw new Error('Project changed: run prepare again');const t=readJson(path.join(ctx.assetDir,'timing.json'));if(hash(t)!==meta.timelineHash)throw new Error('Timeline changed: run prepare again');for(const [n,h]of Object.entries(meta.assets))if(hash(fs.readFileSync(path.join(ctx.assetDir,n)))!==h)throw new Error('Prepared asset changed: '+n);return t;}
