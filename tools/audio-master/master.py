"""Local, sample-aligned loudness adjustment of the supplied Suno track.

Dependencies: Python 3 + NumPy, FFmpeg with libfdk_aac, FFprobe.
No source file is overwritten. All outputs go under .work/audio by default.
"""
from pathlib import Path
import argparse
import re
import json
import subprocess

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SR = 48000
SAMPLES = 12_994_560
LENGTH = SAMPLES / SR
# Time (seconds), linked L/R gain (dB). Raised-cosine ramps between anchors.
FADERS = [
    (0, 1.75), (48, 1.75), (69.12, 1.55), (108.5, 1.55),
    (134.68, 1.40), (151.0, 1.40), (177.05, 1.15),
    (202.9, 1.15), (216.06, 1.15), (229.06, .80), (LENGTH, .80),
]
TARGET = -1.10  # dBTP measured on the decoded AAC
ATTACK, RELEASE, HOLD = 9, 58, 1  # milliseconds


def cmd(*args, stdin=None):
    if isinstance(stdin, np.ndarray):
        stdin = stdin.tobytes()
    return subprocess.run([str(v) for v in args], input=stdin, stdout=subprocess.PIPE,
                          check=True).stdout


def ff(*args, stdin=None):
    return cmd('ffmpeg', '-hide_banner', '-nostats', '-v', 'error', '-y', *args, stdin=stdin)


def audio(path, rate=SR):
    data = ff('-i', path, '-map', '0:a:0', '-af', f'aresample={rate}',
              '-ac', '2', '-f', 'f32le', 'pipe:1')
    return np.frombuffer(data, dtype='<f4').reshape(-1, 2)


def peaks(x):
    # FFmpeg's 4x resampled signal is used only for sensing; the output
    # samples never pass through an up/down-sampling chain.
    high = ff('-f', 'f32le', '-ar', SR, '-ac', '2', '-i', 'pipe:0',
              '-af', f'aresample={SR*4}', '-f', 'f32le', 'pipe:1', stdin=x)
    z = np.frombuffer(high, dtype='<f4').reshape(-1, SR // 1000 * 4 * 2)
    return 20 * np.log10(np.maximum(1e-8, np.maximum(z.max(axis=1), -z.min(axis=1))))


def faders():
    t = np.arange(round(LENGTH*1000)) / 1000
    curve = np.zeros_like(t)
    for (ta, ga), (tb, gb) in zip(FADERS, FADERS[1:]):
        match = (ta <= t) & (t < tb)
        u = (t[match] - ta) / (tb-ta)
        curve[match] = ga + (gb-ga) * (.5 - .5*np.cos(u*np.pi))
    return curve


def gain_envelope(curve, measured, ceiling):
    # Compute the smallest local reduction around each above-ceiling peak.
    # Smooth pre-roll / hold / release avoids changing the stereo image,
    # attenuating an entire beat or smearing the leading edge.
    excess = measured + curve - ceiling
    reduction = np.zeros_like(curve)
    idx = np.arange(-ATTACK-HOLD, RELEASE+HOLD+1)
    attack = np.clip((-idx-HOLD) / ATTACK, 0, 1)
    release = np.clip((idx-HOLD) / RELEASE, 0, 1)
    shape = .5 + .5*np.cos(np.pi * (attack + release))
    for i in np.flatnonzero(excess > 0):
        j = i + idx
        ok = (j >= 0) & (j < len(curve))
        reduction[j[ok]] = np.maximum(reduction[j[ok]], excess[i]*shape[ok])
    total = curve - reduction
    interp = np.interp(np.arange(SAMPLES)/(SR/1000), np.arange(len(curve)), total)
    amp = np.exp(interp * (np.log(10)/20)).astype('f')
    return amp[:, None], {
        'ceiling_dbtp': float(ceiling),
        'largest_reduction_db': round(float(reduction.max()), 4),
        'time_reduced_over_0.1_db_pct': round(float((reduction > .1).mean()*100), 4),
        'time_reduced_over_0.5_db_pct': round(float((reduction > .5).mean()*100), 4),
        'peak_reduction_at_sec': float(np.argmax(reduction)/1000),
    }


def encode(b, c, data):
    ff('-f', 'f32le', '-ac', '2', '-ar', SR, '-i', 'pipe:0', '-c:a', 'pcm_f32le',
       b, stdin=data)
    # A container with an edit list preserves the FDK encoder priming info.
    ff('-i', b, '-map_metadata', '-1', '-c:a', 'libfdk_aac', '-profile:a', 'aac_low',
       '-b:a', '320k', '-afterburner', '1', '-ar', SR, '-ac', '2', '-movflags',
       '+faststart', '-use_editlist', '1', c)


def measure(path, out):
    run = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af',
                          'ebur128=peak=sample+true', '-f', 'null', '-'],
                         stderr=subprocess.PIPE, check=True, text=True)
    log = run.stderr
    (out / (path.name + '.log')).write_text(log)
    report = log.split('Summary:')[-1]
    lufs = float(re.search(r'\bI:\s*([\d.-]+)', report)[1])
    lra = float(re.search(r'\bLRA:\s*([\d.-]+)', report)[1])
    tp = float(re.search(r'True peak:\s+Peak:\s*([\d.-]+)', report)[1])
    signal = np.array([list(map(float, r)) for r in re.findall(
        r't:\s*([\d.]+)\s+TARGET:[^ ]+ LUFS\s+M:\s*([\d.-]+) S:\s*([\d.-]+)', log)])
    segments = {}
    for t1, t2 in [(3,60), (60,95), (95,134), (134,164), (164,203), (206,216),
                   (216,229), (229,248), (248,255), (255,LENGTH)]:
        vals = signal[(signal[:,0] >= t1) & (signal[:,0] < t2)]
        segments[f'{t1}-{t2}'] = round(float(np.median(vals[:,2])), 2)
    stream = json.loads(cmd('ffprobe', '-v', 'error', '-select_streams', 'a:0',
                            '-show_entries', 'stream=codec_name,sample_rate,channels,start_time,duration,duration_ts,bit_rate',
                            '-of', 'json', path))['streams'][0]
    return {
        'integrated_lufs': lufs, 'lra_lu': lra, 'true_peak_dbtp': tp,
        'max_400ms_lufs': float(signal[:,1].max()), 'max_3s_lufs': float(signal[:,2].max()),
        'median_3s_lufs': segments, 'stream': stream,
    }


