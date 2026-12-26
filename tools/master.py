"""Encode independent cuts, concatenate video and mux the original mastered AAC once.
python3 tools/master.py encode [startFrame ...]
python3 tools/master.py mux
python3 tools/scan-film.py .work/review.mp4 --final --report .work/scan/final.json

ID=Clean node tools/take.mjs 0-16380
python3 tools/master.py encode --clean [startFrame ...]
python3 tools/master.py mux --clean
"""
import argparse, concurrent.futures as cf, os, shutil, subprocess, sys, tempfile
from pathlib import Path
from fractions import Fraction
from json import loads
from math import ceil
from time import monotonic

ROOT=Path(__file__).resolve().parents[1]
WORK=ROOT/'.work'
data=ROOT/'src/data'
film=loads((data/'film.json').read_text(encoding='utf-8'))
fps=film['fps']
timescale=fps*1000
duration=loads((data/'features.json').read_text(encoding='utf-8'))['duration']
beats=loads((data/'beat.json').read_text(encoding='utf-8'))['beats']
# Cut on the first frame of each cue. The boat catch and return flight
# have their own time marks between beats in sets/afterglow.
cues=[beats[i] for i in (36,68,100,120,161,204,232,280,328,360,400,440,496)]
cues.extend((216.03,beats[560],beats[584],247.89,beats[624],beats[652]))
CUTS=[0,*(ceil(t*fps) for t in cues),round(duration*fps)+film['tailFrames']]
parts=dict(zip(CUTS,CUTS[1:]))
frames=WORK/'master'
segments=WORK/'segments'
review=WORK/'review.mp4'

def stage_frame(src, dst):
    """Expose a frame for reading only in a fresh, bounded image2 sequence."""
    if sys.platform != 'win32':
        dst.symlink_to(src)
        return
    # Removing a read-only hard link on Windows could change the source's
    # read-only flag. Use a writable private copy for those and across volumes.
    if os.access(src, os.W_OK):
        try:
            os.link(src, dst)
            return
        except OSError:
            pass
    with src.open('rb') as source, dst.open('xb') as target:
        shutil.copyfileobj(source, target)

def validate(path, count):
    meta=loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_streams','-of','json',path]))['streams'][0]
    if (int(meta['nb_frames'])!=count or Fraction(meta['avg_frame_rate'])!=fps
            or Fraction(meta['time_base'])!=Fraction(1,timescale)
            or meta['start_pts']!=0 or meta['duration_ts']!=count*1000):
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
            stage_frame(src,root/f'{j:05}.jpeg')
        output=root/'segment.mp4'
        vf='scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_inp+full_chroma_int,format=yuv420p'
        subprocess.run(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-xerror','-threads','2','-framerate',str(fps),
                         '-i',root/'%05d.jpeg','-filter_threads','2','-vf',vf,'-c:v','libx264','-threads','5','-preset','fast',
                         '-crf','16','-g',str(2*fps),'-profile:v','high','-pix_fmt','yuv420p','-color_range','tv',
                         '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
                         '-x264-params','colorprim=bt709:transfer=bt709:colormatrix=bt709',
                         '-video_track_timescale',str(timescale),'-movie_timescale',str(timescale),'-an',output],check=True)
        validate(output,count)
        output.replace(segments/f'{first}.mp4')
    print(f'Encoded {first}–{last-1} in {monotonic()-then:.1f}s',flush=True)

def mux():
    file=segments/'video.ffconcat'
    lines=['ffconcat version 1.0']
    # ffconcat counts integer microseconds. Subtract rounded absolute cue
    # times, so rounding a 1/60-second frame never accumulates across cuts.
    def micros(frame):
        return round(Fraction(frame*1_000_000, fps))
    for first,last in parts.items():
        validate(segments/f'{first}.mp4',last-first)
        seconds,us=divmod(micros(last)-micros(first),1_000_000)
        lines.extend([f'file {first}.mp4',f'duration {seconds}.{us:06d}'])
    # Keep drive letters and directory names out of ffconcat's URL parser.
    # The manifest contains relative numeric names, no BOM and LF endings.
    file.write_bytes(('\n'.join(lines)+'\n').encode('utf-8'))
    output=review
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','warning','-nostdin','-y','-xerror',
        '-f','concat','-safe','1','-i',file.name,'-i',ROOT/'public/audio/master.m4a','-map','0:v:0','-map','1:a:0',
        '-c','copy','-metadata','title=稳稳地接住你','-metadata:s:a:0','language=zho',
        '-video_track_timescale',str(timescale),'-movie_timescale',str(timescale),
        '-movflags','+faststart',output],cwd=segments,check=True)
    validate(output,CUTS[-1])
    print(output)

if __name__=='__main__':
    if sys.platform=='win32':
        sys.stdout.reconfigure(encoding='utf-8')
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
