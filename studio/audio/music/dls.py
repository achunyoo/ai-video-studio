"""Small deterministic PCM DLS player; no OS MIDI playback or external service."""
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
import struct
import numpy as np

RATE = 48000

def chunks(data, position=0):
    while position + 8 <= len(data):
        kind, size = struct.unpack_from('<4sI', data, position)
        if position + 8 + size > len(data):
            raise ValueError('Truncated RIFF chunk')
        yield kind, data[position+8:position+8+size], position
        position += 8 + size + (size & 1)

def fields(data):
    return {kind: value for kind, value, _ in chunks(data)}

def listing(data, name):
    for kind, value, _ in chunks(data):
        if kind == b'LIST' and value[:4] == name:
            return value[4:]
    raise ValueError('DLS list missing: ' + repr(name))

def parameters(data):
    if data is None:
        return 60, 0, None
    header, key, cents, _, _, count = struct.unpack_from('<IHhiII', data)
    if count:
        _, _, start, length = struct.unpack_from('<IIII', data, header)
        return key, cents, (start, length)
    return key, cents, None

@dataclass(frozen=True)
class Region:
    low: int
    high: int
    min_velocity: int
    max_velocity: int
    wave: int
    parameters: tuple

class Bank:
    def __init__(self, filename):
        self.path = Path(filename)
        raw = memoryview(self.path.read_bytes())
        if raw[:4] != b'RIFF' or raw[8:12] != b'DLS ':
            raise ValueError('Expected a RIFF DLS sound bank')
        data = raw[12:]
        pool = {offset: fields(body[4:]) for kind, body, offset in chunks(listing(data,b'wvpl'))
                if kind == b'LIST' and body[:4] == b'wave'}
        cue = fields(data)[b'ptbl']
        header, count = struct.unpack_from('<II', cue)
        self.waves = [pool[offset] for offset in struct.unpack_from(f'<{count}I',cue,header)]
        self.instruments = {}
        for kind, body, _ in chunks(listing(data,b'lins')):
            if kind != b'LIST' or body[:4] != b'ins ':
                continue
            _, bank, program = struct.unpack_from('<III', fields(body[4:])[b'insh'])
            if bank != 0:
                continue
            regions = []
            for tag, region, _ in chunks(listing(body[4:],b'lrgn')):
                if tag != b'LIST' or region[:4] not in (b'rgn ',b'rgn2'):
                    continue
                f = fields(region[4:]); wave = struct.unpack_from('<I',f[b'wlnk'],8)[0]
                limits = struct.unpack_from('<HHHH',f[b'rgnh'])
                params = parameters(f.get(b'wsmp',self.waves[wave].get(b'wsmp')))
                regions.append(Region(*limits,wave,params))
            self.instruments[program] = regions

    @lru_cache(maxsize=128)
    def wave(self, number):
        block = self.waves[number]
        encoding, channels, rate, _, _, bits = struct.unpack_from('<HHIIHH',block[b'fmt '])
        if encoding != 1 or bits not in (8,16):
            raise ValueError(f'Unsupported DLS sample encoding {encoding}/{bits}')
        data = np.frombuffer(block[b'data'],dtype='u1' if bits==8 else '<i2').astype(np.float32)
        if bits==8:
            data -= 128
        data = data.reshape(-1,channels).mean(axis=1)
        data -= data.mean()
        return rate, data / max(1,float(np.max(np.abs(data))))

    @lru_cache(maxsize=192)
    def note(self, program, key, velocity, hold):
        if program not in self.instruments:
            raise ValueError(f'DLS bank has no GM program {program}')
        region = next((r for r in self.instruments[program] if r.low<=key<=r.high
                       and r.min_velocity<=velocity<=r.max_velocity),None)
        if region is None:
            raise ValueError(f'DLS has no region for program={program}, key={key}, velocity={velocity}')
        rate, source = self.wave(region.wave)
        root, cents, loop = region.parameters
        struck = program in (0,6,45,115)
        release = .20 if struck else .15
        t = np.arange(round((hold+release)*RATE),dtype=np.float32)/RATE
        pointer = t * rate * 2**((key-root+cents/100)/12)
        if loop:
            start, length = loop
            if length>2 and start+length<=len(source):
                pointer=np.where(pointer<start+length,pointer,start+(pointer-start)%length)
        sound=np.interp(pointer,np.arange(len(source)),source,right=0).astype(np.float32)
        attack=.003 if struck else .026
        envelope=np.minimum(1,t/attack)*np.clip((hold+release-t)/release,0,1)**1.7
        if struck:
            envelope*=np.exp(-1.5*t)
        return sound*envelope
