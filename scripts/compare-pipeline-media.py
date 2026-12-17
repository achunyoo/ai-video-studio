"""Decode the isolated smoke outputs with the project's bundled FFmpeg."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import shutil
import subprocess
import tempfile
import numpy as np
from PIL import Image
from scipy.io import wavfile

parser=argparse.ArgumentParser()
parser.add_argument('--ffmpeg',required=True)
parser.add_argument('--ffprobe',required=True)
args=parser.parse_args()
directory=Path(__file__).resolve().parents[1]/'output/validation/pipeline-smoke'
width,height,frames=360,640,96

def run(command):
    result=subprocess.run(command,capture_output=True,encoding='utf-8',errors='replace',creationflags=subprocess.CREATE_NO_WINDOW)
    if result.returncode:
        raise RuntimeError(result.stderr)
    return result.stdout

results={'width':width,'height':height,'frames':frames,'audio':{},'pairs':{}}
with tempfile.TemporaryDirectory(prefix='decoded-',dir=directory) as temp:
    temporary=Path(temp).resolve()
    if temporary.parent!=directory.resolve():
        raise RuntimeError('Unexpected decoded fixture directory')
    for name in ['full','scenes','beats']:
        target=temporary/name
        target.mkdir()
        media=directory/(name+'.mp4')
        run([args.ffmpeg,'-hide_banner','-loglevel','error','-y','-i',str(media),'-map','0:v:0','-vsync','0',str(target/'%04d.png')])
        run([args.ffmpeg,'-hide_banner','-loglevel','error','-y','-i',str(media),'-map','0:a:0','-c:a','pcm_s16le',str(target/'audio.wav')])
        rate,audio=wavfile.read(target/'audio.wav')
        results['audio'][name]={'sampleRate':rate,'samples':len(audio),'hash':hashlib.sha256(audio.tobytes()).hexdigest()}
        packets=json.loads(run([args.ffprobe,'-v','error','-select_streams','v:0','-show_packets','-show_entries','packet=pts_time,dts_time','-of','json',str(media)]))['packets']
        pts=sorted(float(p['pts_time']) for p in packets)
        dts=[float(p['dts_time']) for p in packets]
        if len(pts)!=frames or abs(pts[0])>.0001 or any(abs(b-a-1/30)>.0001 for a,b in zip(pts,pts[1:])) or any(b<=a for a,b in zip(dts,dts[1:])):
            raise RuntimeError('Timestamp continuity failed: '+name)
        if len(list(target.glob('*.png')))!=frames:
            raise RuntimeError('Decoded frame count mismatch: '+name)
    for name in ['scenes','beats']:
        absolute,square,maximum=0.,0.,0.
        for frame in range(1,frames+1):
            a=np.asarray(Image.open(temporary/'full'/f'{frame:04}.png').convert('RGB'),dtype=np.float64)
            b=np.asarray(Image.open(temporary/name/f'{frame:04}.png').convert('RGB'),dtype=np.float64)
            if a.shape!=(height,width,3) or b.shape!=a.shape:
                raise RuntimeError('Decoded size mismatch')
            delta=a-b
            absolute+=float(np.mean(np.abs(delta)))
            square+=float(np.mean(delta**2))
            maximum=max(maximum,float(np.mean(np.abs(delta))))
        mse=square/frames
        results['pairs'][name]={'psnr':10*math.log10(255**2/mse) if mse else None,'meanAbsoluteError':absolute/frames,'maxFrameMeanAbsoluteError':maximum}
        if maximum>5 or results['audio']['full']!=results['audio'][name]:
            raise RuntimeError('Decoded comparison failed: '+json.dumps(results['pairs'][name]))
    for name,frame in [('first',22),('seam-before',46),('second',73)]:
        shutil.copyfile(temporary/'beats'/f'{frame:04}.png',directory/(name+'.png'))
(directory/'comparison.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(results,ensure_ascii=False,indent=2))
