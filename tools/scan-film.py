#!/usr/bin/env python3
"""Check a master or render segment at the project's native frame rate.

python3 tools/scan-film.py segment.mkv --start-frame 6904 --expect 1177
python3 tools/scan-film.py .work/master --start-frame 898 --expect 788
python3 tools/scan-film.py 'out/稳稳地接住你 - MV.mp4' --final --report .work/scan/final.json

Indices are zero-based, inclusive Remotion frame numbers. --start-frame maps
the first frame of a segment onto the song, it does not seek within the file.
Exit 1 for hard failures (or review flags with --strict), 2 for a scan error.
"""
from argparse import ArgumentParser, RawDescriptionHelpFormatter
from fractions import Fraction
import json
from pathlib import Path
import subprocess as sp
import sys
import tempfile

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
FPS = json.loads((ROOT / 'src/data/film.json').read_text())['fps']
W, H = 96, 54
DURATION = json.loads((ROOT / 'src/data/features.json').read_text())['duration']
TOTAL = round(FPS * DURATION)
FADE_FRAMES = round(.26 * FPS)


def probe(path):
    fields = ('stream=codec_type,codec_name,width,height,pix_fmt,color_space,color_range,'
              'color_transfer,color_primaries,r_frame_rate,avg_frame_rate,time_base,'
              'start_time,duration,duration_ts,nb_frames,sample_rate,channels:format=start_time,duration')
    data = sp.check_output(['ffprobe', '-v', 'error', '-show_entries', fields, '-of', 'json', path])
    metadata = json.loads(data)
    streams = metadata['streams']
    v = next((s for s in streams if s['codec_type'] == 'video'), None)
    if v is None:
        raise ValueError('No video stream')
    return v, [s for s in streams if s['codec_type'] == 'audio'], metadata.get('format', {})


def measurements(path, first, expected):
    # image2 reads ahead even with -frames:v. Bound partial takes to their own
    # directory when later takes exist after a gap in the render queue.
    if path.is_dir() and expected:
        with tempfile.TemporaryDirectory() as links:
            base=Path(links)
            for frame in range(first,first+expected):
                file=next((f for ext in ('jpeg','jpg','png')
                           if (f:=path/f'element-{frame:05d}.{ext}').is_file()),None)
                if file is None:
                    raise ValueError(f'Missing frame {frame} in {path}')
                (base/file.name).symlink_to(file.resolve())
            return decode_samples(base,first,expected)
    return decode_samples(path,first,expected)


def decode_samples(path, first, expected):
    # Scale every decoded picture in display order. No time resampling or CFR repair.
    cmd = ['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-threads', '8']
    if path.is_dir():
        ext = next((x for x in ('jpeg', 'jpg', 'png') if (path / f'element-{first:05d}.{x}').is_file()), None)
        if not ext:
            raise ValueError(f'Missing first frame {first} in {path}')
        if ext != 'png':
            cmd.extend(['-lowres', '2'])
        cmd.extend(['-framerate', str(FPS), '-start_number', str(first), '-start_number_range',
                    '1', '-i', path / f'element-%05d.{ext}', '-frames:v', str(expected)])
    else:
        cmd.extend(['-i', path])
    cmd += ['-map', '0:v:0', '-filter_threads', '2', '-vf',
           f'scale={W}:{H}:flags=area', '-pix_fmt', 'rgb24', '-fps_mode', 'passthrough',
           '-f', 'rawvideo', 'pipe:1']
    samples = []
    tail = None
    stride = W * H * 3
    with sp.Popen(cmd, stdout=sp.PIPE) as proc:
        while data := proc.stdout.read(32 * stride):
            if len(data) % stride:
                raise ValueError('Partial frame from FFmpeg')
            rgb = np.frombuffer(data, np.uint8).reshape(-1, W * H, 3).astype(np.float32)
            if tail is None:
                tail = np.repeat(rgb[:1], 10, axis=0)
            joined = np.concatenate((tail, rgb))
            tail = joined[-10:].copy()
            # d2 compares the two sides of a one-frame glitch. d10 helps tell
            # slow, continuous motion apart from a frozen shot with codec noise.
            d1, d2, d10 = [np.abs(rgb - joined[10-i:-i]).mean(axis=(1, 2)) for i in (1, 2, 10)]
            r, g, b = np.moveaxis(rgb, 2, 0)
            y = r*.2126 + g*.7152 + b*.0722
            chroma = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
            samples.append(np.column_stack((
                y.mean(1), y.std(1), (y < 10).mean(1), d1, d2, d10,
                r.mean(1), g.mean(1), b.mean(1), chroma.mean(1))))
        if proc.wait():
            raise ValueError(f'FFmpeg decoder exited with status {proc.returncode}')
    if not samples:
        raise ValueError('No frames decoded')
    return np.concatenate(samples).T


