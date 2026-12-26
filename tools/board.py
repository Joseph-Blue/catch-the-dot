"""Compose the 4K contact sheet from full-frame Remotion takes or the final MP4."""
from argparse import ArgumentParser
from io import BytesIO
from json import loads
from pathlib import Path
from subprocess import check_output

from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[1]
FPS = loads((ROOT / 'src/data/film.json').read_text(encoding='utf-8'))['fps']
STILLS = ROOT / '.work/master'
MOVIE = ROOT / 'out/稳稳地接住你 - MV.mp4'
BOARD = ROOT / 'out/稳稳地接住你 - 分镜.jpg'
# Seconds from the opening frame. Keep the text as it appears in the shot.
SHOT_SECONDS = (
    (0.0, 16.1, 25.3, 30.5),        # Keyboard, brass, title, breakout
    (35.6, 57.0, 87.3, 103.7),      # Mail, inverted city, spiral, paper plane
    (121.0, 146.2, 150.4, 211.1),   # Flipper hit, fingerprint, liftoff, token choices
    (231.6, 241.2, 252.3, 269.8),   # Fleet, flyby, final choice, end-of-text
)


def get_frame(seconds, movie):
    n = round(seconds * FPS)
    source = STILLS / f'element-{n:05d}.jpeg'
    if movie:
        data = check_output(['ffmpeg', '-v', 'error', '-nostdin', '-ss', f'{n / FPS:.6f}',
                             '-i', str(MOVIE), '-frames:v', '1', '-f', 'image2pipe',
                             '-c:v', 'png', 'pipe:1'])
        source = BytesIO(data)
    with Image.open(source) as frame:
        if frame.width * 9 != frame.height * 16:
            raise ValueError(f'Expected 16:9 at frame {n}')
        cell = frame.convert('RGB').resize((944, 531), Image.Resampling.LANCZOS)
        stats = ImageStat.Stat(cell.convert('L'))
        if stats.mean[0] < 10 or stats.stddev[0] < 5:
            raise ValueError(f'Suspicious exposure or blank frame at {n}')
        return cell


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--movie', action='store_true', help='Read the encoded MP4 instead of the JPEG sequence')
    parser.add_argument('--out', type=Path, default=BOARD)
    options = parser.parse_args()
    sheet = Image.new('RGB', (3840, 2160), '#11101b')
    for row, times in enumerate(SHOT_SECONDS):
        for col, seconds in enumerate(times):
            sheet.paste(get_frame(seconds, options.movie), (14 + 956 * col, 6 + 539 * row))
    options.out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(options.out, format='JPEG', quality=96, subsampling=0, optimize=True, progressive=True)
    print(options.out)


if __name__ == '__main__':
    main()
