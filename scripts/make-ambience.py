"""Render the three street beds as looping wav files.

These are original recordings made in the script, not a drone and not raw hiss.
"""

from pathlib import Path

import numpy as np

SR = 22050
DUR = 24.0
OUT = Path(__file__).resolve().parents[1] / 'assets'


def lowpass(x, cutoff, taps=95):
    n = np.arange(taps) - (taps - 1) / 2
    kernel = np.sinc(2 * cutoff / SR * n) * np.hamming(taps)
    kernel /= kernel.sum()
    return np.convolve(x, kernel, mode='same')


def highpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    prev_x = 0.0
    prev_y = 0.0
    for i, sample in enumerate(x):
        prev_y = a * (prev_y + sample - prev_x)
        prev_x = sample
        y[i] = prev_y
    return y


def place(buf, sig, t0):
    start = int(t0 * SR)
    if start >= len(buf):
        return
    end = min(len(buf), start + len(sig))
    buf[start:end] += sig[: end - start]


def tone(freq, dur, amp, decay=3.2):
    n = int(dur * SR)
    t = np.arange(n) / SR
    env = np.exp(-t * decay)
    wave = (
        np.sin(2 * np.pi * freq * t) * 0.62
        + np.sin(2 * np.pi * freq * 2.01 * t) * 0.22
        + np.sin(2 * np.pi * freq * 2.97 * t) * 0.1
    )
    return wave * env * amp


def chirp(f0, f1, dur, amp):
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = np.linspace(f0, f1, n)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.sin(np.linspace(0, np.pi, n)) ** 1.4
    return np.sin(phase) * env * amp


def hoof(rng, amp):
    n = int(0.07 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 26)
    click_n = int(0.03 * SR)
    raw = rng.normal(0, 1, click_n + 80)
    click = lowpass(raw, 1300) - lowpass(raw, 450)
    click = click[40:40 + click_n]
    window = np.sin(np.linspace(0, np.pi, click_n)) ** 2
    click = click / (np.max(np.abs(click)) + 1e-9) * window
    out = body * 0.55
    out[:click_n] += click * 0.45
    return out * amp


def horse_pass(buf, rng, t0, seconds, amp):
    beats = int(seconds / 0.46)
    for i in range(beats):
        when = t0 + i * 0.46
        fade = np.sin(np.pi * i / max(1, beats - 1))
        place(buf, hoof(rng, amp * (0.4 + 0.6 * fade)), when)
        place(buf, hoof(rng, amp * 0.62 * (0.4 + 0.6 * fade)), when + 0.13)


def pass_by(rng, seconds, cutoff, amp):
    n = int(seconds * SR)
    noise = rng.normal(0, 1, n)
    body = lowpass(noise, cutoff)
    t = np.linspace(-1, 1, n)
    env = np.exp(-((t / 0.55) ** 2))
    peak = np.max(np.abs(body)) + 1e-9
    return body / peak * env * amp


def street(rng, n, lo, hi, amount):
    noise = rng.normal(0, 1, n)
    band = lowpass(noise, hi) - lowpass(noise, lo)
    mod = lowpass(np.abs(rng.normal(0, 1, n)), 1.1)
    mod = 0.4 + 0.6 * (mod / (np.max(mod) + 1e-9))
    peak = np.max(np.abs(band)) + 1e-9
    return band / peak * mod * amount


def water(rng, n):
    bed = street(rng, n, 280, 1600, 0.1)
    for hit in np.arange(1.3, DUR - 1.6, 1.35):
        place(bed, pass_by(rng, 0.36, 1400, 0.09), hit + float(rng.uniform(-0.05, 0.05)))
    return bed


def seamless(x, fade_s=0.7):
    n = int(fade_s * SR)
    fade_in = np.linspace(0, 1, n)
    x = x.copy()
    x[:n] = x[:n] * fade_in + x[-n:] * (1 - fade_in)
    return x[:-n]


def finish(x):
    x = highpass(x, 90)
    x = seamless(x)
    rms = float(np.sqrt(np.mean(x ** 2)))
    x *= 0.09 / (rms + 1e-9)
    x = np.tanh(x * 1.3) / np.tanh(1.3)
    return np.clip(x, -1, 1)


def write_wav(path, x):
    pcm = np.clip(x * 32767, -32768, 32767).astype(np.int16)
    import wave

    with wave.open(str(path), 'w') as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(SR)
        handle.writeframes(pcm.tobytes())


def epoch_1885(n):
    rng = np.random.default_rng(1885)
    buf = street(rng, n, 280, 1400, 0.1)
    horse_pass(buf, rng, 2.8, 7.2, 0.34)
    horse_pass(buf, rng, 14.8, 6.0, 0.28)
    place(buf, tone(392, 2.6, 0.32, 1.35), 8.8)
    place(buf, tone(392, 2.3, 0.22, 1.45), 10.15)
    for when, f0 in ((1.8, 2200), (5.6, 1900), (12.4, 2500), (17.8, 2100)):
        place(buf, chirp(f0, f0 + 800, 0.18, 0.08), when)
    return buf


def epoch_1965(n):
    rng = np.random.default_rng(1965)
    buf = street(rng, n, 180, 900, 0.12)
    place(buf, pass_by(rng, 3.6, 780, 0.34), 2.4)
    place(buf, pass_by(rng, 3.1, 640, 0.26), 15.6)
    place(buf, tone(349, 0.5, 0.16, 3.4) + tone(440, 0.5, 0.12, 3.4), 8.2)
    place(buf, tone(880, 0.7, 0.18, 2.6), 11.6)
    place(buf, tone(1175, 0.75, 0.14, 2.5), 12.05)
    return buf


def epoch_2026(n):
    rng = np.random.default_rng(2026)
    buf = street(rng, n, 220, 800, 0.08)
    buf += water(rng, n)
    place(buf, pass_by(rng, 4.4, 560, 0.28), 13.0)
    place(buf, tone(1568, 0.22, 0.12, 7), 5.8)
    place(buf, tone(1760, 0.24, 0.09, 7), 6.02)
    for when in (3.6, 10.4, 18.4):
        place(buf, chirp(1700, 2400, 0.14, 0.06), when)
    return buf


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    n = int(DUR * SR)
    beds = {
        'ambience-1885.wav': epoch_1885(n),
        'ambience-1965.wav': epoch_1965(n),
        'ambience-2026.wav': epoch_2026(n),
    }
    for name, buf in beds.items():
        audio = finish(buf)
        path = OUT / name
        write_wav(path, audio)
        rms = float(np.sqrt(np.mean(audio ** 2)))
        peak = float(np.max(np.abs(audio)))
        print(f'{name} {path.stat().st_size / 1024:.0f} KB  rms {rms:.3f}  peak {peak:.3f}')


if __name__ == '__main__':
    main()
