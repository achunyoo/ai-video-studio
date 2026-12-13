"""Render an original 30-bar chamber cue from the system GM sample bank."""

import argparse
from dataclasses import dataclass
from functools import lru_cache
import json
import os
from pathlib import Path
import struct

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

RATE = 48000
BPM = 120
BEAT = 60 / BPM
BARS = 30
END = RATE * 60
PROGRAMS = {"keys": 6, "pizz": 45, "cello": 42, "oboe": 68, "flute": 73, "wood": 115}
PANS = {"keys": -0.39, "pizz": 0.40, "cello": -0.10, "oboe": 0.10, "flute": 0.19, "wood": 0.26}


def chunks(source, first=0):
    while first + 8 <= len(source):
        label, length = struct.unpack_from("<4sI", source, first)
        yield label, source[first + 8:first + 8 + length], first
        first += 8 + length + (length & 1)


def fields(source):
    return {label: body for label, body, _ in chunks(source)}


def table(source, label):
    return next(body[4:] for tag, body, _ in chunks(source)
                if tag == b"LIST" and body[:4] == label)


def sample_params(data):
    header, key, cents, _, _, loops = struct.unpack_from("<IHhiII", data)
    if not loops:
        return key, cents, None
    _, _, start, length = struct.unpack_from("<IIII", data, header)
    return key, cents, (start, length)


@dataclass(frozen=True)
class Region:
    min_key: int
    max_key: int
    min_velocity: int
    max_velocity: int
    wave: int
    params: tuple


class Bank:
    def __init__(self, path):
        raw = memoryview(path.read_bytes())
        if raw[:4] != b"RIFF" or raw[8:12] != b"DLS ":
            raise ValueError("Expected a RIFF DLS bank")
        source = raw[12:]
        pool = {offset: fields(body[4:]) for label, body, offset in chunks(table(source, b"wvpl"))
                if label == b"LIST" and body[:4] == b"wave"}
        cue = fields(source)[b"ptbl"]
        offset, count = struct.unpack_from("<II", cue)
        self.waves = [pool[wave] for wave in struct.unpack_from(f"<{count}I", cue, offset)]
        self.instruments = {}
        for label, body, _ in chunks(table(source, b"lins")):
            if label != b"LIST" or body[:4] != b"ins ":
                continue
            _, bank, index = struct.unpack_from("<III", fields(body[4:])[b"insh"])
            if bank != 0 or index not in PROGRAMS.values():
                continue
            regions = []
            for tag, entry, _ in chunks(table(body[4:], b"lrgn")):
                if tag != b"LIST" or entry[:4] not in (b"rgn ", b"rgn2"):
                    continue
                data = fields(entry[4:])
                region_keys = struct.unpack_from("<HHHH", data[b"rgnh"])
                wave = struct.unpack_from("<I", data[b"wlnk"], 8)[0]
                params = sample_params(data.get(b"wsmp", self.waves[wave].get(b"wsmp")))
                regions.append(Region(*region_keys, wave, params))
            self.instruments[index] = regions
        missing = set(PROGRAMS.values()) - self.instruments.keys()
        if missing:
            raise ValueError(f"Missing GM programs: {sorted(missing)}")

    @lru_cache(maxsize=128)
    def wave(self, number):
        block = self.waves[number]
        encoding, channels, rate, _, _, bits = struct.unpack_from("<HHIIHH", block[b"fmt "])
        if encoding != 1 or bits not in (8, 16):
            raise ValueError(f"Unsupported PCM encoding {encoding}/{bits}")
        dtype = "u1" if bits == 8 else "<i2"
        data = np.frombuffer(block[b"data"], dtype=dtype).astype(np.float32)
        if bits == 8:
            data -= 128
        data = data.reshape(-1, channels).mean(axis=1)
        data -= np.mean(data)
        return rate, data / max(1, np.max(np.abs(data)))

    @lru_cache(maxsize=256)
    def note(self, program, key, velocity, hold):
        regions = self.instruments[program]
        region = next(r for r in regions if r.min_key <= key <= r.max_key
                      and r.min_velocity <= velocity <= r.max_velocity)
        rate, source = self.wave(region.wave)
        root, cents, loop = region.params
        percussive = program in (6, 45, 115)
        release = 0.14 if percussive else 0.105
        count = round((hold + release) * RATE)
        t = np.arange(count, dtype=np.float32) / RATE
        increment = rate / RATE * 2 ** ((key - root + cents / 100) / 12)
        pointer = t * (RATE * increment)
        if loop:
            start, length = loop
            if length > 2 and start + length <= len(source):
                pointer = np.where(pointer < start + length, pointer, start + (pointer - start) % length)
        samples = np.interp(pointer, np.arange(len(source)), source, right=0).astype(np.float32)
        attack = 0.0025 if percussive else 0.024
        fade_in = np.minimum(1, t / attack)
        fade_out = np.clip((hold + release - t) / release, 0, 1) ** 1.7
        if percussive:
            fade_out *= np.exp(-2.25 * t)
        return samples * fade_in * fade_out