def runs(mask):
    edges = np.flatnonzero(np.diff(np.r_[False, mask, False]))
    for a, b in edges.reshape(-1, 2):
        yield int(a), int(b - 1)


def rounded(x):
    return round(float(x), 3)


def analyse(data, first):
    y, std, dark, d, d2, d10, r, g, b, chroma = data
    n = len(y)
    events = []
    # Suppress only a contiguous, darkening tail ending at the known last frame.
    # An isolated flash to black, even during the fade, remains a failure.
    tail = np.zeros(n, dtype=bool)
    if first + n == TOTAL and n > FADE_FRAMES and y[-1] < 10:
        for i in range(n - 1, n - FADE_FRAMES - 1, -1):
            if y[i] > 30 or (i and (y[i] > y[i-1]+1 or y[i-1]-y[i] > 10)):
                break
            tail[i] = True

    def add(kind, start, end, **detail):
        events.append(dict(kind=kind, first=first+start, last=first+end,
                           time=round((first+start)/FPS, 3), end=round((first+end)/FPS, 3),
                           **detail))

    black = ((dark >= .978) | ((y < 8) & (std < 6))) & ~tail
    for i, j in runs(black):
        add('black', i, j, max_y=rounded(y[i:j+1].max()))
    # Detect missing WebGL behind surviving subtitles, too.
    for i, j in runs((dark > .69) & (y < 55) & ~black & ~tail):
        add('dark_background', i, j, dark_ratio=rounded(dark[i:j+1].max()))

    # Cut A→B keeps B. A→X→A instead has two large jumps and a small skip distance.
    floor = np.minimum(d[1:-1], d[2:])
    bounce = (floor > 19) & (d2[2:] < .43*floor)
    # Bright or blank frame exactly on a cut can fail the skip test.
    pulse = np.minimum(y[1:-1]-y[:-2], y[1:-1]-y[2:]) > 65
    dip = np.minimum(y[:-2]-y[1:-1], y[2:]-y[1:-1]) > 65
    for i in np.flatnonzero((bounce | pulse | dip) & ~black[1:-1]) + 1:
        i = int(i)
        add('flash', i, i, before=rounded(d[i]), after=rounded(d[i+1]),
            across=rounded(d2[i+1]), mean_y=rounded(y[i]))

    # Repeat reports name the duplicated frame(s), not the valid original.
    # Motion must break sharply on both sides, avoiding stills and quiet shots.
    for i, j in runs((d < .75) & ~black & ~tail & (np.arange(n) > 0)):
        if j-i >= 9:
            if np.median(d10[i+9:j+1]) < 1.2:
                add('freeze', i-1, j, mean_delta=rounded(d[i:j+1].mean()))
        elif i > 1 and j+1 < n:
            rate = min(d[i-1], d[j+1])
            if rate > max(2.8, 8*d[i:j+1].max()):
                add('repeat', i, j, delta=rounded(d[i:j+1].max()), surrounding=rounded(rate))

    # Flat red and ivory bridge shots are intentional. Include their RGB and
    # durations in the report for colour QC, without treating them as failures.
    flat = []
    for i, j in runs((std < 3) & ~black & ~tail):
        flat.append(dict(first=first+i, last=first+j, time=round((first+i)/FPS, 3),
                         rgb=[rounded(x[i:j+1].mean()) for x in (r, g, b)]))
    summary = dict(fps=FPS, frames=n, first=first, last=first+n-1, seconds=n/FPS,
                   y_min_median_max=[rounded(q) for q in np.percentile(y, [0, 50, 100])],
                   mean_rgb=[rounded(x.mean()) for x in (r, g, b)],
                   mean_chroma=rounded(chroma.mean()), mean_motion=rounded(d.mean()),
                   fade_tail_frames=int(tail.sum()), flat_runs=len(flat))
    return summary, sorted(events, key=lambda x: x['first']), flat


