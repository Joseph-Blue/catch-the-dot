"""Make a small offline player from this checkout. Requires Node and Python at build time."""
from json import loads
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from time import localtime
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED

ROOT = Path(__file__).resolve().parents[1]
FILES = (
    'tools/serve.mjs', 'web/index.html', 'web/render.html',
    '.work/live/live.js', '.work/live/render.js',
    'public/cover.webp', 'public/fonts/Block.woff2', 'public/fonts/Page.woff2',
    'public/audio/source.mp3', 'public/audio/master.m4a',
    'LICENSE', 'THIRD_PARTY_NOTICES.md', 'public/fonts/OFL.txt',
    'licenses/earcut.txt', 'licenses/paperjs.txt',
)
README = """Catch the Dot · 稳稳地接住你 · v{version}

完整解压后，在本目录打开终端，使用 Node.js 24 运行

    node tools/serve.mjs

Windows 也可双击 start.cmd。macOS 和 Linux 可在终端运行 sh start.command。
打开 http://localhost:7522/2178 ，播放期间保留终端。按 Ctrl+C 关闭服务。
服务仅监听本机。播放无需联网，关于页的外部资料链接需要联网。

这个包使用浏览器实时绘制，不含预渲染的 MP4。请使用支持 WebGL2 的浏览器。
如果播放不流畅，可以在设置中选择 720p、30 fps。

如果已有成片，可以在本目录新建 out 文件夹，放入下列两个文件后刷新。
    稳稳地接住你 - MV.mp4
    稳稳地接住你 - 无字幕.mp4
如有同批次的其他清晰度，可将 media 文件夹放入 out 并保留文件修改时间。

代码许可见 LICENSE。音乐、歌词、成片、商标和其他素材授权见 THIRD_PARTY_NOTICES.md。
"""

def main():
    version = loads((ROOT / 'package.json').read_text(encoding='utf-8'))['version']
    run(['node', 'tools/publish.mjs'], cwd=ROOT, check=True)
    output = ROOT / 'out' / f'catch-the-dot-player-{version}.zip'
    output.parent.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as scratch:
        archive = Path(scratch) / output.name
        with ZipFile(archive, 'w', compression=ZIP_DEFLATED) as player:
            for name in FILES:
                method = ZIP_STORED if name.endswith(('.m4a', '.mp3', '.webp', '.woff2')) else ZIP_DEFLATED
                player.write(ROOT / name, name, compress_type=method)
            player.writestr('README.txt', README.format(version=version).encode('utf-8-sig'))
            player.writestr('start.cmd', '@echo off\r\nsetlocal\r\npushd "%~dp0" || exit /b 1\r\nnode tools\\serve.mjs\r\nif errorlevel 1 pause\r\npopd\r\n')
            launcher = ZipInfo('start.command', localtime()[:6])
            launcher.create_system = 3
            launcher.external_attr = 0o100755 << 16
            player.writestr(launcher, '#!/bin/sh\nset -eu\ncd "$(dirname "$0")"\nexec node tools/serve.mjs\n')
        with ZipFile(archive) as player:
            damaged = player.testzip()
            if damaged:
                raise ValueError(f'ZIP verification failed for {damaged}')
        archive.replace(output)
    print(output.name)

if __name__ == '__main__':
    main()
