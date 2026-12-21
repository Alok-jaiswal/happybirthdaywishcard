#!/usr/bin/env python3
"""Generate 'soft-piano-fallback.mp3' — an original, royalty-free instrumental piano loop.

The track is synthesized from scratch (additive synthesis + Schroeder reverb),
so the output is 100% original and free to use. Deterministic (fixed seed).

Usage : python3 tools/generate_music.py
Output: src/assets/music/soft-piano-fallback.mp3
"""
import math
import os

import numpy as np

try:
    import lameenc
except ImportError:  # pragma: no cover
    lameenc = None

SR = 44100
BPM = 66.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT
N_BARS = 16
LOOP = int(round(BAR * N_BARS * SR))
TAIL = int(round(4.0 * SR))
TOTAL = LOOP + TAIL
OUT_MP3 = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "..", "src", "assets", "music", "soft-piano-fallback.mp3"
)

rng = np.random.default_rng(20261220)  # fixed seed -> reproducible
dry = np.zeros(TOTAL, dtype=np.float64)


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69) / 12.0))


def add_note(buf: np.ndarray, start_s: float, midi: int, dur_s: float, vel: float) -> None:
    """Render one piano-ish note (additive harmonics, fast attack, exp decay)."""
    i0 = int(round(start_s * SR))
    if i0 >= len(buf) or i0 < 0:
        return
    f0 = midi_to_hz(midi)
    ring = dur_s + (2.6 if f0 < 240 else 2.0)
    n = min(int(round(ring * SR)), len(buf) - i0)
    if n <= 0:
        return
    t = np.arange(n, dtype=np.float64) / SR
    tau = 2.6 if f0 < 220 else (2.0 if f0 < 520 else 1.6)

    sig = np.zeros(n)
    for k in range(1, 9):
        fk = f0 * k * math.sqrt(1.0 + 0.00045 * k * k)  # slight inharmonicity
        if fk > SR * 0.45:
            break
        env = np.exp(-t / (tau / (1.0 + 0.55 * (k - 1))))  # higher partials decay faster
        sig += (1.0 / (k ** 1.35)) * np.sin(2 * np.pi * fk * t + rng.uniform(0, 2 * math.pi)) * env

    attack = np.minimum(t / 0.0045, 1.0)
    # gentle low-passed hammer transient for a softer key strike
    noise = rng.standard_normal(n) * np.exp(-t * 95.0)
    noise = np.convolve(noise, np.ones(14) / 14.0, mode="same") * 0.02
    buf[i0 : i0 + n] += (sig * attack + noise) * vel


# --- musical material -------------------------------------------------------
# F major: I - V6 - vi - IV  (F, C/E, Dm, Bb), loops seamlessly back to F
CHORDS = ((65, 69, 72), (64, 67, 72), (62, 65, 69), (62, 65, 70))
BASS = (41, 48, 50, 46)
ARP = (0, 1, 2, 3, 2, 1, 2, 1)  # indices: root, 3rd, 5th, octave

# (bar, beat, midi, beats)
MELODY = [
    (4, 0, 72, 2), (4, 2, 74, 1), (4, 3, 72, 1),
    (5, 0, 76, 2), (5, 2, 74, 1), (5, 3, 72, 1),
    (6, 0, 74, 2), (6, 2, 72, 1), (6, 3, 69, 1),
    (7, 0, 70, 3), (7, 3, 72, 1),
    (8, 0, 77, 2), (8, 2, 76, 1), (8, 3, 74, 1),
    (9, 0, 76, 3), (9, 3, 74, 1),
    (10, 0, 74, 2), (10, 2, 72, 2),
    (11, 0, 70, 4),
    (12, 0, 72, 2), (12, 2, 74, 1), (12, 3, 72, 1),
    (13, 0, 74, 2), (13, 2, 72, 1), (13, 3, 69, 1),
    (14, 0, 70, 2), (14, 2, 72, 1), (14, 3, 74, 1),
    (15, 0, 72, 4),
]

