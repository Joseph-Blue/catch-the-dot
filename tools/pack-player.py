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
    '.work/live/live.js', '.work/live/preview.js', '.work/live/render.js',
    'public/cover.webp', 'public/fonts/Block.woff2', 'public/fonts/Page.woff2',
    'public/audio/source.mp3', 'public/audio/master.m4a',
    'LICENSE', 'THIRD_PARTY_NOTICES.md', 'public/fonts/OFL.txt',
    'licenses/earcut.txt', 'licenses/paperjs.txt',
)
README = """Catch the Dot · 稳稳地接住你 · v{version}

开始播放
安装 Node.js 24，完整解压播放器，保留隐藏目录 .work。
Windows 双击 start.cmd。macOS 或 Linux 在解压目录打开终端，运行 sh start.command。
各平台也可以直接在该目录运行 node tools/serve.mjs。

用支持 WebGL2 的浏览器打开 http://localhost:7522/2178
播放时请保留终端窗口，看完后在终端按 Ctrl+C 关闭服务。
服务只在本机运行。播放可离线使用，“关于”里的外部链接需要联网。

播放控制
空格播放或暂停，C 开关字幕，F 切换全屏，M 静音或恢复声音。
在底部章节菜单按场景名跳转。右上角可切换原曲和增响版。
点底栏的 FPS 按钮，画面左上角会显示实测帧率、最高值（HI）和最低值（LO）。再点一次收起。

画面设置
包内不含 MP4，浏览器会实时绘制画面。“下载”只提供对应的 1080p60 母版，缺少该文件时按钮隐藏。
“优化模式”默认开启，优先在后台预绘。
如果画面异常，可切到“标准模式”，改用主线程绘制。播放卡顿时可试试 720p、30 FPS。
这些设置只影响网页播放。要导出 MP4，请在完整工程目录运行 npm run render。
向导可以先估算用时，也能导出 5 秒样片。详细步骤见完整工程里的 docs/production.md。

已有成片时
在解压目录新建 out 文件夹，放入以下文件后刷新网页，播放器会优先播放成片。
    稳稳地接住你 - MV.mp4
    稳稳地接住你 - 无字幕.mp4
如有同批次的其他画质版本，将 media 文件夹一并复制到 out 下，保留文件修改时间。

试看 4K
实时预览可选 30 或 60 fps，无需 MP4。打开 http://localhost:7522/2178?live&4k&cc=1
播放 4K 成片请打开 http://localhost:7522/2178?4k&cc=1
4K 成片固定为高清 60 fps，请将对应文件放入 out 文件夹。
    稳稳地接住你 - MV-4K-60fps.mp4
    稳稳地接住你 - 无字幕-4K-60fps.mp4
切换字幕时缺少对应的 4K 版，会暂用其他画质或实时绘制。以上链接不会改写平时的画质设置。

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
