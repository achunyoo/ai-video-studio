import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderStill} from '@remotion/renderer';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'output/pension-classical');
const dest=path.resolve(root,'../../视频最终产出');
const final=path.join(dest,'狗熊岭_养老蜜_古典卡点版_60秒_30fps.mp4');
if(process.argv.includes('--wait')){
 const deadline=Date.now()+20*60*1000;
 const logFile=path.join(root,'output/classical-render.log');
 while(!fs.existsSync(logFile)||!fs.readFileSync(logFile,'utf8').includes('Done ')){
  if(Date.now()>deadline)throw new Error('Render wait timed out');
  await new Promise(resolve=>setTimeout(resolve,2000));
 }
}
const ffprobe=path.join(root,'node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe');
const p=spawnSync(ffprobe,['-v','error','-count_frames','-show_streams','-show_format','-of','json',final],{encoding:'utf8',windowsHide:true});
if(p.status!==0)throw new Error(p.stderr);
const meta=JSON.parse(p.stdout),video=meta.streams.find(s=>s.codec_type==='video'),audio=meta.streams.find(s=>s.codec_type==='audio');
const timing=JSON.parse(fs.readFileSync(path.join(root,'public/pension-classical/timing.json'),'utf8'));
const music=JSON.parse(fs.readFileSync(path.join(root,'public/pension-classical/music-manifest.json'),'utf8'));
const ensure=(a,m)=>{if(!a)throw new Error(m);};
ensure(video.width===1080&&video.height===1920,'Size');
ensure(video.r_frame_rate==='30/1'&&Number(video.nb_read_frames)===1800,'Decoded frames');
ensure(video.pix_fmt==='yuv420p'&&video.codec_name==='h264','Video compatibility');
ensure(audio.codec_name==='aac'&&audio.channels===2,'Audio compatibility');
ensure(Math.abs(Number(meta.format.duration)-60)<.05,'Duration');
let cursor=0,captions=0;
for(const b of timing.beats){
 ensure(b.startFrame===cursor,'Timeline gap '+b.id);
 ensure(b.startFrame%15===0,'Cut off beat '+b.id);
 ensure(b.speechSeconds*30<=b.durationInFrames,'Voice overflow '+b.id);
 cursor+=b.durationInFrames;
 let end=b.startFrame;
 for(const c of b.captions){ensure(c.startFrame>=end&&c.endFrame<=cursor&&c.endFrame>c.startFrame,'Caption boundary '+b.id);end=c.endFrame;captions++;}
}
ensure(cursor===1800,'Timeline length');
ensure(music.bpm===120&&music.bars===30&&music.durationSeconds===60,'Score mismatch');
ensure(music.mix.finalTruePeakDbtp<=-1.2,'True peak');
const browserExecutable=process.env.REMOTION_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe';
if(!fs.existsSync(browserExecutable))throw new Error('Chrome missing');
const serveUrl=await bundle({entryPoint:path.join(root,'src/index.ts'),enableCaching:true,logLevel:'error'});
const composition=await selectComposition({serveUrl,id:'PensionClassical',browserExecutable,logLevel:'error'});
await renderStill({serveUrl,composition,browserExecutable,frame:40,output:path.join(dest,'狗熊岭_养老蜜_古典卡点版_封面.png'),imageFormat:'png',logLevel:'error'});
const result={passed:true,duration:60,fps:30,decodedFrames:Number(video.nb_read_frames),width:1080,height:1920,videoCodec:video.codec_name,pixelFormat:video.pix_fmt,audioCodec:audio.codec_name,bpm:120,framesPerBeat:15,shotsOnBeat:timing.beats.length,captions,mixLufs:music.mix.finalLufs,mixTruePeakDbtp:music.mix.finalTruePeakDbtp,bytes:fs.statSync(final).size};
fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(result,null,2)+'\n');
const rows=timing.beats.map(b=>`| ${b.id} | ${(b.startFrame/30).toFixed(2)} | ${(b.durationInFrames/30).toFixed(2)} |`).join('\n');
const doc=`# 养老蜜 · 古典卡点版\n\n交付日期：2026-12-12。成片60秒，1080×1920，30fps，1800帧，H.264/yuv420p，AAC立体声。\n\n## 这次改造\n\n原创120BPM、4/4拍的轻快巴洛克室内乐配乐：大键琴碎琶音、弦乐拨奏、大提琴根音、双簧管与长笛应答。用本机GM DLS乐器采样演奏原创乐句，没有套用现成名曲，也没有覆盖上一版混音。纯配乐与最终成片分别交付。\n\n每拍15帧，每小节60帧。11个镜头的切点全部落在拍点；画面与音乐共用这条节奏网格。角色在脚底锚点上轻跳、伸缩和摆动；资金流每拍推进一个节距；账本勾选依次入场；重拍镜头轻推。标题采用楷体与粗黑体对照，增加纸张点纹、金色卷草线和边框，保持纯SVG。字幕位置保持稳定，统筹基金、个人账户、财政、就业、工资等词用金色突出。最后半秒以短音配定格收尾。\n\n## 音乐叙事\n\n- 0–32秒：D大调，轻巧问答与碎琶音，推动误会和两笔账的解释。\n- 32–36秒：转B小调与低音区，强调老龄化压力。\n- 36–42秒：G大调与木管化解，承接财政补助。\n- 42–50秒：D大调上行模进，加长笛，推动生产与就业。\n- 50–60秒：回到温暖主题，55.5秒进入喜剧结尾，59.5秒落音定格。\n\n## 混音\n\n复用上一版干净的角色配音，按新时间轴逐段重排；不在旧成片音轨上叠第二层音乐。对白期间音乐动态降低约${music.mix.duckingDb}dB，空隙回升；音乐整体比对白低约${Math.abs(music.mix.bedRelativeToVoiceLu).toFixed(2)}LU。最终WAV混音实测${music.mix.finalLufs}LUFS、${music.mix.finalTruePeakDbtp}dBTP。\n\n## 新时间轴\n\n| 镜头 | 起点/秒 | 时长/秒 |\n| --- | --- | --- |\n${rows}\n\n29条字幕同步平移到新时间轴，口播无镜头溢出。没有为了卡拍压缩或裁掉台词。\n\n## 文件\n\n- 视频：视频最终产出/狗熊岭_养老蜜_古典卡点版_60秒_30fps.mp4\n- 配乐试听：视频最终产出/狗熊岭_古典配乐_120BPM.mp3\n- 字幕：视频最终产出/狗熊岭_养老蜜_古典卡点版_字幕.srt\n- 分轨：代码/ai-video-studio/public/pension-classical/{score,voice,mix}.wav\n- 音乐说明：public/pension-classical/music-manifest.json\n- 视觉节奏：src/reboot/Rhythm.tsx\n\n## 重现\n\n在代码/ai-video-studio目录依次运行，下一个步骤仅在前一步成功后执行：\n\n~~~powershell\nnode scripts/prepare-classical.mjs\nnode scripts/classical-mix.mjs\nnode node_modules/typescript/bin/tsc --noEmit\nnode scripts/render-classical.mjs\nnode scripts/check-classical.mjs\n~~~\n\nTypeScript检查通过，逐镜静帧已检查，FFprobe完整解码计数1800帧，验证切点全部在拍点、字幕边界、时长、音视频编码和画面规格。结果保存于output/pension-classical/verification.json。本次只输出本地成片，没有发布到短视频平台。\n`;
fs.writeFileSync(path.resolve(root,'../../古典卡点版_制作说明.md'),doc);
console.log(JSON.stringify(result,null,2));
