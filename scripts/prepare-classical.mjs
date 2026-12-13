import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const source=JSON.parse(fs.readFileSync(path.join(root,'public/pension-reboot/timing.json'),'utf8'));
const dir=path.join(root,'public/pension-classical');fs.mkdirSync(dir,{recursive:true});
let previous;
const beats=source.beats.map((b,i)=>{
 let start=i===0?0:Math.round(b.startFrame/15)*15;
 if(previous){const minimum=previous.startFrame+Math.ceil(previous.speechSeconds*30)+5;start=Math.max(start,Math.ceil(minimum/15)*15);}
 const shift=start-b.startFrame;
 const next={...b,startFrame:start,captions:b.captions.map(c=>({...c,startFrame:c.startFrame+shift,endFrame:c.endFrame+shift}))};
 previous=next;return next;
});
beats.forEach((b,i)=>{b.durationInFrames=(beats[i+1]?.startFrame??1800)-b.startFrame;if(b.durationInFrames<Math.ceil(b.speechSeconds*30))throw new Error('Speech overflow: '+b.id);});
const data={...source,bpm:120,beatsPerBar:4,framesPerBeat:15,beats};
fs.writeFileSync(path.join(dir,'timing.json'),JSON.stringify(data,null,2)+'\n');
const time=f=>{const m=Math.round(f*1000/30);return [Math.floor(m/3600000),Math.floor(m/60000)%60,Math.floor(m/1000)%60].map(v=>String(v).padStart(2,'0')).join(':')+','+String(m%1000).padStart(3,'0');};
fs.writeFileSync(path.join(dir,'subtitles.srt'),beats.flatMap(b=>b.captions).map((c,i)=>`${i+1}\n${time(c.startFrame)} --> ${time(c.endFrame)}\n${c.text}\n`).join('\n'));
console.log(beats.map(b=>`${b.id} ${b.startFrame}–${b.startFrame+b.durationInFrames}`).join('\n'));