HARMONY = {
    "D": (50, (62, 66, 69)), "A": (45, (61, 64, 69)), "G": (43, (59, 62, 67)),
    "Bm": (47, (59, 62, 66)), "Em": (52, (59, 64, 67)), "F#7": (42, (58, 61, 64, 66)),
    "Gm": (43, (58, 62, 67)), "D/F#": (42, (62, 66, 69)), "A7": (45, (61, 64, 67, 69)),
}

# Four beats per bar. Lead notes share one four-note motif and turn it through the harmony.
FORM = [
    ("D",  (74,69,71,73,74,78)), ("A",  (76,73,69,71,73,76)),
    ("Bm", (78,74,71,73,74,78)), ("G",  (79,74,71,69,67,71)),
    ("D",  (74,69,71,73,74,76)), ("A7", (73,76,79,76,73,69)),
    ("G",  (71,74,79,78,76,74)), ("D",  (78,76,74,69,66,69)),
    ("Em", (67,71,76,74,71,67)), ("A",  (69,73,76,74,73,71)),
    ("D",  (74,78,81,78,76,74)), ("Bm", (71,74,78,76,74,71)),
    ("G",  (74,71,67,69,71,74)), ("A7", (76,73,69,71,73,69)),
    ("D",  (74,69,71,73,74,78)), ("A7", (73,76,79,76,73,69)),
    ("Bm", (71,66,69,71,74,73)), ("F#7",(70,73,76,74,73,70)),
    ("G",  (71,74,79,78,76,74)), ("D/F#",(69,74,78,76,74,69)),
    ("Em", (71,76,79,76,74,71)), ("A7", (73,76,79,81,79,76)),
    ("D",  (74,76,78,81,78,76)), ("G",  (74,76,79,83,81,79)),
    ("Em", (76,79,83,86,83,81)), ("D",  (78,76,74,69,66,69)),
    ("G",  (71,74,79,78,76,74)), ("D/F#",(69,74,78,76,74,69)),
    ("A7", (76,79,81,79,76,73)), ("D",  (74,78,81,0,0,74)),
]

SECTIONS = [
    ("hook", 1, "D major", "Opening motif and first-beat tutti"),
    ("accounts", 5, "D major", "Harpsichord lead and pizzicato replies"),
    ("aging", 17, "B minor", "Lower register with chromatic dominant"),
    ("fiscal", 19, "G major", "Woodwind carries the return to major"),
    ("production", 22, "D major", "Ascending sequences, added flute"),
    ("understand", 26, "D major", "Softer tonic and woodwind reply"),
    ("ending", 29, "D major", "Dominant, tonic, rest and short final joke"),
]


