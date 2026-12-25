"""Compose the 4K contact sheet from full-frame Remotion takes or the final MP4."""
from argparse import ArgumentParser
from io import BytesIO
from pathlib import Path
from subprocess import check_output

from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[1]
STILLS = ROOT / '.work/master'
MOVIE = ROOT / 'out/稳稳地接住你 - MV.mp4'
BOARD = ROOT / 'out/稳稳地接住你 - 分镜.jpg'
# Absolute 50 fps frame numbers in story order. Leave all screen text in-camera.
ROWS = (
    (0, 598, 1266, 1598),
    (1780, 2567, 3443, 5303),
    (5927, 7517, 9205, 9696),
    (10749, 11538, 12614, 13488),
)


def get_frame(n, movie):
    source = STILLS / f'element-{n:05d}.jpeg'
    if movie:
        data = check_output(['ffmpeg', '-v', 'error', '-nostdin', '-ss', f'{n / 50:.2f}',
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
    for row, indices in enumerate(ROWS):
        for col, n in enumerate(indices):
            sheet.paste(get_frame(n, options.movie), (14 + 956 * col, 6 + 539 * row))
    options.out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(options.out, format='JPEG', quality=96, subsampling=0, optimize=True, progressive=True)
    print(options.out)


if __name__ == '__main__':
    main()
