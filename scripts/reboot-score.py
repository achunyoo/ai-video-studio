"""Synthesize a quiet stereo score and scene-bound accents for Pension Reboot."""

from array import array
import json
import math
from pathlib import Path
import random
import sys
import wave


RATE = 48000
BEAT = 0.5
TAU = 2 * math.pi
CHORDS = [(50, 57, 62, 65), (46, 53, 58, 62), (53, 60, 65, 69), (48, 55, 60, 64)]


def frequency(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def pluck(frequency_hz, time):
    phase = TAU * frequency_hz * time
    attack = min(1, time / 0.004)
    return attack * (
        math.sin(phase) * math.exp(-11 * time)
        + 0.22 * math.sin(phase * 2.74) * math.exp(-24 * time)
        + 0.08 * math.sin(phase * 4.02) * math.exp(-42 * time)
    )


def bass(frequency_hz, time):
    phase = TAU * frequency_hz * time
    return (math.sin(phase) + 0.14 * math.sin(2 * phase)) * min(1, time / 0.015) * math.exp(-8 * time)


def kick(time):
    phase = TAU * (46 * time + 49 * (1 - math.exp(-35 * time)) / 35)
    return math.sin(phase) * min(1, time / 0.003) * math.exp(-24 * time)


def pop(time):
    phase = TAU * (210 * time + 600 * (1 - math.exp(-30 * time)) / 30)
    return math.sin(phase) * min(1, time / 0.002) * math.exp(-26 * time)


def noise_burst(random_source, time, length):
    envelope = math.sin(math.pi * time / length) ** 2
    return (random_source.random() - random_source.random()) * envelope


def score(timing, output):
    fps = timing["fps"]
    duration = timing["durationInFrames"] / fps
    size = round(duration * RATE)
    left = array("f", [0.0]) * size
    right = array("f", [0.0]) * size
    random_source = random.Random(321)

    def add(start, length, volume, pan, sample):
        begin = round(start * RATE)
        limit = min(max(0, round(length * RATE)), size - begin)
        l_gain = volume * math.sqrt((1 - pan) / 2)
        r_gain = volume * math.sqrt((1 + pan) / 2)
        for offset in range(max(0, -begin), limit):
            value = sample(offset / RATE)
            left[begin + offset] += value * l_gain
            right[begin + offset] += value * r_gain

    notes = [(0, 2), (0.5, 1), (1.5, 3), (2, 2), (2.75, 1), (3.5, 2)]
    for bar in range(math.ceil(duration / (BEAT * 4))):
        cursor = bar * 4 * BEAT
        chord = CHORDS[bar % len(CHORDS)]
        energy = 0.78 if bar % 8 in (4, 5) else 1.0
        for index, (offset, chord_index) in enumerate(notes):
            hz = frequency(chord[chord_index] + (12 if index in (2, 5) else 0))
            pan = -0.42 if index % 2 == 0 else 0.42
            add(cursor + offset * BEAT, 0.32, 0.068 * energy, pan, lambda time: pluck(hz, time))
        for offset, chord_index in [(0, 0), (2, 0), (3.25, 1)]:
            hz = frequency(chord[chord_index] - 12)
            add(cursor + offset * BEAT, 0.42, 0.08 * energy, 0, lambda time: bass(hz, time))
        for offset in (0, 2):
            add(cursor + offset * BEAT, 0.22, 0.056 * energy, 0, kick)
        for offset in (1, 3):
            add(cursor + offset * BEAT, 0.065, 0.05 * energy, 0.3,
                lambda time: noise_burst(random_source, time, 0.065) * math.exp(-15 * time))
        for offset in (0.5, 1.5, 2.5, 3.5):
            add(cursor + offset * BEAT, 0.030, 0.021 * energy, -0.35,
                lambda time: noise_burst(random_source, time, 0.03))

    add(0, 0.22, 0.18, 0, kick)
    add(0.035, 0.22, 0.12, -0.2, pop)
    for index, scene in enumerate(timing["beats"][1:], 1):
        cut = scene["startFrame"] / fps
        pan = 0.6 if index % 2 else -0.6
        if index % 3 == 0:
            add(cut - 0.14, 0.16, 0.19, pan,
                lambda time: noise_burst(random_source, time, 0.16) * (time / 0.16))
            add(cut, 0.075, 0.15, -pan / 2, pop)
        else:
            add(cut, 0.12, 0.13, pan / 2, pop)

    samples = array("h")
    for index in range(size):
        time = index / RATE
        fade = min(1, time / 0.025, (duration - time) / 0.42)
        samples.append(round(32767 * max(-1, min(1, left[index] * fade))))
        samples.append(round(32767 * max(-1, min(1, right[index] * fade))))
    if sys.byteorder == "big":
        samples.byteswap()
    with wave.open(str(output), "wb") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(RATE)
        wav.writeframes(samples.tobytes())


if __name__ == "__main__":
    timing_path, output_path = map(Path, sys.argv[1:])
    score(json.loads(timing_path.read_text(encoding="utf-8")), output_path)