def write_wav(path, samples):
    wavfile.write(path, RATE, (np.clip(samples, -1, 1) * 32767).astype("<i2"))


def render_score(bank_path, out_path, timeline_path):
    bank = Bank(bank_path)
    tracks = {name: np.zeros((END, 2), dtype=np.float32) for name in PROGRAMS}
    timings = json.loads(timeline_path.read_text(encoding="utf-8-sig")) if timeline_path else None

    def note(name, beat, key, length, volume, pan=None, velocity=80):
        if key == 0:
            return
        start = round(beat * BEAT * RATE)
        signal = bank.note(PROGRAMS[name], key, velocity, round(length * BEAT, 3))
        signal = signal[:END - start]
        pan = PANS[name] if pan is None else pan
        gain = volume * np.sqrt([0.5 * (1 - pan), 0.5 * (1 + pan)])
        tracks[name][start:start + len(signal)] += signal[:, None] * gain

    for index, (name, lead) in enumerate(FORM):
        begin = index * 4
        root, chord = HARMONY[name]
        middle = 16 <= index < 18
        rising = 21 <= index < 25
        warm = 25 <= index < 28
        color = "oboe" if index in (0, 3, 10, 14, 18, 19) else "flute"
        pedal = (0, 2) if not rising else (0, 1.5, 2, 3)
        for beat in pedal:
            fullness = 0.21 if beat == 0 else 0.14
            note("cello", begin + beat, root if beat < 2 else root + 7, 0.76, fullness)
        if index == BARS - 1:
            for pitch in chord:
                note("keys", begin, pitch, 0.75, 0.17)
                note("pizz", begin, pitch + 12, 0.36, 0.14)
            note("pizz", begin + 3, 86, 0.26, 0.21)
            note("keys", begin + 3, 74, 0.29, 0.17)
            note("wood", begin + 3, 72, 0.13, 0.07)
            continue
        for beat in (0, 1, 2, 3):
            bass_key = root + 12 if root < 43 else root
            note("keys", begin + beat, bass_key + (7 if beat == 2 else 0), 0.22, 0.14 if beat == 0 else 0.085)
        for number, beat in enumerate((0, 0.5, 1.5, 2, 2.5, 3.5)):
            weight = (1.0, 0.62, 0.71, 0.85, 0.64, 0.72)[number]
            key = lead[number] - (12 if middle else 0)
            note("keys", begin + beat, key, 0.36, (0.235 if warm else 0.29) * weight)
            if rising or index in (0, 3, 6, 10, 16, 18, 19, 25, 27, 28):
                if number in (0, 2, 3, 5) or rising:
                    note(color, begin + beat, key, 0.32, (0.088 if rising else 0.093) * weight)
        for number, beat in enumerate((0.75, 1.25, 2.75, 3.25)):
            pitch = chord[(number + index) % len(chord)]
            note("keys", begin + beat, pitch, 0.15, 0.060 if middle or warm else 0.109)
        for number, beat in enumerate((0, 1, 2, 3)):
            if middle and beat == 1:
                continue
            pitch = chord[(number + 1) % len(chord)] + (12 if number == 3 and rising else 0)
            strength = 0.195 if beat in (0, 2) else 0.115
            note("pizz", begin + beat, pitch, 0.30, strength * (0.73 if warm else 1))

    transition_frames = []
    if timings:
        fps = timings["fps"]
        for index, scene in enumerate(timings["beats"][1:], 1):
            frame = scene["startFrame"]
            beat = frame / fps / BEAT
            transition_frames.append(frame)
            if index % 3 == 0:
                note("wood", beat, 73, 0.10, 0.205, pan=0.25)
            else:
                note("pizz", beat, 81 if index % 2 else 74, 0.23, 0.135, pan=-0.25)

    score = sum(tracks.values())
    room = np.zeros_like(score)
    for delay_ms, gain in [(22, 0.095), (41, 0.062), (68, 0.051), (103, 0.025)]:
        delay = round(delay_ms * RATE / 1000)
        room[delay:] += score[:-delay, ::-1] * gain
    score += room
    score = sosfilt(butter(2, 56, fs=RATE, btype="highpass", output="sos"), score, axis=0)
    score *= 0.83 / max(0.01, np.max(np.abs(score)))
    fade = round(.24 * RATE)
    score[-fade:] *= np.linspace(1, 0, fade)[:, None]
    write_wav(out_path, score)
    manifest = {
        "title": "The Empty Honey Jar",
        "originalComposition": True, "bpm": BPM, "meter": "4/4", "bars": BARS,
        "durationSeconds": END / RATE, "sampleRate": RATE,
        "instruments": {"harpsichord": 6, "pizzicatoStrings": 45, "cello": 42,
                        "oboe": 68, "flute": 73, "woodblock": 115},
        "samples": bank_path.name,
        "sections": [{
            "id": name, "bar": bar, "seconds": (bar - 1) * 4 * BEAT,
            "key": key, "arrangement": description,
        } for name, bar, key, description in SECTIONS],
        "transitionFrames": transition_frames,
        "pictureCuesSeconds": {"aging": 32, "fiscal": 36, "production": 42, "understand": 50,
                               "ending": 55.5, "freeze": 59.5},
    }
    print(json.dumps(manifest, ensure_ascii=False))


