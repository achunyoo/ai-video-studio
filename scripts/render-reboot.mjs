import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderStill,renderMedia} from '@remotion/renderer';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=path.join(root,'output/pension-reboot');
const finalDir=path.resolve(root,'../../视频最终产出');
fs.mkdirSync(output,{recursive:true});
fs.mkdirSync(finalDir,{recursive:true});
const logPath=path.join(root,'output/reboot-render.log');
fs.writeFileSync(logPath,'');
const log=s=>{fs.appendFileSync(logPath,s+'\n');console.log(s);};
const run=(args)=>{
 const r=spawnSync(path.join(root,'node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'),args,{encoding:'utf8',windowsHide:true});
 if(r.status!==0)throw new Error(r.stderr||String(r.error));return r.stderr;
};
const timing=JSON.parse(fs.readFileSync(path.join(root,'public/pension-reboot/timing.json'),'utf8'));
const browserExecutable='C:/Program Files/Google/Chrome/Application/chrome.exe';
const serveUrl=await bundle({entryPoint:path.join(root,'src/index.ts'),enableCaching:true,logLevel:'error'});
const composition=await selectComposition({serveUrl,id:'PensionReboot',browserExecutable,logLevel:'error'});
log('Bundled '+composition.durationInFrames+' frames / '+composition.fps+' fps');
if(!process.argv.includes('--video-only')){
 for(const b of timing.beats){
  const frame=b.startFrame+Math.min(Math.floor(b.durationInFrames*.55),60);
  await renderStill({serveUrl,composition,output:path.join(output,b.id+'.png'),frame,imageFormat:'png',browserExecutable,logLevel:'error'});
  log('Still '+b.id+' frame '+frame);
 }
}
if(process.argv.includes('--stills-only'))process.exit(0);
const silent=path.join(output,'silent.mp4');
let last=-1;
await renderMedia({serveUrl,composition,codec:'h264',pixelFormat:'yuv420p',colorSpace:'bt709',crf:17,imageFormat:'jpeg',jpegQuality:92,outputLocation:silent,browserExecutable,concurrency:8,muted:true,overwrite:true,logLevel:'error',chromiumOptions:{gl:'angle'},onProgress:p=>{const pc=Math.floor(p.progress*100/10)*10;if(pc>last){last=pc;log('Render '+pc+'%');}}});
const final=path.join(finalDir,'狗熊岭_养老蜜_60秒_30fps.mp4');
run(['-y','-i',silent,'-i',path.join(root,'public/pension-reboot/mix.wav'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart','-t','60',final]);
fs.copyFileSync(path.join(root,'public/pension-reboot/subtitles.srt'),path.join(finalDir,'狗熊岭_养老蜜_字幕.srt'));
if(fs.existsSync(path.join(output,'hook.png')))fs.copyFileSync(path.join(output,'hook.png'),path.join(finalDir,'狗熊岭_养老蜜_封面.png'));
const probe=spawnSync(path.join(root,'node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe'),['-v','error','-show_streams','-show_format','-of','json',final],{encoding:'utf8',windowsHide:true});
fs.writeFileSync(path.join(output,'ffprobe.json'),probe.stdout);
log('Done: '+final);
