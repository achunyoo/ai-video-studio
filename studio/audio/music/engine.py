"""CLI: python -X utf8 studio/audio/music/engine.py --plan plan.json --duration 60 --output DIR."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
from dls import Bank, RATE

CATALOG = json.loads(Path(__file__).with_name('catalog.json').read_text(encoding='utf-8'))
KEYS={'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}
MOODS={'neutral','bright','warm','tension','resolution','driving'}
PANS={'piano':-.2,'harpsichord':-.35,'pizzicato':.38,'cello':-.12,'violin':.18,'strings':.1,'oboe':.1,'flute':.22,'woodblock':.3}

def number(value, name, minimum, maximum):
    if isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value) or not minimum<=value<=maximum:
        raise ValueError(f'{name} must be a finite number in [{minimum}, {maximum}]')
    return value

def validate_plan(raw, duration):
    if not isinstance(raw,dict):
        raise ValueError('Plan must be a JSON object')
    name=raw.get('preset','baroque-bright')
    if name not in CATALOG['presets']:
        raise ValueError('Unknown preset: '+str(name))
    preset=CATALOG['presets'][name]
    plan={**preset,**raw,'preset':name}
    number(duration,'duration',.25,600)
    number(plan['bpm'],'bpm',40,220)
    if plan['meter'] not in (3,4) or isinstance(plan['meter'],bool):
        raise ValueError('meter must be 3 or 4 quarter-note beats per bar')
    if plan.get('key','D') not in KEYS:
        raise ValueError('Unknown key; use C, C#, Db, D, Eb, E, F, F#, Gb, G, Ab, A, Bb or B')
    if plan.get('mode') not in ('major','minor'):
        raise ValueError('mode must be major or minor')
    instruments=plan['instruments']
    if not isinstance(instruments,list) or not instruments or any(not isinstance(i,str) or i not in CATALOG['instruments'] for i in instruments):
        raise ValueError('instruments must be a nonempty array of names from catalog.json')
    if len(set(instruments))!=len(instruments):
        raise ValueError('instruments cannot contain duplicates')
    plan['key']=plan.get('key','D')
    plan['seed']=raw.get('seed',81557)
    if not isinstance(plan['seed'],int) or isinstance(plan['seed'],bool) or not 0<=plan['seed']<=2**32-1:
        raise ValueError('seed must be a uint32 integer')
    sections=raw.get('sections',[])
    if not isinstance(sections,list):
        raise ValueError('sections must be an array')
    previous=0
    for section in sections:
        if not isinstance(section,dict):
            raise ValueError('section must be an object')
        first=number(section.get('fromBeat'),'section.fromBeat',0,duration*plan['bpm']/60)
        last=number(section.get('toBeat'),'section.toBeat',0,duration*plan['bpm']/60)
        if first<previous or last<=first:
            raise ValueError('sections must be sorted, non-overlapping, and have toBeat > fromBeat')
        if section.get('mood','neutral') not in MOODS:
            raise ValueError('Unknown section mood')
        number(section.get('energy',1),'section.energy',.1,1.5)
        previous=last
    plan['sections']=sections
    return plan

def discover_bank():
    configured=os.environ.get('STUDIO_DLS')
    if configured:
        path=Path(configured)
        if not path.is_file():
            raise FileNotFoundError('STUDIO_DLS does not name an existing file: '+str(path))
        return path
    path=Path(os.environ.get('WINDIR','C:/Windows'))/'System32/drivers/gm.dls'
    if not path.is_file():
        raise FileNotFoundError('No DLS sample bank. Set STUDIO_DLS to an existing PCM DLS bank. No silent synthetic fallback is used.')
    return path

def render(plan, duration, output, bank_path=None):
    plan=validate_plan(plan,duration)
    output=Path(output);output.mkdir(parents=True,exist_ok=True)
    bank_path=Path(bank_path) if bank_path else discover_bank()
    bank=Bank(bank_path)
    instruments=plan['instruments']
    for name in instruments:
        if CATALOG['instruments'][name]['program'] not in bank.instruments:
            raise ValueError('DLS bank is missing selected instrument: '+name)
    bpm=plan['bpm'];beat_seconds=60/bpm;meter=plan['meter'];beats_total=duration/beat_seconds
    samples=round(duration*RATE)
    score=np.zeros((samples,2),dtype=np.float32)
    random=np.random.default_rng(plan['seed'])
    events=[]
    def role(preferred):
        return next((name for name in preferred if name in instruments),instruments[0])
    keys=role(['harpsichord','piano','strings','violin'])
    bass=role(['cello','piano','strings','harpsichord'])
    reply=role(['pizzicato','violin','strings','piano'])
    wind=role(['oboe','flute','violin','piano'])
    def add(instrument,beat,pitch,length,gain):
        if beat>=beats_total or beat<0:
            return
        start=round(beat*beat_seconds*RATE)
        if start>=samples:
            return
        pitch=int(np.clip(pitch,24,100))
        program=CATALOG['instruments'][instrument]['program']
        hold=round(length*beat_seconds,5)
        sound=bank.note(program,pitch,80,hold)
        count=min(len(sound),samples-start)
        pan=PANS[instrument]
        gains=gain*np.sqrt([.5*(1-pan),.5*(1+pan)])
        score[start:start+count]+=sound[:count,None]*gains
        events.append({'beat':round(float(beat),5),'seconds':round(beat*beat_seconds,6),'instrument':instrument,'midi':pitch,'durationBeats':length})
    bars=math.ceil(beats_total/meter)
    root=48+KEYS[plan['key']]
    for bar in range(bars):
        begin=bar*meter
        section=next((s for s in plan['sections'] if s['fromBeat']<=begin<s['toBeat']),{})
        mood=section.get('mood','neutral');energy=section.get('energy',1)
        mode='minor' if mood=='tension' else plan['mode']
        scale=[0,2,3,5,7,8,11] if mode=='minor' else [0,2,4,5,7,9,11]
        local_root=root-(3 if mood=='tension' and plan['mode']=='major' else 0)
        degree=[0,5,3,4][bar%4]
        if bar==bars-1:
            degree=0
        triad=[local_root+scale[(degree+i)%7]+12*((degree+i)//7) for i in (0,2,4)]
        low=triad[0]-12
        if plan['preset']=='chamber-waltz':
            add(bass,begin,low,.85,.24*energy)
            for off in range(1,meter):
                for pitch in triad[1:]:
                    add(reply,begin+off,pitch,.42,.115*energy)
            for i,off in enumerate([0,.5,1.5,2]):
                add(keys,begin+off,triad[(i+bar)%3]+12,.42,.21*energy)
            if bar%2:
                add(wind,begin,triad[-1]+12,1.5,.09*energy)
        elif plan['preset']=='piano-minimal':
            add(keys,begin,low,1.8,.26*energy)
            for i,off in enumerate([0,1,2.5]):
                add(keys,begin+off,triad[(i+bar)%3]+12,.9,.15*energy)
        elif plan['preset']=='tension-strings':
            add(bass,begin,low,meter-.12,.20*energy)
            for off in np.arange(0,meter,.5):
                add(reply,begin+float(off),triad[int(off*2)%3],.28,.13*energy)
            add(wind,begin,triad[-1]+12,meter-.15,.08*energy)
        else:
            for off in range(meter):
                add(bass,begin+off,low+(7 if off==2 else 0),.66,.19*energy if off==0 else .115*energy)
                add(reply,begin+off,triad[(off+1)%3],.3,.15*energy)
            offsets=[v for v in (0,.5,1.5,2,2.5,3.5) if v<meter]
            for i,off in enumerate(offsets):
                pitch=triad[(i+bar)%3]+12
                add(keys,begin+off,pitch,.36,(.25 if i in (0,3) else .16)*energy)
                if bar%4 in (0,3) and i%2==0:
                    add(wind,begin+off,pitch,.34,.075*energy)
            for off in [v for v in (.75,1.25,2.75,3.25) if v<meter]:
                add(keys,begin+off,int(random.choice(triad)),.15,.062*energy)
    # Deterministic short room response: enough space without washing out the beat.
    dry=score.copy()
    for milliseconds,gain in [(23,.08),(43,.055),(71,.035),(109,.018)]:
        delay=round(milliseconds*RATE/1000)
        if delay<samples:
            score[delay:]+=dry[:-delay,::-1]*gain
    score=sosfilt(butter(2,45,fs=RATE,btype='highpass',output='sos'),score,axis=0).astype(np.float32)
    peak=float(np.max(np.abs(score)))
    if peak<1e-6:
        raise ValueError('Rendered music is silent')
    score*=.80/peak
    fade=min(round(.20*RATE),samples//4)
    score[-fade:]*=np.linspace(1,0,fade)[:,None]
    pcm=(np.clip(score,-1,1)*32767).astype('<i2')
    wavfile.write(output/'score.wav',RATE,pcm)
    manifest={'schemaVersion':1,'originalComposition':True,'engine':'studio-dls-pcm-v1','sampleBank':{'name':bank_path.name,'sha256':hashlib.sha256(bank_path.read_bytes()).hexdigest(),'renderer':'PCM DLS sampler; simplified envelopes; no DLS articulation matrix'},'plan':plan,'bpm':bpm,'meter':meter,'beatsPerBar':meter,'beatSeconds':beat_seconds,'durationSeconds':samples/RATE,'sampleRate':RATE,'channels':2,'sampleFrames':samples,'peakDbfs':round(20*math.log10(float(np.max(np.abs(pcm.astype(np.float32))))/32768),3),'rmsDbfs':round(20*math.log10(float(np.sqrt(np.mean((pcm.astype(np.float64)/32768)**2)))) ,3),'instruments':{name:CATALOG['instruments'][name]['program'] for name in instruments},'noteEvents':len(events),'notes':events,'beatGridSeconds':[round(i*beat_seconds,6) for i in range(math.ceil(beats_total))],'warnings':['Sample-based chamber sketch, not a live orchestra or a music-generation model. Composition and arrangement are original; the DLS sample bank is locally supplied and not redistributed.']}
    (output/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return manifest

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--plan',type=Path,required=True);p.add_argument('--duration',type=float,required=True);p.add_argument('--output',type=Path);p.add_argument('--check',action='store_true')
    args=p.parse_args()
    try:
        plan=json.loads(args.plan.read_text(encoding='utf-8-sig'))
        if args.check:
            plan=validate_plan(plan,args.duration)
            bank_path=discover_bank();bank=Bank(bank_path)
            for name in plan['instruments']:
                if CATALOG['instruments'][name]['program'] not in bank.instruments:
                    raise ValueError('DLS bank is missing selected instrument: '+name)
            print(json.dumps({'plan':plan,'sampleBankHash':hashlib.sha256(bank_path.read_bytes()).hexdigest()},ensure_ascii=False))
            return 0
        if not args.output:
            raise ValueError('--output is required for audio generation')
        manifest=render(plan,args.duration,args.output)
        print(json.dumps({k:manifest[k] for k in ['bpm','meter','durationSeconds','sampleRate','peakDbfs','noteEvents']},ensure_ascii=False))
    except (ValueError,KeyError,TypeError,FileNotFoundError) as e:
        print('Music plan error: '+str(e),file=sys.stderr);return 2
    return 0

if __name__=='__main__':
    sys.exit(main())
