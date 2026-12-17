// 时间线构建：用 TTS 实测音频时长（而非字数）排每场的起止帧，并生成句级字幕 cue。
// 每场 = 语音帧 + pauseAfterSeconds，边界按 BPM 栅格 quantizeFrame 对齐；字幕按标点分句、
// 按字数比例在语音区间内分配 startFrame/endFrame。字幕是估算分句，不是逐字对齐。
import {quantizeFrame} from './motion.mjs';
export function buildTimeline(project,speech){
 const {fps}=project.video;const bpm=project.music.bpm;const grid={fps,bpm,direction:'ceil'};
 let cursor=0;
 const scenes=project.scenes.map((scene,index)=>{
  const audio=speech.find(a=>a.id===scene.id);if(!audio||!Number.isFinite(audio.seconds)||audio.seconds<=0)throw new Error('Missing measured speech '+scene.id);
  const startFrame=cursor;
  const spoken=Math.ceil(audio.seconds*fps);
  cursor=quantizeFrame(startFrame+spoken+Math.ceil((scene.pauseAfterSeconds??.14)*fps),grid);
  const durationInFrames=cursor-startFrame;
 const phrases=(scene.subtitles??scene.narration.match(/[^，。！？；、：,.!?;:\n]+[，。！？；、：,.!?;:]*/gu)??[scene.narration]).map(s=>s.trim()).filter(Boolean);
 if(!phrases.length||spoken<phrases.length)throw new Error('Speech too short to allocate subtitle cues '+scene.id);
  const lengths=phrases.map(s=>Array.from(s).length),sum=lengths.reduce((a,b)=>a+b,0);
  let consumed=0,previous=startFrame;
  const remaining=spoken-phrases.length;
  const captions=phrases.map((text,i)=>{consumed+=lengths[i];const endFrame=startFrame+i+1+Math.floor(consumed/sum*remaining);const cue={text,startFrame:previous,endFrame};previous=endFrame;return cue;});
  return {...scene,index,startFrame,durationInFrames,speechSeconds:audio.seconds,speechFile:audio.assetFile,alignment:'estimated-phrases',captions};
 });
 const target=project.video.durationSeconds===undefined?cursor:Math.round(project.video.durationSeconds*fps);
 if(cursor>target)throw new Error(`Speech needs ${(cursor/fps).toFixed(2)}s but locked duration is ${(target/fps).toFixed(2)}s. Shorten narration or increase duration; audio was not cropped.`);
 if(cursor!==target)scenes[scenes.length-1].durationInFrames+=target-cursor;
 return {schemaVersion:1,fps,bpm,meter:project.music.meter,durationInFrames:target,totalSeconds:target/fps,scenes};
}
export function srt(timeline){
 const time=f=>{const n=Math.round(f*1000/timeline.fps);return [Math.floor(n/3600000),Math.floor(n/60000)%60,Math.floor(n/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')+','+String(n%1000).padStart(3,'0');};
 return timeline.scenes.flatMap(s=>s.captions).map((c,i)=>`${i+1}\n${time(c.startFrame)} --> ${time(c.endFrame)}\n${c.text}\n`).join('\n');
}
