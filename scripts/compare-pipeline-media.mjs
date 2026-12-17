// 解码比对入口：调用 Python 版 compare-pipeline-media.py，用项目自带 FFmpeg 把冒烟测试的
// full/scenes/beats 三段视频解码逐帧比对（PSNR/音频哈希/时间戳），验证增量渲染与整片一致。
// 需在 pipeline-smoke.mjs 之后运行。
import {ffmpeg,ffprobe,python,runAsync} from '../studio/core/runtime.mjs';

// The bundled FFmpeg supports image2/WAV, but does not include the rawvideo muxer.
await runAsync(python,['-X','utf8','scripts/compare-pipeline-media.py','--ffmpeg',ffmpeg,'--ffprobe',ffprobe],{progress:true});
