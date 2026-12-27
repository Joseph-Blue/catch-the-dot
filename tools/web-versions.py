"""Build the web player's H.264 files in out/media. The 1080p60 high files
are the original masters and are served directly as /film.mp4 and /clean.mp4.

python3 tools/web-versions.py [--out PATH] [--encoder auto|nvenc|cpu]
python3 tools/web-versions.py --source film --height 720 --fps 30 --quality lite
python3 tools/web-versions.py --check
"""
import argparse
import concurrent.futures as cf
import json
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path
from time import monotonic


ROOT = Path(__file__).resolve().parents[1]
SOURCES = {'film': '稳稳地接住你 - MV.mp4', 'clean': '稳稳地接住你 - 无字幕.mp4'}
TIMESCALE = 60000
# Peak video rates in kbit/s. Constrain busy cuts while letting simple shots
# (and the final hold) use substantially less than the peak.
RATES = {
    1080: {(60, 'lite'): 6800, (30, 'high'): 15000, (30, 'lite'): 4500},
    720:  {(60, 'high'): 10000, (60, 'lite'): 3500, (30, 'high'): 7000, (30, 'lite'): 2300},
    540:  {(60, 'high'): 5800, (60, 'lite'): 2450, (30, 'high'): 3900, (30, 'lite'): 1550},
}


def source_stamp(path):
    stat = path.stat()
    return f'{stat.st_size:x}-{stat.st_mtime_ns:x}'


def check_mp4(path):
    # A truncated faststart MP4 can still report every frame in its moov
    # header. Walk the outer box sizes without reading the video payload.
    size = path.stat().st_size
    boxes = []
    with path.open('rb') as f:
        while f.tell() < size:
            start = f.tell()
            length = int.from_bytes(f.read(4), 'big')
            boxes.append(f.read(4))
            if length == 1:
                length = int.from_bytes(f.read(8), 'big')
            if length < max(8, f.tell() - start) or start + length > size:
                raise ValueError(f'{path}: invalid MP4 box at {start}')
            f.seek(start + length)
    if not (b'moov' in boxes and b'mdat' in boxes and boxes.index(b'moov') < boxes.index(b'mdat')):
        raise ValueError(f'{path}: missing faststart MP4 data')


def validate(path, height, fps, args, comment=None, audio=None):
    check_mp4(path)
    meta = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path]))
    v, a = meta['streams']
    expected = dict(codec_name='h264', width=height * 16 // 9, height=height, pix_fmt='yuv420p',
                    color_space='bt709', color_primaries='bt709', color_transfer='bt709',
                    color_range='tv', start_pts=0, time_base=f'1/{TIMESCALE}',
                    avg_frame_rate=f'{fps}/1', r_frame_rate=f'{fps}/1',
                    nb_frames=str(args.duration * fps), duration_ts=args.duration * TIMESCALE)
    sound = dict(codec_name='aac', sample_rate='48000', channels=2, start_pts=0,
                 time_base='1/48000', duration_ts=args.audio_duration * 48000)
    if audio:
        sound.update(nb_frames=audio['nb_frames'], bit_rate=audio['bit_rate'])
    for actual, target in ((v, expected), (a, sound)):
        for key, value in target.items():
            if actual.get(key) != value:
                raise ValueError(f'{path}: {key} is {actual.get(key)}, expected {value}')
    if comment and meta['format']['tags'].get('comment') != comment:
        raise ValueError(f'{path}: outdated web version')
    return a


def encode(source, height, variants, temp, gpu):
    # One decode and resize per resolution. Retain CUDA frames for all
    # encoders. A dedicated surface also frees the original 1080p NVDEC pool.
    cmd = ['ffmpeg', '-nostdin', '-hide_banner', '-v', 'error', '-xerror', '-y']
    if gpu:
        cmd += ['-hwaccel', 'cuda', '-hwaccel_output_format', 'cuda']
        scale = f'scale_cuda=-2:{height}:interp_algo=lanczos:passthrough=0'
    else:
        cmd += ['-threads', '3']
        scale = f'scale=-2:{height}:flags=lanczos+accurate_rnd'
    branches = ''.join(f'[b{i}]' for i in range(len(variants)))
    graph = [f'[0:v:0]{scale},split={len(variants)}{branches}']
    for i, (fps, *_rest) in enumerate(variants):
        graph.append(f'[b{i}]fps={fps}[v{i}]')
    cmd += ['-i', source, '-filter_complex_threads', '3', '-filter_complex', ';'.join(graph)]
    for i, (fps, quality, rate, path, comment) in enumerate(variants):
        cq = '17' if quality == 'high' else '24'
        cmd += ['-map', f'[v{i}]', '-map', '0:a:0', '-c:a', 'copy']
        if gpu:
            cmd += ['-c:v', 'h264_nvenc', '-preset', 'p4', '-tune', 'hq', '-rc', 'vbr',
                    '-cq', cq, '-b:v', '0', '-bf', '3', '-b_ref_mode', 'middle']
        else:
            cmd += ['-c:v', 'libx264', '-preset', 'veryfast', '-threads:v', '3',
                    '-pix_fmt', 'yuv420p', '-crf', cq]
        cmd += ['-profile:v', 'high', '-g', str(2 * fps), '-maxrate', f'{rate}k',
                '-bufsize', f'{2 * rate}k', '-color_range', 'tv', '-colorspace', 'bt709',
                '-color_trc', 'bt709', '-color_primaries', 'bt709', '-metadata', f'comment={comment}',
                '-video_track_timescale', str(TIMESCALE), '-movie_timescale', str(TIMESCALE),
                '-movflags', '+faststart', temp / path.name]
    subprocess.run(cmd, check=True)