def check_sync(a, c):
    checks = []
    for t in (0, 28, 102, 203, 237, 253, 269.4):
        i = round(t*SR)
        ref = a[i:i+SR,0].astype(float)
        test = c[i:i+SR,0].astype(float)
        n = 2**17
        cross = np.fft.irfft(np.fft.rfft(ref, n) * np.conj(np.fft.rfft(test, n)), n)
        k = int(np.argmax(cross))
        offset = (k + n//2) % n - n//2
        corr = round(float(np.corrcoef(ref, test)[0,1]), 6)
        checks.append({'t': t, 'offset_samples': offset, 'correlation_l': corr})
        if abs(offset) > 1 or corr < .95:
            raise ValueError(f'A/V sync not confirmed at {t} s, lag {offset}, correlation {corr}')
    return checks


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('source', type=Path, nargs='?', default=ROOT/'public/audio/source.mp3')
    ap.add_argument('--out', type=Path, default=ROOT/'.work/audio')
    args = ap.parse_args()
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    a, b, c = (out/z for z in ('A-original.wav', 'B-master.wav', 'B-master.m4a'))
    assert args.source.resolve() not in (a, b, c)
    x = audio(args.source)
    if len(x) != SAMPLES:
        raise ValueError(f'This gain curve requires {SAMPLES} stereo samples at {SR} Hz.')
    ff('-f', 'f32le', '-ac', '2', '-ar', SR, '-i', 'pipe:0', '-c:a', 'pcm_f32le', a, stdin=x)
    high = peaks(x)
    curve = faders()
    ceiling = -1.52
    for iteration in range(6):
        amp, env = gain_envelope(curve, high, ceiling)
        encode(b, c, x*amp)
        decoded = audio(c)
        if not SAMPLES <= len(decoded) < SAMPLES + 1024:
            raise ValueError(f'Unexpected AAC duration {len(decoded)}')
        actual = float(peaks(decoded[:SAMPLES]).max())
        print('Attempt', iteration+1, 'ceiling', ceiling, 'AAC true peak', actual, flush=True)
        if actual <= TARGET:
            break
        ceiling = round(ceiling - max(.1, actual - TARGET + .06), 2)
    else:
        raise ValueError('AAC exceeded target after 6 iterations')
    records = {path.name:measure(path, out) for path in (a,b,c)}
    records['envelope'] = env
    records['fader_seconds_db'] = FADERS
    records['sync'] = check_sync(x, decoded)
    records['aac_4x_max_dbtp'] = round(actual, 4)
    for path in (a,b,c):
        stream = records[path.name]['stream']
        assert int(stream['sample_rate']) == SR and int(stream['channels']) == 2
        assert int(stream['duration_ts']) == SAMPLES, stream
    assert records[c.name]['true_peak_dbtp'] <= -1
    assert records[b.name]['true_peak_dbtp'] <= -1
    assert abs(records[b.name]['lra_lu'] - records[a.name]['lra_lu']) <= 1.25
    (out/'measurements.json').write_text(json.dumps(records, indent=2) + '\n')
    print(json.dumps(records, indent=2))


if __name__ == '__main__':
    main()
