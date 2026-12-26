"""Rebuild the 4/4 grid for 0ece8735.mp3 with FFmpeg and NumPy."""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'public/audio/source.mp3'
DEST = ROOT / 'src/data/beat.json'
wave = np.frombuffer(subprocess.check_output([
    'ffmpeg', '-v', 'error', '-i', str(SOURCE),
    '-f', 'f32le', '-ac', '1', '-ar', '16000', 'pipe:1'
]), np.float32)
assert abs(len(wave) / 16000 - 270.72) < .02, 'This tempo curve is for the supplied 4:30.72 recording.'

# Spectral flux per band, 2 ms hop, 50 ms Hann window. Retain the previous
# spectrum at block boundaries so transients don't disappear near a splice.
frames = np.lib.stride_tricks.sliding_window_view(wave, 800)[::32]
window = np.hanning(800).astype('f')
bands = []
previous = None
for i in range(0, len(frames), 8000):
    spectrum = np.log1p(2 * abs(np.fft.rfft(frames[i:i+8000] * window)))
    if previous is None:
        previous = spectrum[:1]
    delta = np.maximum(0, np.diff(spectrum, axis=0, prepend=previous))
    previous = spectrum[-1:]
    bands.append(np.array([delta[:, a:b].mean(axis=1) for a, b in [(0,6), (6,60), (200,400)]]))
onsets = np.concatenate(bands, axis=1)
flux = np.convolve(np.array([.15, .45, .4]) @ (onsets / onsets.std(axis=1, keepdims=True)),
                   np.hanning(11), mode='same')
ts = np.arange(len(flux)) * .002 + .025

# Approximate periods at manually inspected time points. Find the nearest
# high-flux eighth-note pattern for each measure, allowing slow drift.
times = [0,4,12,90,110,125,136,150,162,176,223,260,270]
periods = [.405,.41,.4102,.4102,.4099,.4086,.4078,.4074,.4072,.4067,.4066,.407,.4072]
anchor = .002
bars = []
for bar in range(167):
    period = np.interp(anchor, times, periods)
    candidates = anchor + np.arange(-55, 56) * .001
    strengths = np.array([np.interp(candidates + k * period / 2, ts, flux, right=0)
                          for k in range(8)]).mean(axis=0)
    q = candidates[np.argmax(strengths * np.exp(-np.square(candidates - anchor) / (.03**2)))] if bar < 166 else anchor
    # The downbeat is the second eighth in the pattern. The centre of a
    # flux maximum here leads the drum attack by about 9 ms.
    bars.append(q + period / 2 + .009)
    anchor += period * 4 + .63 * (q - anchor)

# No pulse in the close-miked piano passage and long vocal release. Bridge
# these with a smooth clock between the surrounding audible hits.
for first, last in ((124,132),(152,155)):
    bars[first:last+1] = np.linspace(bars[first], bars[last], last-first+1)
beats = np.interp(np.arange(0, len(bars) - 1, .25), np.arange(len(bars)), bars)
beats = np.round(beats[beats < len(wave) / 16000], 4).tolist()
assert len(beats) == 663 and np.all((np.diff(beats) > .4) & (np.diff(beats) < .416))
data = {
    'bpm': round(60 * (len(beats)-1)/(beats[-1]-beats[0]), 4),
    'offset': beats[0],
    'beats': beats,
    'bars': beats[::4],
}
DEST.parent.mkdir(parents=True, exist_ok=True)
DEST.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f"{len(beats)} beats, mean {data['bpm']} BPM. First beat at {beats[0]} s.")
