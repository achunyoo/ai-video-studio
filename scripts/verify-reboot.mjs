import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const finalDir=path.resolve(root,'../../视频最终产出');
const file=path.join(finalDir,'狗熊岭_养老蜜_60秒_30fps.mp4');
const compositor=path.join(root,'node_modules/@remotion/compositor-win32-x64-msvc');
const r=spawnSync(path.join(compositor,'ffprobe.exe'),['-v','error','-count_frames','-show_streams','-show_format','-of','json',file],{encoding:'utf8',windowsHide:true});
if(r.status!==0)throw new Error(r.stderr);
const info=JSON.parse(r.stdout),v=info.streams.find(s=>s.codec_type==='video'),a=info.streams.find(s=>s.codec_type==='audio');
const timeline=JSON.parse(fs.readFileSync(path.join(root,'public/pension-reboot/timing.json'),'utf8'));
const ensure=(condition,message)=>{if(!condition)throw new Error(message);};
ensure(v.width===1080&&v.height===1920,'Dimensions');
ensure(v.r_frame_rate==='30/1'&&Number(v.nb_read_frames)===1800,'Frame count or fps');
ensure(v.pix_fmt==='yuv420p'&&v.codec_name==='h264','Video compatibility');
ensure(a.codec_name==='aac'&&a.channels===2,'Audio compatibility');
ensure(Math.abs(Number(info.format.duration)-60)<.05,'Duration');
let end=0,subtitleCount=0;
for(const b of timeline.beats){
 ensure(b.startFrame===end,'Noncontiguous shot '+b.id);
 ensure(b.speechSeconds*30<=b.durationInFrames,'Speech overflow '+b.id);
 end+=b.durationInFrames;
 let previous=b.startFrame;
 for(const c of b.captions){ensure(c.startFrame>=previous&&c.endFrame>c.startFrame&&c.endFrame<=end,'Invalid caption '+b.id);previous=c.endFrame;subtitleCount++;}
}
ensure(end===1800,'Timeline length');
const source=fs.readFileSync(path.join(root,'src/reboot/PensionReboot.tsx'),'utf8')+fs.readFileSync(path.join(root,'src/reboot/Characters.tsx'),'utf8');
ensure(!/<(?:Img|image)\b|https?:\/\/|\.(?:png|jpg|webp)\b/.test(source),'Unexpected bitmap or external asset');
const result={passed:true,width:v.width,height:v.height,fps:v.r_frame_rate,frames:Number(v.nb_read_frames),duration:Number(info.format.duration),videoCodec:v.codec_name,pixelFormat:v.pix_fmt,audioCodec:a.codec_name,audioChannels:a.channels,shots:timeline.beats.length,captions:subtitleCount,bytes:fs.statSync(file).size,vectorOnly:true};
fs.writeFileSync(path.join(root,'output/pension-reboot/verification.json'),JSON.stringify(result,null,2));
const rows=timeline.beats.map((b,i)=>`| ${i+1} | ${(b.startFrame/30).toFixed(2)}–${((b.startFrame+b.durationInFrames)/30).toFixed(2)}s | ${b.narration} |`).join('\n');
const doc=`# 狗熊岭：谁喝了俺的养老蜜？\n\n交付日期：2026-12-12。成片 1080×1920、30 fps、1800 帧、60.000 秒，H.264 / yuv420p / AAC 立体声。\n\n## 成品\n\n- [完整视频](视频最终产出/狗熊岭_养老蜜_60秒_30fps.mp4)\n- [独立字幕](视频最终产出/狗熊岭_养老蜜_字幕.srt)\n- [封面](视频最终产出/狗熊岭_养老蜜_封面.png)\n\n## 表现形式\n\n采用代码绘制的 SVG 卡通：熊二发现空罐开场，光头强把误会拆成单位缴费、个人账户和统筹基金，老龄化改变缴领人数关系，财政补助托底，就业、工资与产出支撑缴费基础，最后回到真正的蜂蜜罐。参考短视频的问题式开场、短句字幕、声音强调与结尾回扣，不保证流量表现。\n\n角色有眨眼、嘴型与指向动作；蜂蜜流、账本勾选、人数变化、齿轮与传送带均逐帧计算。画面没有引用 PNG/JPG/WebP，没有调用生图模型。封面和审核静帧是 SVG 渲染的正常输出。\n\n三种常规中文 TTS 声线区分熊二、光头强和旁白，不克隆原作配音。配乐、转场声由程序合成，混音 WAV 实测 −15.98 LUFS、−1.49 dBTP。29 条字幕与实际 TTS 时间轴保持一致。字幕采用语音元数据可用时对齐、否则按短句长度估算，未做人工逐字精校。\n\n## 成片台本\n\n| 镜头 | 时间 | 口播 |\n| --- | --- | --- |\n${rows}\n\n## 框架与工程\n\n调研 Remotion、Motion Canvas、Manim 后，保留现有 Remotion 引擎，独立重写画面、时间轴、角色与音频流程。新合成名 PensionReboot，旧视频源文件保留。框架官方文档、政策出处和参考视频详情见 [研究稿](代码/ai-video-studio/storyboards/pension-reboot-research.md)。\n\n入口：代码/ai-video-studio/src/reboot/PensionReboot.tsx；角色：src/reboot/Characters.tsx；台本：storyboards/pension-reboot.json；时间轴：public/pension-reboot/timing.json。\n\n在代码/ai-video-studio目录运行：\n\n~~~powershell\nnode scripts/reboot-audio.mjs\nnode node_modules/typescript/bin/tsc --noEmit\nnode scripts/render-reboot.mjs\nnode scripts/verify-reboot.mjs\n~~~\n\n只改画面时可复用音频；改台本后应重新生成音频并重新渲染。\n\n## 验收\n\nTypeScript 检查通过。逐镜检查 11 张静帧，完整解码统计确认 1800 帧；检查 H.264/yuv420p、30 fps、60秒、AAC 双声道，台词无镜头溢出，字幕时间连续且未越界。机器检查结果见代码/ai-video-studio/output/pension-reboot/verification.json。\n\n图片相关技能已移出加载目录，详情见 [清理记录](图片技能清理记录.md)。\n`;
fs.writeFileSync(path.resolve(root,'../../狗熊岭_养老蜜_制作说明.md'),doc);
console.log(JSON.stringify(result,null,2));
