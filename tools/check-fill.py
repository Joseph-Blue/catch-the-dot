"""Check the seven drum cuts in the encoded movies, independently of the camera."""
import json
from pathlib import Path
import subprocess

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'src' / 'data'
FPS = json.loads((DATA / 'film.json').read_text(encoding='utf-8'))['fps']
beats = json.loads((DATA / 'beat.json').read_text(encoding='utf-8'))['beats']
# Mid-band attacks measured from the original 48 kHz master. The last
# two are under the vocal. The kick track alone misses this fill.
onsets = np.array([188.4348, 188.6378, 188.8420, 189.0447, 189.2474, 189.4535, 189.6553])
cuts = np.rint(np.interp(np.arange(460, 463.1, .5), np.arange(len(beats)), beats) * FPS).astype(int)
first = cuts[0] - round(.12 * FPS)
count = cuts[-1] - first + round(.33 * FPS)


def check(movie):
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-nostdin', '-ss', f'{first/FPS:.6f}', '-i', movie,
        '-frames:v', str(count), '-vf', 'scale=480:270:flags=area',
        '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1',
    ])
    frames = np.frombuffer(raw, np.uint8).reshape(count, 270, 480, 3).astype(np.int16)
    motion = np.abs(np.diff(frames, axis=0)).mean((1, 2, 3))
    detected = first + 1 + np.flatnonzero(motion > 24)
    np.testing.assert_array_equal(detected, cuts)
    errors = np.abs(detected / FPS - onsets)
    assert errors.max() < .010, errors

    # Keep sunset glows and captions out of the red lacquer measurement.
    r, g, b = frames[:, 40:225, 64:416].transpose(3, 0, 1, 2)
    red = (r > 128) & (r > 1.8*g) & (r > 2.4*b)
    area = red.sum((1, 2))
    ratios = area[cuts-first] / area[cuts-first-1]
    assert (ratios[:4] > 1.4).all() and (ratios[4:] < .7).all(), ratios
    centres = [(np.where(red[i-first])[1].mean()+64) / 480 for i in cuts]
    assert np.max(np.abs(np.array(centres) - .5)) < .025, centres
    print(movie.name, detected.tolist(), 'max onset error', round(1000*errors.max(), 2), 'ms')


if __name__ == '__main__':
    for name in ['MV', '无字幕']:
        check(ROOT / 'out' / f'稳稳地接住你 - {name}.mp4')