def process(args, name, height, rates, stamp, audio):
    source = args.out / SOURCES[name]
    media = args.out / 'media'
    label = f'{name} {height}p'
    todo = []
    for (fps, quality), rate in rates.items():
        path = media / f'{name}-{height}-{fps}-{quality}.mp4'
        if len(rates) == 1:
            label = str(path)
        comment = f'Catch the Dot / {path.stem} / v1-{rate}-{stamp}'
        if not args.force:
            try:
                validate(path, height, fps, args, comment, audio)
                continue
            except (OSError, ValueError, KeyError, subprocess.CalledProcessError):
                if args.check:
                    raise
        todo.append((fps, quality, rate, path, comment))
    if not todo:
        print(f'{label}: verified', flush=True)
        return 0
    start = monotonic()
    files = '1 file' if len(todo) == 1 else f'{len(todo)} files'
    print(f'{label}: encoding {files}', flush=True)
    with tempfile.TemporaryDirectory(prefix='.encode-', dir=media) as directory:
        temp = Path(directory)
        try:
            encode(source, height, todo, temp, args.encoder != 'cpu')
        except subprocess.CalledProcessError:
            if args.encoder != 'auto':
                raise
            print(f'{label}: NVENC failed, retrying with libx264', file=sys.stderr, flush=True)
            encode(source, height, todo, temp, False)
        for fps, _, _, path, comment in todo:
            validate(temp / path.name, height, fps, args, comment, audio)
        if stamp != source_stamp(source):
            raise ValueError(f'{source} changed during encoding')
        for _, _, _, path, _ in todo:
            (temp / path.name).replace(path)
    print(f'{label}: saved {files} in {monotonic() - start:.1f}s', flush=True)
    return len(todo)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--out', type=Path, default=ROOT / 'out', help='Directory containing the two masters')
    parser.add_argument('--source', choices=SOURCES, help='Limit to one master')
    parser.add_argument('--height', type=int, choices=RATES, help='Limit to one resolution')
    parser.add_argument('--fps', type=int, choices=[30, 60], help='Limit to one frame rate')
    parser.add_argument('--quality', choices=['high', 'lite'], help='Limit to one quality preset')
    parser.add_argument('--encoder', choices=['auto', 'nvenc', 'cpu'], default='auto')
    parser.add_argument('--jobs', type=int, choices=[1, 2], default=2, help='Parallel groups of up to four encoders')
    parser.add_argument('--duration', type=Fraction, default=Fraction(273), help='Expected video seconds')
    parser.add_argument('--audio-duration', type=Fraction, default=Fraction('270.72'), help='Expected AAC seconds')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true', help='Verify only, fail on missing or stale files')
    mode.add_argument('--force', action='store_true', help='Re-encode even valid files')
    args = parser.parse_args()
    if args.duration <= 0 or (args.duration * 30) % 1 or args.audio_duration <= 0:
        parser.error('Video duration must be a positive multiple of 1/30s and audio duration must be positive')
    start = monotonic()
    masters = {}
    for name in ([args.source] if args.source else SOURCES):
        source = args.out / SOURCES[name]
        masters[name] = (source_stamp(source), validate(source, 1080, 60, args))
    if (args.height, args.fps, args.quality) == (1080, 60, 'high'):
        for name in masters:
            print(f'1080p60 high: use the original master {args.out / SOURCES[name]}')
        print(f'{len(masters)} verified, 0 encoded in {monotonic() - start:.1f}s')
        return
    groups = {}
    for height in ([args.height] if args.height else RATES):
        rates = {(fps, quality): rate for (fps, quality), rate in RATES[height].items()
                 if args.fps in (None, fps) and args.quality in (None, quality)}
        if rates:
            groups[height] = rates
    if not args.check:
        (args.out / 'media').mkdir(exist_ok=True)
    with cf.ThreadPoolExecutor(args.jobs) as workers:
        results = [workers.submit(process, args, name, height, rates, stamp, audio)
                   for height, rates in groups.items() for name, (stamp, audio) in masters.items()]
        written = sum(f.result() for f in results)
    count = len(masters) * sum(len(rates) for rates in groups.values())
    print(f'{count} verified, {written} encoded in {monotonic() - start:.1f}s')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(f'web-versions: {exc}')
    except subprocess.CalledProcessError as exc:
        sys.exit(f'web-versions: {exc.cmd[0]} exited with status {exc.returncode}')