for bar in range(N_BARS):
    chord = CHORDS[bar % 4]
    tones = (chord[0], chord[1], chord[2], chord[0] + 12)
    t_bar = bar * BAR
    dyn = 0.72 if bar < 4 else (0.95 if bar < 12 else 0.85)

    for step in range(8):
        vel = 0.30 * dyn * (1.12 if step % 4 == 0 else 0.92) * rng.uniform(0.9, 1.1)
        add_note(dry, t_bar + step * BEAT / 2, tones[ARP[step]], BEAT * 0.5, vel)

    add_note(dry, t_bar, BASS[bar % 4], BEAT * 3.5, 0.42 * dyn)
    add_note(dry, t_bar + 2.5 * BEAT, BASS[bar % 4], BEAT * 1.4, 0.22 * dyn)

for bar, beat, midi, beats in MELODY:
    add_note(dry, bar * BAR + beat * BEAT, midi, beats * BEAT, 0.50)


# --- reverb (Schroeder), stereo width, seamless tail wrap -------------------
def comb(x: np.ndarray, d: int, g: float) -> np.ndarray:
    y = x.copy()
    for i in range(d, len(y), d):
        j = min(i + d, len(y))
        y[i:j] += g * y[i - d : j - d]
    return y


def allpass(x: np.ndarray, d: int, g: float) -> np.ndarray:
    y = np.empty_like(x)
    y[:d] = -g * x[:d]
    for i in range(d, len(x), d):
        j = min(i + d, len(x))
        y[i:j] = -g * x[i:j] + x[i - d : j - d] + g * y[i - d : j - d]
    return y


def reverb(x: np.ndarray, combs, allpasses) -> np.ndarray:
    wet = np.zeros_like(x)
    for d in combs:
        wet += comb(x, d, 0.78)
    wet *= 0.25
    for d in allpasses:
        wet = allpass(wet, d, 0.5)
    return wet


wet_l = reverb(dry, (1557, 1617, 1491, 1422), (225, 556))
wet_r = reverb(dry, (1543, 1661, 1481, 1439), (232, 571))
dry_r = np.concatenate([np.zeros(9), dry])[:TOTAL]  # tiny Haas delay for width

out_l = dry + 0.30 * wet_l
out_r = dry_r + 0.30 * wet_r

# wrap the reverb tail back to the start -> seamless loop
final_l = out_l[:LOOP].copy()
final_l[:TAIL] += out_l[LOOP : LOOP + TAIL]
final_r = out_r[:LOOP].copy()
final_r[:TAIL] += out_r[LOOP : LOOP + TAIL]

peak = max(np.abs(final_l).max(), np.abs(final_r).max())
gain = 0.85 / peak if peak > 0 else 1.0
final_l *= gain
final_r *= gain

stereo = np.empty(LOOP * 2, dtype=np.int16)
stereo[0::2] = np.clip(final_l, -1.0, 1.0) * 32767
stereo[1::2] = np.clip(final_r, -1.0, 1.0) * 32767
pcm = stereo.tobytes()

os.makedirs(os.path.dirname(OUT_MP3), exist_ok=True)
duration = LOOP / SR

if lameenc is not None:
    enc = lameenc.Encoder()
    enc.set_bit_rate(128)
    enc.set_in_sample_rate(SR)
    enc.set_channels(2)
    enc.set_quality(2)
    data = enc.encode(pcm) + enc.flush()
    with open(OUT_MP3, "wb") as f:
        f.write(data)
    print(f"wrote {OUT_MP3}  ({duration:.1f}s loop, {len(data) // 1024} KB)")
else:  # pragma: no cover
    import wave

    wav_path = OUT_MP3.replace(".mp3", ".wav")
    with wave.open(wav_path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm)
    print(f"lameenc missing -> wrote {wav_path} ({duration:.1f}s loop)")
