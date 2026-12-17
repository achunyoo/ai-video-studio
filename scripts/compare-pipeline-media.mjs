import {ffmpeg,ffprobe,python,runAsync} from '../studio/core/runtime.mjs';

// The bundled FFmpeg supports image2/WAV, but does not include the rawvideo muxer.
await runAsync(python,['-X','utf8','scripts/compare-pipeline-media.py','--ffmpeg',ffmpeg,'--ffprobe',ffprobe],{progress:true});