def premix(voice_path, score_path, out_path, bed_path, relative_db):
    _, raw_voice = wavfile.read(voice_path)
    _, raw_music = wavfile.read(score_path)
    voice = raw_voice.astype(np.float32) / 32768
    music = raw_music.astype(np.float32) / 32768
    if voice.shape != music.shape or voice.shape != (END, 2):
        raise ValueError(f"Expected voice and score to contain 60 s of stereo audio: {voice.shape}, {music.shape}")
    frame_size = RATE // 100
    rms = np.sqrt(np.mean(voice.reshape(-1, frame_size, 2) ** 2, axis=(1, 2)))
    active = np.convolve((rms > 0.014).astype(np.float32), np.ones(11), mode="same") > 0
    reduction = np.zeros(len(rms), dtype=np.float32)
    previous = 0.0
    for index, target in enumerate(active):
        coefficient = 0.44 if target else 0.085
        previous += (float(target) - previous) * coefficient
        reduction[index] = previous
    envelope = np.interp(np.arange(END), np.arange(len(rms)) * frame_size + frame_size / 2, reduction)
    gain = 10 ** ((relative_db - 3.25 * envelope) / 20)
    bed = music * gain[:, None]
    voice = sosfilt(butter(2, 85, fs=RATE, btype="highpass", output="sos"), voice, axis=0)
    mix = voice + bed
    peak = float(np.max(np.abs(mix)))
    mix *= min(1, 0.95 / max(peak, 0.001))
    write_wav(out_path, mix)
    write_wav(bed_path, bed)
    print(json.dumps({"duckingDb": 3.25, "appliedScoreGainDb": relative_db,
                      "activeSeconds": float(np.sum(active)) / 100}))


def main():
    parser = argparse.ArgumentParser()
    subs = parser.add_subparsers(dest="operation", required=True)
    render = subs.add_parser("score")
    render.add_argument("output", type=Path)
    render.add_argument("--timing", type=Path)
    render.add_argument("--bank", type=Path, default=Path(os.environ.get("WINDIR", "C:/Windows")) /
                        "System32/drivers/gm.dls")
    mix = subs.add_parser("premix")
    for name in ("voice", "score", "output", "bed"):
        mix.add_argument(name, type=Path)
    mix.add_argument("relative_db", type=float)
    args = parser.parse_args()
    if args.operation == "score":
        render_score(args.bank, args.output, args.timing)
    else:
        premix(args.voice, args.score, args.output, args.bed, args.relative_db)


if __name__ == "__main__":
    main()
