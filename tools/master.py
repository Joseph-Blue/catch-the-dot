"""Encode independent cuts, concatenate video and mux the original mastered AAC once.
python3 tools/master.py encode [startFrame ...]
python3 tools/master.py mux
python3 tools/scan-film.py .work/review.mp4 --final --report .work/scan/final.json

ID=Clean node tools/take.mjs 0-13536
python3 tools/master.py encode --clean [startFrame ...]
python3 tools/master.py mux --clean
"""
import argparse, concurrent.futures as cf, subprocess, tempfile
from pathlib import Path
from fractions import Fraction
from json import loads
from time import monotonic

ROOT=Path(__file__).resolve().parents[1]
WORK=ROOT/'.work'
CUTS=[0,749,1405,2062,2472,3313,4195,4769,5753,6734,7387,8202,9016,10154,10802,11454,11941,12395,12755,13325,13536]
parts=dict(zip(CUTS,CUTS[1:]))
frames=WORK/'master'
segments=WORK/'segments'
review=WORK/'review.mp4'
fps=50

def validate(path, count):
    meta=loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_streams','-of','json',path]))['streams'][0]
    if int(meta['nb_frames'])!=count or Fraction(meta['avg_frame_rate'])!=fps or abs(float(meta['duration'])-count/fps)>.0001:
        raise RuntimeError(f'Unexpected timing in {path}')
    if (meta['width'],meta['height'],meta['pix_fmt'],meta['color_space'])!=(1920,1080,'yuv420p','bt709'):
        raise RuntimeError(f'Unexpected format in {path}')

def encode(first):
    last=parts[first]
    count=last-first
    then=monotonic()
    print(f'Starting {first}–{last-1}',flush=True)
    # Use a bounded sequence so image2 cannot read ahead into another take.
    with tempfile.TemporaryDirectory(dir=segments) as d:
        root=Path(d)
        for j in range(count):
            src=frames/f'element-{first+j:05}.jpeg'
            if not src.is_file():raise FileNotFoundError(src)
            (root/f'{j:05}.jpeg').symlink_to(src)
        output=root/'segment.mp4'
        vf='scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_inp+full_chroma_int,format=yuv420p'
        subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-xerror','-threads','2','-framerate','50',
                         '-i',root/'%05d.jpeg','-filter_threads','2','-vf',vf,'-c:v','libx264','-threads','5','-preset','fast',
                         '-crf','16','-g','100','-profile:v','high','-pix_fmt','yuv420p','-color_range','tv',
                         '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
                         '-x264-params','colorprim=bt709:transfer=bt709:colormatrix=bt709',
                         '-video_track_timescale','50000','-an',output],check=True)
        validate(output,count)
        output.replace(segments/f'{first}.mp4')
    print(f'Encoded {first}–{last-1} in {monotonic()-then:.1f}s',flush=True)

def mux():
    file=segments/'video.ffconcat'
    lines=['ffconcat version 1.0']
    for first,last in parts.items():
        validate(segments/f'{first}.mp4',last-first)
        lines.extend([f'file {first}.mp4',f'duration {(last-first)/fps:.3f}'])
    file.write_text('\n'.join(lines)+'\n')
    output=review
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','warning','-nostdin','-y','-xerror',
        '-f','concat','-safe','1','-i',file,'-i',ROOT/'public/audio/master.m4a','-map','0:v:0','-map','1:a:0',
        '-c','copy','-metadata','title=稳稳地接住你','-metadata:s:a:0','language=zho',
        '-video_track_timescale','50000','-movflags','+faststart',output],check=True)
    validate(output,CUTS[-1])
    print(output)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('action',choices=['encode','mux'])
    p.add_argument('cuts',nargs='*',type=int)
    p.add_argument('--jobs',type=int,default=4)
    p.add_argument('--clean',action='store_true',help='Use master-clean, segments-clean and review-clean.mp4')
    args=p.parse_intermixed_args()
    if args.clean:
        frames=WORK/'master-clean'
        segments=WORK/'segments-clean'
        review=WORK/'review-clean.mp4'
    segments.mkdir(parents=True,exist_ok=True)
    if args.action=='encode':
        with cf.ThreadPoolExecutor(args.jobs) as pool:
            list(pool.map(encode,args.cuts or list(parts)))
    else:mux()