def final_checks(path, video, audio, container, errors, summary):
    for k, target in {'codec_name':'h264', 'pix_fmt':'yuv420p', 'color_space':'bt709', 'color_range':'tv',
                      'color_transfer':'bt709', 'color_primaries':'bt709'}.items():
        if video.get(k) != target:
            errors.append(f'Expected {k} {target}, got {video.get(k)}')
    if (video['width'], video['height']) not in ((1920, 1080), (3840, 2160)):
        errors.append('Expected a 1080p or 2160p master')
    if (Fraction(video['time_base']) != Fraction(1, FPS * 1000)
            or video.get('duration_ts') != TOTAL * 1000):
        errors.append(f'Expected {TOTAL * 1000} ticks at video timescale {FPS * 1000}')
    if len(audio) != 1 or any(audio[0].get(k) != val for k, val in
                              [('codec_name', 'aac'), ('channels', 2), ('sample_rate', '48000')]):
        errors.append('Expected one 48 kHz stereo AAC stream')
    else:
        # Same ADTS muxer and framing for both inputs, no audio re-encode.
        def aac(file):
            return sp.check_output(['ffmpeg', '-v', 'error', '-xerror', '-i', file, '-map',
                                    '0:a:0', '-c:a', 'copy', '-f', 'adts', 'pipe:1'])
        same = aac(path) == aac(ROOT / 'public/audio/master.m4a')
        summary['master_aac_identical'] = same
        summary['audio_seconds'] = float(audio[0].get('duration', 0))
        if not same:
            errors.append('AAC bitstream differs from public/audio/master.m4a')
    # The music ends a fraction of a frame after the last whole video frame.
    # Keep the entire mastered track and test each timeline independently.
    summary['container_seconds'] = float(container.get('duration', 0))
    for s in [video, *audio, container]:
        kind = s.get('codec_type', 'container')
        target = {'video': TOTAL/FPS, 'audio': DURATION, 'container': max(TOTAL/FPS, DURATION)}[kind]
        if abs(float(s.get('start_time', -1))) > .001 or abs(float(s.get('duration', 0))-target) > .001:
            errors.append(f"{kind} start or duration outside 1 ms tolerance")
    raw = sp.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0',
                           '-show_entries', 'packet=pts', '-of', 'csv=p=0', path])
    pts = sorted(int(x.split(b',')[0]) for x in raw.splitlines() if x.strip())
    tick = Fraction(video['time_base']) * FPS
    bad = [i for i, p in enumerate(pts) if p*tick != i]
    summary['off_grid_pts'] = len(bad)
    if len(pts) != TOTAL or bad:
        errors.append(f'Video PTS count {len(pts)}, first off-grid indices {bad[:10]}')


def main():
    parser = ArgumentParser(description=__doc__, formatter_class=RawDescriptionHelpFormatter)
    parser.add_argument('video', type=Path)
    parser.add_argument('--start-frame', type=int, default=0, help='Absolute index of first frame')
    parser.add_argument('--expect', type=int, help='Expected number of decoded frames')
    parser.add_argument('--final', action='store_true', help='Verify final H.264, PTS and master AAC')
    parser.add_argument('--strict', action='store_true', help='Fail on review flags too')
    parser.add_argument('--report', type=Path, help='Save detailed JSON')
    args = parser.parse_args()
    if args.start_frame < 0 or (args.final and (args.start_frame or args.expect not in (None, TOTAL))):
        parser.error('Bad segment range or incompatible --final options')
    if args.report and args.report.resolve() == args.video.resolve():
        parser.error('Report and video must be different files')
    expected = TOTAL if args.final else args.expect
    if args.video.is_dir():
        if args.final or not expected or expected < 0:
            parser.error('Frame directories require --expect and cannot use --final')
        video, audio, container = dict(codec_name='sequence', avg_frame_rate=str(FPS)), [], {}
    else:
        video, audio, container = probe(args.video)
    summary, events, flat = analyse(measurements(args.video, args.start_frame, expected), args.start_frame)
    errors = []
    for name, value in [('expected', expected), ('container', video.get('nb_frames'))]:
        if value is not None and int(value) != summary['frames']:
            errors.append(f"{name} {value} frames, decoded {summary['frames']}")
    if video['avg_frame_rate'] in ('0/0', '0/1'):
        if args.final:
            errors.append('Missing final video frame rate')
    elif Fraction(video['avg_frame_rate']) != FPS:
        errors.append(f"Expected {FPS} fps, got {video['avg_frame_rate']}")
    if args.final:
        final_checks(args.video, video, audio, container, errors, summary)
    counts = {key:sum(e['kind'] == key for e in events)
              for key in ('black', 'dark_background', 'flash', 'repeat', 'freeze')}
    if counts['black']:
        errors.append(f"{counts['black']} black interval(s) outside tail fade")
    result = dict(file=str(args.video), video=video, audio=audio, summary=summary,
                  counts=counts, errors=errors, events=events, flat=flat)
    print(args.video, json.dumps(summary), json.dumps(counts))
    for event in events:
        print(f"{event['kind']:16s} {event['first']:5d}–{event['last']:5d} "
              f"{event['time']:7.3f}–{event['end']:7.3f}s",
              ' '.join(f'{k}={v}' for k,v in list(event.items())[5:]))
    for err in errors:
        print('ERROR', err, file=sys.stderr)
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
    return int(bool(errors or (args.strict and events)))


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (ValueError, OSError, sp.CalledProcessError) as exc:
        print('Scan failed:', exc, file=sys.stderr)
        sys.exit(2)
