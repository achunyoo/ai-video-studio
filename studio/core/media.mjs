// 媒体验收：用 ffprobe 解码核对成片的编码(H.264/yuv420p)、尺寸、帧率、帧数、时长与音轨布局。
// 在容差范围内比对实际值与期望值，不一致即抛错——渲染与 assemble 的「出片校验」都调用它。
import {run,ffprobe} from './runtime.mjs';

export function verifyMedia(file,{width,height,fps,frames,audio=false,seconds=frames/fps}) {
  const info=JSON.parse(run(ffprobe,['-v','error','-count_frames','-show_streams','-show_format','-of','json',file]).stdout);
  const video=info.streams.find(s=>s.codec_type==='video'),sound=info.streams.find(s=>s.codec_type==='audio');
  const rate=video?.r_frame_rate?.split('/').map(Number),actualFps=rate?.[0]/rate?.[1];
  const tolerance=Math.max(1/fps,2048/48000)+.002;
  if(!video||video.codec_name!=='h264'||video.width!==width||video.height!==height||video.pix_fmt!=='yuv420p'||!Number.isFinite(actualFps)||Math.abs(actualFps-fps)>.00001||Number(video.nb_read_frames)!==frames||!Number.isFinite(Number(info.format.duration))||Math.abs(Number(info.format.duration)-seconds)>tolerance||(audio&&!sound))throw new Error('Media verification failed: '+JSON.stringify({file,expected:{width,height,fps,frames,audio,seconds},video,sound,duration:info.format.duration}));
  if(audio&&(!Number(sound.sample_rate)||![1,2].includes(sound.channels)))throw new Error('Invalid audio layout: '+file);
  return {video:{width:video.width,height:video.height,fps:video.r_frame_rate,frames:Number(video.nb_read_frames),pixelFormat:video.pix_fmt,codec:video.codec_name,timeBase:video.time_base},audio:sound?{codec:sound.codec_name,sampleRate:Number(sound.sample_rate),channels:sound.channels}:null,seconds:Number(info.format.duration)};
}
