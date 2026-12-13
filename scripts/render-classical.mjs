import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderStill,renderMedia} from '@remotion/renderer';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'output/pension-classical');
const deliver=path.resolve(root,'../../视频最终产出');
const media=path.join(root,'public/pension-classical');
const bin=path.join(root,'node_modules/@remotion/compositor-win32-x64-msvc');
const browserExecutable=process.env.REMOTION_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';
for(const p of [browserExecutable,path.join(bin,'ffmpeg.exe'),path.join(bin,'ffprobe.exe')])if(!fs.existsSync(p))throw new Error('Missing dependency: '+p);
fs.mkdirSync(out,{recursive:true});fs.mkdirSync(deliver,{recursive:true});
const logFile=path.join(root,'output/classical-render.log');fs.writeFileSync(logFile,'');
const log=s=>{console.log(s);fs.appendFileSync(logFile,s+'\n');};
const run=(name,args)=>{const r=spawnSync(path.join(bin,name+'.exe'),args,{encoding:'utf8',windowsHide:true});if(r.status!==0)throw new Error(r.stderr||String(r.error));return r.stdout;};
const timeline=JSON.parse(fs.readFileSync(path.join(media,'timing.json'),'utf8'));
const serveUrl=await bundle({entryPoint:path.join(root,'src/index.ts'),enableCaching:true,logLevel:'error'});
const composition=await selectComposition({serveUrl,id:'PensionClassical',browserExecutable,logLevel:'error'});
log('PensionClassical: 120 BPM, 30 fps, '+composition.durationInFrames+' frames');
if(!process.argv.includes('--video-only')){
 for(const b of timeline.beats){
  const frame=b.startFrame+Math.min(60,Math.floor(b.durationInFrames*.55));
  await renderStill({serveUrl,composition,output:path.join(out,b.id+'.png'),frame,imageFormat:'png',browserExecutable,logLevel:'error'});log('Still '+b.id+' @ '+frame);
 }
 for(const frame of [15,19,23,27])await renderStill({serveUrl,composition,output:path.join(out,'motion-'+frame+'.png'),frame,imageFormat:'png',browserExecutable,logLevel:'error'});
}
if(process.argv.includes('--stills-only'))process.exit(0);
let last=-1;
const silent=path.join(out,'silent.mp4');
await renderMedia({serveUrl,composition,codec:'h264',pixelFormat:'yuv420p',colorSpace:'bt709',crf:17,imageFormat:'jpeg',jpegQuality:92,outputLocation:silent,browserExecutable,concurrency:8,muted:true,overwrite:true,logLevel:'error',chromiumOptions:{gl:'angle'},onProgress:p=>{const percent=Math.floor(p.progress*10)*10;if(percent>last){last=percent;log('Render '+percent+'%');}}});
const meta=JSON.parse(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=pix_fmt','-of','json',silent]));
const final=path.join(deliver,'狗熊岭_养老蜜_古典卡点版_60秒_30fps.mp4');
const args=['-hide_banner','-loglevel','error','-y','-i',silent,'-i',path.join(media,'mix.wav'),'-map','0:v:0','-map','1:a:0'];
if(meta.streams[0].pix_fmt==='yuv420p')args.push('-c:v','copy');
else args.push('-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','fast','-crf','17','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709');
args.push('-c:a','aac','-b:a','192k','-movflags','+faststart','-t','60',final);run('ffmpeg',args);
fs.copyFileSync(path.join(media,'subtitles.srt'),path.join(deliver,'狗熊岭_养老蜜_古典卡点版_字幕.srt'));
if(fs.existsSync(path.join(out,'hook.png')))fs.copyFileSync(path.join(out,'hook.png'),path.join(deliver,'狗熊岭_养老蜜_古典卡点版_封面.png'));
fs.copyFileSync(path.join(media,'music-preview.mp3'),path.join(deliver,'狗熊岭_古典配乐_120BPM.mp3'));
fs.writeFileSync(path.join(out,'ffprobe.json'),run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',final]));
log('Done '+final);
