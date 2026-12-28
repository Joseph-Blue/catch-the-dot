# 《稳稳地接住你》制作手册

[返回项目首页](../README.md) · [更新日志](../CHANGELOG.md) · [镜头索引](#镜头索引) · [源码位置](#编辑入口) · [打包与交付](#本地交付)

| 你要做什么 | 从哪里开始 |
| --- | --- |
| 在浏览器里看或改片 | [在线播放](#在线播放) · [启动本地播放器](#从工程包启动) · [试看 4K](#试看-4k) · [快捷键与逐帧检查](#播放和审片) |
| 想导出一份 MP4、估算耗时或试看 5 秒 | [导出向导](#导出向导) · [命令行导出](#命令行导出) |
| 想给本地播放器增加画质选项 | [导出一份 720p30 分享版](#导出分享版) · [各档大小和参数](#怎么选参数) · [生成全部画质](#生成播放器的全部画质) |
| 需要手动控制渲染、编码或单独修改镜头 | [从源码生成母版](#从源码生成母版) · [分段渲染和验收](#分段渲染和验收) · [导出 4K](#导出-4k-视频) |
| 需要封面、分镜图或字幕文件 | [导出封面](#导出封面) · [分镜与字幕](#本地交付) |

命令都在含 `package.json` 的工程根目录运行。只拿到播放器 ZIP 时可以直接看，渲染和转码脚本在完整工程里。后半篇的[镜头索引](#镜头索引)和[纸船选词](#纸船选词)会讲到结局。

## 在线播放

[打开播放器](https://joseph-blue.github.io/catch-the-dot/) · [关于短片](https://joseph-blue.github.io/catch-the-dot/#about)

GitHub Pages 上的静态网页用 WebGL2 实时绘制画面，观看无需安装 Node.js。在线版不含 MP4，也不显示“下载”按钮。播放不流畅时，可在“画面设置”里试试 720p、30 fps。

[装好工程依赖](#从工程包启动)后，运行 `npm run build:pages`，静态文件只写入 `.work/pages/`，不会改动 `out/` 里的成片。推送到 `main` 时，[Pages 工作流](../.github/workflows/pages.yml)会自动构建并发布网站。也可以在 GitHub Actions 中手动运行该工作流。

本机装有 Chrome 时，可以在构建后运行 `node tools/check-pages.mjs`，检查画面、字幕、音轨和“关于”页。检查已发布的网站时，在命令后加上网址。

```sh
node tools/check-pages.mjs https://joseph-blue.github.io/catch-the-dot/
```

## 从工程包启动

推荐 **Node.js 24** 和开启硬件加速的 Chrome。第一行安装依赖，只在首次运行或更新锁文件后需要。第二行启动播放器。

```sh
npm ci --include=optional
npm run preview
```

打开 [本地播放器](http://localhost:7522/2178)，播放期间保持终端运行，按 `Ctrl+C` 关闭服务。直接双击 HTML 会缺少脚本和音频。服务只监听本机，默认使用端口 `7522`，也兼容旧入口 `http://127.0.0.1:5173/`。设置 `PORT` 后只监听指定端口。

已有 [1080p60](#从源码生成母版) 或 [4K](#试看-4k) 母版时，播放器优先播放 MP4。想看刚改过的动画，在另一个终端执行 `npm run publish:preview`，然后打开[实时预览](http://localhost:7522/2178?live)。已经在实时预览中时，点“新版本 ↻”即可在原位置刷新。需要看多条时间轨时，运行 `npm run studio` 打开 Remotion Studio。

从旧版升级后，请先停止原来的服务，再运行 `npm run preview`。v1.8.0 新增了实时绘制用的 `preview.js`，v1.8.1 新增了 4K 成片地址。只刷新网页无法让旧服务提供这些文件。

### Windows 与 macOS

- **PowerShell** 中可把 `npm`、`npx`、`python3` 分别换成 `npm.cmd`、`npx.cmd`、`py -3 -X utf8`。下文带环境变量的渲染步骤另列了 PowerShell 写法。
- **独立播放器包** `catch-the-dot-player-版本号.zip` 只需 Node.js 24。完整解压，保留隐藏的 `.work/`。Windows 双击 `start.cmd`，macOS 和 Linux 在目录里运行 `sh start.command`。三种系统也都能用 `node tools/serve.mjs`。包中有编译好的网页、字体和增响版音轨，不含 MP4，实时绘制需要 WebGL2。
- **换电脑** 时带上源码、`public/` 和 `package-lock.json`，在新机器上重新安装依赖。避免跨平台复制工程的 `node_modules/` 和渲染缓存。esbuild 与 Remotion 通过可选依赖选择平台组件。渲染期间如需重新安装依赖，请另开一份工程。
- **本地渲染** 使用锁文件指定的 Remotion 4.0.551，支持 Windows x64、macOS arm64 和 macOS x64。Apple Silicon 建议装原生 arm64 版 Node.js。低于 macOS 15 时，渲染器会提示兼容性风险，可先[试渲染一帧](#分段渲染和验收)。
- **字体** 随工程提供。增加片中文字时，如需重制字形，请安装 FontTools 和 Brotli，用 `python3 tools/font-assets.py --sans-ttc "路径/NotoSansCJK-Black.ttc" --serif-ttc "路径/NotoSerifCJK-VF.ttc"` 指定两套原始字体集合。脚本读取简体中文的字形。

工程文本按 LF 检出，Windows 批处理文件用 CRLF。Git 忽略系统与编辑器缓存、本地环境配置和渲染输出。打包时保留锁文件、字体许可与示例配置。

## 播放和审片

[从头播放](http://localhost:7522/2178?t=0&cc=1) · [无字幕版](http://localhost:7522/2178?t=0&cc=0) · [实时预览](http://localhost:7522/2178?live&t=0) · [关于短片](http://localhost:7522/2178/about)

| 操作 | 按键或位置 |
| --- | --- |
| 播放 / 暂停 | 空格或单击画面 |
| 前后跳 3 秒 / 10 秒 | 左右方向键 / 按住 Shift 再按左右方向键 |
| 退一帧 / 进一帧 | 英文逗号 `,` / 句号 `.`，按当前播放帧率步进 |
| 开头 / 最后一帧 | Home / End |
| 章节跳转 | 点击底栏章名打开列表。用上下键选择，回车跳转，Esc 取消。左右两侧的按钮切换上一章和下一章。章名与[镜头索引](#镜头索引)一致 |
| 开关字幕 | `C` 或“字幕”。链接里的 `cc=1` 开启字幕，`cc=0` 关闭字幕 |
| 静音 / 恢复声音 | `M` 或底栏的音量图标。网页使用增响版音轨 |
| 右键菜单 | 在画面上单击右键可复制当前帧数值、复制提交号短哈希、下载当前帧截图、查看快捷键说明或打开“关于” |
| 全屏 | `F` 或双击画面。鼠标停在顶部栏或底部控制栏附近时，两栏保持显示。移回画面并静止 0.5 秒后收起，移动鼠标唤回 |

底栏的画面设置按钮显示分辨率、目标帧率和模式，例如 `1080P 60 优化`。点击按钮可调整这些参数。

帧号从 0 开始，按当前播放帧率计数。点击“复制当前帧数值”时，只复制此刻显示的帧号数字。下载的 PNG 取自打开右键菜单时的画面，保留原始分辨率和当时的字幕状态，不含播放器控件和 FPS 浮层。

在 30 fps 下跳转章节，播放器会停在该章内首个可显示的帧。无字幕版隐藏歌词、候选表和编号，保留琴键、署名、片名、仪表、投影、票据、折纸表格与唱标等场景内文字。

### 实时预览和成片有什么区别

- **本地成片** 从 `out/` 读取 MP4。底栏的“画面设置”里可选 4K、1080p、720p 或 540p。1080p 及以下可切换高清 / 省流、60 / 30 fps。默认优先播放高清 1080p60，浏览器会记住日常画质和字幕偏好。“下载”只提供对应字幕版本的 1080p60 母版，缺少该文件时按钮隐藏。
- **实时预览** 根据音乐位置用 Three.js 绘制当前画面，分辨率和目标帧率可调。第一次打开需要加载字体和场景。若播放吃力，可先试 720p、30 fps。
- **优化模式** 默认开启。播放 MP4 时，进度条和帧号随视频画面更新。实时预览会尽量在后台提前绘制画面。浏览器不支持相应功能时，会自动使用标准模式的处理方式。
- **标准模式** 按屏幕刷新节奏更新进度条和帧号，实时预览由主线程绘制。两种模式都可以在“画面设置”中选择，浏览器会记住上次选择。

### 试看 4K

[播放 4K 成片](http://localhost:7522/2178?4k&cc=1) · [实时预览 4K](http://localhost:7522/2178?live&4k&cc=1)

两个链接都保留平时的画质设置。实时预览用 WebGL2 绘制 3840 × 2160 画面，可选 30 或 60 fps，无需视频文件。

成片固定为高清 60 fps。把[导出的 4K 母版](#导出-4k-视频)放到 `out/`，保留对应文件名即可。

- 带字幕用 `稳稳地接住你 - MV-4K-60fps.mp4`
- 无字幕用 `稳稳地接住你 - 无字幕-4K-60fps.mp4`

切换字幕时，若另一版缺少 4K，播放器会暂时降低分辨率。若该版没有成片，则改用实时绘制。切回来会恢复 4K。

### 查看帧率

点底栏的 **FPS**，画面左上角会叠上几行无底色的数字。再点一次即可隐藏并停止采样。统计只在网页显示，不写入视频。

| 指标 | 读法 |
| --- | --- |
| FPS | 最近一秒实际显示的帧率。实时预览只统计已显示的画面，提前画好的帧不计入 |
| HI / LO | 每次更新都取最近一秒的平均帧率，HI 和 LO 记录这次连续播放中的最高值和最低值。首次采满一秒后才显示 |
| ms | 相邻画面显示的平均间隔，按实测帧率换算。60 fps 约 16.7 ms，30 fps 约 33.3 ms |
| 丢帧 / 跳帧 | 播放 MP4 时读取浏览器报告的丢帧数，实时预览则统计为跟上音轨而跳过的画面数 |
| 最后一行 | 分辨率、目标帧率和画面来源。可确认当前是成片、后台预绘还是主线程绘制 |

暂停、拖动进度条或切换播放规格后，统计会重新开始。

### 授权与来源

播放器地址 [localhost:7522/2178](http://localhost:7522/2178) 藏着一句“我在”。按本片使用的 `o200k_base` 词表，“我”的编号是 `7522`，“在”的编号是 `2178`。

点播放器上方的“关于”或右下角的版本号，打开[关于页](http://localhost:7522/2178/about)。点 Git 提交号右边的复制图标，可以复制 7 位短号。下一行的“GitHub 项目仓库”打开[本项目源码](https://github.com/Joseph-Blue/catch-the-dot)。十元钱钱旁的哔哩哔哩图标打开[原作视频](https://www.bilibili.com/video/BV1Haaq6ZEei/)，约瑟Blue 旁的四个图标分别打开 X、哔哩哔哩、YouTube 和 GitHub 个人主页。页面下方可展开“图标来源与软件许可”和“片中数据与出处”。

本项目原创代码采用 [MIT 许可证](../LICENSE)。音乐、歌词、成片、封面、商标与第三方素材另有权利归属。Noto 字体子集适用 [SIL OFL 1.1](../public/fonts/OFL.txt)，Remotion 适用其独立许可。分发前请查看[图标、字体与依赖声明](../THIRD_PARTY_NOTICES.md)。

## 渲染与验收

**网页设置只改变观看方式。** 调到 720p 或打开 FPS 统计都不会改变成片。导出一份可直接播放的 MP4，用工程里的向导即可。要给网页播放器增加画质选项，见[生成网页视频](#导出不同画质和分辨率)。

### 导出向导

完整解压工程并安装 Node.js 24。无需启动网页服务，任选一种方式进入向导。

| 环境 | 启动方法 |
| --- | --- |
| Windows | 双击工程根目录的 `render.cmd` |
| macOS 或 Linux | 在工程根目录运行 `sh render.command` |
| 任意系统的终端 | 在工程根目录运行 `npm run render`，PowerShell 也可用 `npm.cmd run render` |

用 ↑ ↓ 选择，按回车确认，也可以直接按数字。选错时按 `0` 返回上一步，向导会保留已选设置。按 `Q` 退出向导，渲染中可按 `Ctrl+C` 取消。

向导开头显示版本号和 7 位 Git 提交号。工作区有改动时，提交号后会注明“（有未提交改动）”。播放器“关于”页记录构建网页时的状态。用下方命令打包的工程会保留提交号，解压后无需安装 Git 也能查看。

从源码绘制时，向导会查找本机的 Chrome。首次使用时，在终端选“按锁文件联网安装到当前工程”即可安装依赖。已有依赖不完整时，先运行 `npm ci --include=optional`。向导优先使用系统里的 FFmpeg 和 FFprobe，也可使用 Remotion 随附的版本，无需 Python。

1. **选画质和字幕。** “手机分享”是 720p、30 fps 省流版，“高清播放”和“4K 大屏”分别是 1080p 和 2160p 的 60 fps 高清版。自定义可选四档分辨率（540p、720p、1080p、2160p），搭配 30 / 60 fps 和省流 / 高清。每种组合都能选带字幕或无字幕。
2. **选画面来源。** 只有源码也能直接导出。向导在 `out/` 里找到可用母版时，会询问是否复用。复用可省去逐帧绘制的时间，刚改过动画或歌词时请选“从源码重新绘制”。

| 想做什么 | 向导会怎么处理 |
| --- | --- |
| 先估算耗时 | 从源码绘制时，试画唱片、弹珠台和纸船三个片段。复用母版转码时，试压开头 10 秒。看到估算时间后，可以导出全片、只做样片或退出 |
| 先看效果 | 导出开头 5 秒的样片，方便检查画质、字幕和声音 |
| 直接导出 | 按所选参数制作 4 分 33 秒的完整 MP4 |

测速给出一个时间范围，依据是这台电脑上选定规格的实际速度。正式导出时，进度条按已完成的帧数更新剩余时间。复杂场景会慢一些，收尾时还要写入音轨并检查文件。

MP4 默认保存到 `out/`。例如，带字幕的手机分享版文件名为 `稳稳地接住你 - MV-720p-30fps-省流.mp4`。遇到同名文件会自动为新文件加编号。如果复用的高清母版已经符合所选规格，向导会直接给出它的路径。

### 命令行导出

装好[工程依赖](#从工程包启动)和 Chrome 后，可用下面的命令估算从源码制作一份带字幕的 720p、30 fps 省流版需要多久。`--estimate` 测完即停。

```sh
node tools/export.mjs --from source --height 720 --fps 30 --quality lite --source film --estimate
```

- 将 `--estimate` 换成 `--sample --yes`，导出前 5 秒。换成 `--yes`，直接导出全片。
- `--from source` 从源码绘制，`--from master` 复用 `out/` 下的母版。字幕由 `--source film`（带字幕）或 `--source clean`（无字幕）指定。
- `--height` 填 `540`、`720`、`1080` 或 `2160`，`--fps` 填 `30` 或 `60`。省流用 `--quality lite`，高清用 `--quality high`。
- 用 `--out` 指定保存目录。复用同规格母版时，指定其他目录会另存一份原片。其余参数见 `node tools/export.mjs --help`。

### 导出不同画质和分辨率

**生成 1080p 及以下的网页视频** 时，先用向导导出高清 1080p60。转码脚本 `tools/web-versions.py` 读取下表中的母版。若新文件带编号，先保存好旧版，再将新版改成对应的文件名。[4K 母版](#试看-4k)由播放器直接读取，无需转码。

这个脚本需要 Python 3、FFmpeg 和 FFprobe，终端要能找到 `python3`、`ffmpeg` 和 `ffprobe`。脚本会核对母版的文件名、帧数、时基和音轨。用 `--source` 选择一支母版，省略此参数时需要两支母版。

| 字幕 | `--source` | 1080p60 母版 |
| --- | --- | --- |
| 带字幕 | `film` | `out/稳稳地接住你 - MV.mp4` |
| 无字幕 | `clean` | `out/稳稳地接住你 - 无字幕.mp4` |

#### 导出分享版

在工程根目录运行下列命令，生成一份适合分享的带字幕 720p、30 fps 省流版。

```sh
python3 tools/web-versions.py --source film --height 720 --fps 30 --quality lite
```

发 **`out/media/film-720-30-lite.mp4`** 即可。它包含画面和增响版 AAC 音轨，不需要另附字幕或播放器。想改中文名，可以复制一份到 `out/稳稳地接住你 - MV-720p-30fps.mp4`，保留 `media/` 中的文件名，方便网页继续读取。

#### 怎么选参数

- **分辨率** `--height` 填画面高度。看细字选 1080，手机分享常用 720，带宽有限时选 540。
- **帧率** `--fps` 选 60 可保留快速运动的每一帧，选 30 可减小体积。两者时长均为 4 分 33 秒，分别有 16,380 帧和 8,190 帧。
- **画质** `--quality high` 保留更多纹理和文字边缘细节，`--quality lite` 压缩得更紧。各档都直接复制母版音轨。

下表是用 `tools/web-versions.py` 压制带字幕版时的实测大小，单位为 MiB。向导独立导出的文件可能有所不同，具体大小取决于编码器和画面内容。

| 分辨率 | 60 fps 高清 | 60 fps 省流 | 30 fps 高清 | 30 fps 省流 |
| --- | ---: | ---: | ---: | ---: |
| 1920 × 1080 | 972（母版） | 230 | 497 | 156 |
| 1280 × 720 | 334 | 124 | 237 | **85** |
| 960 × 540 | 198 | 90 | 137 | 61 |

下面的命令会生成无字幕的 720p、60 fps 高清版，文件名为 `out/media/clean-720-60-high.mp4`。

```sh
python3 tools/web-versions.py --source clean --height 720 --fps 60 --quality high
```

省略某个筛选参数会生成相应的全部组合。例如 `--source film --height 720` 会准备带字幕的 4 个 720p 文件。1080p60 高清档直接使用母版，`out/media/` 里不会另存一份。

#### 生成播放器的全部画质

把两支 1080p60 母版放在 `out/` 后，执行下面两行。第一行补齐缺失或过期的文件，第二行只检查。1080p 及以下带字幕和无字幕各 12 档，除两支母版外，其余 22 个 MP4 存放在 `out/media/`，共约 4.2 GiB。

```sh
python3 tools/web-versions.py
python3 tools/web-versions.py --check
```

- 想**只检查一档**，在[分享版命令](#导出分享版)末尾追加 `--check`。脚本检查 MP4 结构、帧率、时长、色彩、音频参数和母版标记。要重新编码，将 `--check` 换成 `--force`。
- 默认先试 NVIDIA NVENC，失败时改用 CPU 的 libx264。没有 NVIDIA 显卡时可直接加 `--encoder cpu`。想降低并行负载，加 `--jobs 1`。需要强制使用显卡时选 `--encoder nvenc`。
- 新文件生成后刷新网页即可。例如只生成了带字幕的 720p30 省流版，打开字幕再选 720p，播放器会自动匹配 30 fps 和省流。切换字幕时若另一版缺少相同规格，播放器会临时选用接近的档位，切回时恢复原选择。
- 跨机器复制 `out/` 时保留文件名和修改时间。服务会跳过早于母版的版本。若母版的大小或修改时间变了，转码脚本会重新生成受影响的文件。

### 从源码生成母版

在[导出向导](#导出向导)中选高清 1080p60 即可生成母版。下文介绍手动渲染方法。需要反复修改镜头时，可以直接跳到[分段渲染和验收](#分段渲染和验收)。全片按 60 fps 绘制，音轨长 270.720 秒，画面另留 137 帧给片尾，最终长 273 秒。

#### 直接导出 1080p60

先安装[工程依赖](#从工程包启动)和 FFmpeg。macOS 和 Linux 用 `mkdir -p .work out` 建好目录，PowerShell 用 `New-Item -ItemType Directory -Force -Path .work, out`。第一行用 Remotion 渲染无声画面，等它成功结束后再执行第二行，加入增响版音轨。

```sh
npx remotion render src/index.ts MV .work/MV.mp4 --muted --codec=h264 --crf=16 --color-space=bt709
ffmpeg -n -i .work/MV.mp4 -i public/audio/master.m4a -map 0:v:0 -map 1:a:0 -c copy -video_track_timescale 60000 -movie_timescale 60000 -movflags +faststart "out/稳稳地接住你 - MV.mp4"
```

- 生成的带字幕母版可直接播放，也可以继续[压成分享版](#导出分享版)。若已有同名成片，`-n` 会让 FFmpeg 停止，保留原文件。
- 导出无字幕版时，合成名换成 `Clean`，两处中间文件名换成 `.work/Clean.mp4`，输出文件名换成 `"out/稳稳地接住你 - 无字幕.mp4"`。
- 初次运行 Remotion 可能需要下载浏览器。想用本机 Chrome，可在第一行末尾追加 `--browser-executable="Chrome 可执行文件的完整路径" --gl=angle`。内存吃紧时可加 `--concurrency=2`。
- `--color-space=bt709` 和两个 `60000` 保证颜色与时间刻度符合转码脚本的要求。请保留片尾比音轨多出的 2.28 秒，避免使用 `-shortest`。

#### 分段渲染和验收

这套流程把画面按帧保存，再分段编码。每版 16,380 张 JPEG 约占 22 GiB，算上分段和成片，建议每版至少预留 25 GiB。只做一份分享版时，生成带字幕母版即可。

除[工程依赖](#从工程包启动)外，还需要 Chrome、Python 3、带 libx264 的 FFmpeg、FFprobe，以及验收用的 NumPy。出帧脚本会寻找 Chrome，自定义路径时把 `CHROME` 设为浏览器可执行文件的完整路径。

**试渲染**　运行 `npm run frames -- 1`，查看 `.work/frames/` 中第 1 秒的 4K PNG。这里的 `1` 是秒数，省略参数会渲染整部 4K 图像序列。正式开工前可检查类型、动作、歌词与拍点。

```sh
npm run typecheck
node tools/check-spoken.mjs
node tools/check-performance.mjs
node tools/check-elastic.mjs
node tools/check-landing.mjs
python3 tools/timing/check.py
```

**带字幕版** 使用合成 `MV`，帧序列在 `.work/master/`，分段在 `.work/segments/`。逐行执行，任一步报错先查看终端输出。最后一行检查视频时间戳、音轨、黑帧、转场和片尾。

```sh
ID=MV JOBS=4 node tools/take.mjs 0-16380
python3 tools/master.py encode --jobs 4
python3 tools/master.py mux
python3 tools/scan-film.py .work/review.mp4 --final --strict --report .work/scan/final.json
```

**无字幕版** 使用合成 `Clean`，帧序列在 `.work/master-clean/`，分段在 `.work/segments-clean/`。需要可切换字幕的网页成片时，再做这一版。

```sh
ID=Clean JOBS=4 node tools/take.mjs 0-16380
python3 tools/master.py encode --clean --jobs 4
python3 tools/master.py mux --clean
python3 tools/scan-film.py .work/review-clean.mp4 --final --strict --report .work/scan/clean.json
```

PowerShell 把每组第一行换成下面的写法。生成无字幕版时把 `'MV'` 改为 `'Clean'`。其余 Python 命令照常执行，将 `python3` 换成 `py -3 -X utf8`。

```powershell
$env:ID = 'MV'
$env:JOBS = '4'
node tools/take.mjs 0-16380
Remove-Item Env:ID, Env:JOBS
```

**保存母版**　母版采用 H.264、BT.709、CRF 16，直接封装 `public/audio/master.m4a`。保留旧版时先为旧文件改名。只制作一版时仅执行对应的移动命令。

```sh
mkdir -p out
mv -i .work/review.mp4 "out/稳稳地接住你 - MV.mp4"
mv -i .work/review-clean.mp4 "out/稳稳地接住你 - 无字幕.mp4"
```

```powershell
New-Item -ItemType Directory -Force -Path out
Move-Item .work/review.mp4 "out/稳稳地接住你 - MV.mp4"
Move-Item .work/review-clean.mp4 "out/稳稳地接住你 - 无字幕.mp4"
```

至此可以[转出指定画质](#导出不同画质和分辨率)。已有两版母版时，运行 `python3 tools/check-fill.py` 可核对「咚咚咚咚咚咚咚」的七个切点。

#### 局部重渲染

`take.mjs` 的区间包含起点、不包含终点，可同时传入多个区间。`master.py encode` 接受分段起始帧，运行 `python3 -c "from tools.master import CUTS; print(CUTS)"` 查看分段边界。下面重做带字幕版的第 1686 至 2473 帧。需要已保留其他分段，完成后按上文重新扫描、替换母版并更新网页画质。

```sh
node tools/take.mjs 1686-2474
python3 tools/master.py encode 1686
python3 tools/master.py mux
```

`JOBS` 控制并行出帧数，`--jobs` 控制并行编码段数。内存不足可把两处的 4 调低到 2。多进程同时打包时可以设 `NO_CACHE=1` 禁用打包缓存。改了工程的原生帧率后需要重渲全部帧并重编全部段。只想导出 30 fps 时，使用[转码参数](#怎么选参数)即可，不必改 `src/data/film.json`。

### 导出 4K 视频

在[导出向导](#导出向导)中选 4K 即可。手动渲染时，Remotion 的 `MV-4K` 和 `Clean-4K` 合成直接以 3840 × 2160、60 fps 绘制。另有 1080p 的 `MV` / `Clean` 和 540p 的 `Draft`，各合成共用 [工程时间轴](../src/time.ts)。导出 4K 需要完整源码、已安装的 Node.js 依赖和 FFmpeg，无需先渲染 1080p。

先建目录，macOS 和 Linux 用 `mkdir -p .work out`，PowerShell 用 `New-Item -ItemType Directory -Force -Path .work, out`。第一行生成无声画面，成功后再用第二行封装增响版 AAC。FFmpeg 的 `-n` 可防止覆盖同名成片。

```sh
npx remotion render src/index.ts MV-4K .work/MV-4K.mp4 --muted --codec=h264 --crf=16 --color-space=bt709
ffmpeg -n -i .work/MV-4K.mp4 -i public/audio/master.m4a -map 0:v:0 -map 1:a:0 -c copy -video_track_timescale 60000 -movie_timescale 60000 -movflags +faststart "out/稳稳地接住你 - MV-4K-60fps.mp4"
```

需要无字幕版时，将合成名和中间文件名中的 `MV-4K` 都换成 `Clean-4K`，输出到 `out/稳稳地接住你 - 无字幕-4K-60fps.mp4`。画面比音频长 2.28 秒，请保留完整片尾，避免使用 `-shortest`。装有 Python 3、NumPy 和 FFprobe 时，可用 `python3 tools/scan-film.py "out/稳稳地接住你 - MV-4K-60fps.mp4" --final --strict` 检查成片。

### 播放器验收

运行 `node tools/check-meter.mjs` 可单独检查帧率统计。运行 `node tools/check-export.mjs` 可检查导出菜单和估时，有带字幕母版时还会在临时目录试压 5 秒。两项检查都不需要启动浏览器和预览服务。

有两支母版后，运行 `node tools/check-player.mjs`。它会在独立端口启动测试服务，检查暂停、全屏、换源、逐帧定位、字幕、窄屏布局和缺少成片时的实时预览。截图在 `.work/player-test/`。

准备好[全部画质](#生成播放器的全部画质)后，启动 `npm run preview`，再在另一个终端运行 `node tools/check-display.mjs`，检查画质切换、帧率统计、全屏、关于页和移动端布局。

### 导出封面

网页和项目首页使用 [16:9 封面](../public/cover.webp)。需要投稿原图时，在装好依赖和 Chrome 的电脑上，从工程根目录运行下表中的一条命令即可。封面用 [Three.js 场景](../tools/poster/shot.ts) 单独渲染，无需先导出视频。

| 构图 | 导出命令 | `out/` 下的文件 |
| --- | --- | --- |
| 16:9 · 3840 × 2160 | `node tools/poster/export.mjs` | `稳稳地接住你 - 封面.jpg` |
| 4:3 · 3840 × 2880 | `node tools/poster/export.mjs --4x3` | `稳稳地接住你 - 封面-4x3.jpg` |
| 4:3 · 1600 × 1200 | `node tools/poster/export.mjs --4x3 --small` | `稳稳地接住你 - 封面-4x3-1600.jpg` |

两种比例各有一套[机位与标题位置](../tools/poster/layout.ts)。4:3 版给纸飞机留出了完整的翼展，背景机群和光轨也跟着重排。重复运行同一命令会替换同名图片。

## 本地交付

| 交付内容 | 生成方法或文件 |
| --- | --- |
| 可直接播放的 MP4 | 用[导出向导](#导出向导)生成一份，或从已有的[网页视频](#导出不同画质和分辨率)中选择合适的一档 |
| 独立字幕 | `node tools/subtitles.mjs` 生成 `out/稳稳地接住你.srt` |
| 分镜图 | 安装 FFmpeg 和 Pillow 后执行 `python3 tools/board.py --movie`，从带字幕母版提取 16 个镜头，写到 `out/稳稳地接住你 - 分镜.jpg` |
| 播放器 ZIP | 安装工程依赖后运行 `python3 tools/pack-player.py`，重新构建网页并生成 `out/catch-the-dot-player-版本号.zip`。包内不含 MP4、本机依赖、帧缓存和个人设置 |
| 可编辑工程 ZIP | 在本地 Git 仓库中执行下方命令打包当前提交，包含源码、[更新日志](../CHANGELOG.md)、两版音频、字形与许可。不含未提交的修改、`out/`、依赖和缓存 |

```sh
mkdir -p out
git -c core.abbrev=7 archive --format=zip --output="out/catch-the-dot-$(git rev-parse --short=7 HEAD).zip" HEAD
```

想让独立播放器直接播放成片，把 [1080p60](#从源码生成母版) 或 [4K](#试看-4k) 母版按原名放到播放器目录下的 `out/`。需要其他画质时再复制同批次的 `out/media/` 并保留文件修改时间。换机器后建议试一下全屏、拖动、字幕和右键截图。

本地另存了 v1.7.1 的 6.4 秒带声审片片段 `out/稳稳地接住你 - 月下八音盒.mp4`，以及左右对照 `out/稳稳地接住你 - 月下转场对照.mp4`（左为 v1.7.0，右为 v1.7.1）。二者不随工程包分发。

## 镜头索引

点击章名，在本地播放器打开该章。表中的时间链接定位到具体镜头，部分提前几帧或几秒，方便查看动作衔接。帧号以 60 fps 母版为准。

### 片头与纸剧场

[梦开始的地方](http://localhost:7522/2178?t=0.000000) · [爵士乐团](http://localhost:7522/2178?t=14.966667) · [纸剧场](http://localhost:7522/2178?t=23.183333) · [打砖块](http://localhost:7522/2178?t=28.100000) · [节奏游戏](http://localhost:7522/2178?t=33.200000) · [发版](http://localhost:7522/2178?t=37.450000) · [谄媚](http://localhost:7522/2178?t=41.233333) · [反重力摩天楼](http://localhost:7522/2178?t=49.433333)

| 起点 | 画面和节拍 |
| --- | --- |
| [00:00](http://localhost:7522/2178?t=0) · [00:01](http://localhost:7522/2178?t=1) | 小红落下时键帽下沉，发送键的回波展开成消息窗。显示器和 `CODEX AGENT` 铭牌采用 [OpenAI 标志](https://openai.com/brand/)。 |
| [00:03.55](http://localhost:7522/2178?t=3.55) · [00:05](http://localhost:7522/2178?t=4.82) | 小红依次踩亮红、黄、绿三颗圆点，触发双环、星芒和碎光。下方的短灯记下每次落点，小红随后落向键帽。 |
| [00:09.86](http://localhost:7522/2178?t=9.86) · [00:23.18](http://localhost:7522/2178?t=23.18) | 蹦床和喇叭带出[四组署名](#片头署名)，红幕拉开后纸剧场升起片名。 |
| [00:27](http://localhost:7522/2178?t=27) · [00:28](http://localhost:7522/2178?t=28.1) · [00:31](http://localhost:7522/2178?t=31.34) · [00:33](http://localhost:7522/2178?t=33.2) | 信封跟着红幕滑入打砖块场景。击中“解释”时摄影机降到砖块旁，随后进入接信段。 |
| [00:49](http://localhost:7522/2178?t=49.62) · [00:57](http://localhost:7522/2178?t=57.18) | 绿楼升起投影，倒悬的橙城给出相反的论证。塔吊的金环接上轨道。 |

### 唱片、鼓台与纸飞机

[跑酷](http://localhost:7522/2178?t=61.966667) · [打碟](http://localhost:7522/2178?t=66.250000) · [唱针大逃杀](http://localhost:7522/2178?t=72.416667) · [铜管大回旋](http://localhost:7522/2178?t=83.900000) · [99%](http://localhost:7522/2178?t=95.383333) · [AI 泡沫](http://localhost:7522/2178?t=108.500000)

| 起点 | 画面和节拍 |
| --- | --- |
| [01:02](http://localhost:7522/2178?t=62) · [01:07.68](http://localhost:7522/2178?t=67.68&cc=1) · [01:09](http://localhost:7522/2178?t=68.60) | 塔吊松钩后，镜头跟着小红落向唱片，沿唱针抬起。发光的舞台边框把城市收进唱机房。 |
| [01:16](http://localhost:7522/2178?t=76.03) · [01:18](http://localhost:7522/2178?t=78) · [01:22](http://localhost:7522/2178?t=82) | 金柱收进唱片沟槽，鼓台从唱标里露出。两台相机交接时，小红保持相同的位置和大小。镶金的青色幕布落下，小红顺势飞向喇叭口。 |
| [01:31](http://localhost:7522/2178?t=91) · [01:34](http://localhost:7522/2178?t=93.45) | 保留 01:31 的近景。鼓台末三击落在第 5637、5661、5673 帧。 |
| [01:42](http://localhost:7522/2178?t=101.96) · [01:42.82](http://localhost:7522/2178?t=102.82&cc=1) · [01:44.50](http://localhost:7522/2178?t=104.50&cc=1) | “说错”与“做错”之间，小红踩到纸飞机折痕再起跳。检查圆台回弹和文件夹的间隙。 |
| [01:44](http://localhost:7522/2178?t=104.58) · [01:46](http://localhost:7522/2178?t=106.06) | 验收台缩成信纸。消息传到 99% 时“落地记录”弹出，光标点向“进一步澄清”。 |
| [01:48](http://localhost:7522/2178?t=107.7) · [01:54](http://localhost:7522/2178?t=113.8) · [01:54.70](http://localhost:7522/2178?t=114.7) | [飞行文件](#片中资料)和泡泡遮住落日。最后一颗泡泡留下纸飞机，机翼掠过晚霞，带出弹珠台。 |

### 弹珠台与印刷机

[三维弹球](http://localhost:7522/2178?t=115.066667) · [星际过山车](http://localhost:7522/2178?t=121.616667) · [弹射起步](http://localhost:7522/2178?t=131.416667) · [叠甲和降智](http://localhost:7522/2178?t=134.683333) · [3，2，1，点火](http://localhost:7522/2178?t=147.733333) · [转折点](http://localhost:7522/2178?t=155.883333) · [需要注意的是](http://localhost:7522/2178?t=164.033333) · [防御性文本地狱](http://localhost:7522/2178?t=180.316667) · [咚咚咚咚咚咚咚](http://localhost:7522/2178?t=188.033333)

| 起点 | 画面和节拍 |
| --- | --- |
| [01:55](http://localhost:7522/2178?t=115.06) · [01:58](http://localhost:7522/2178?t=118.54) · [02:11](http://localhost:7522/2178?t=131.42) | 弹珠台定义“回避”，发条弹射后保留 02:14 的近景。 |
| [02:20](http://localhost:7522/2178?t=139.55) · [02:23](http://localhost:7522/2178?t=142.55) · [02:25.78](http://localhost:7522/2178?t=145.78) | 透过齿轮和放大镜看到下一场。“具体地去分析”时左侧投影显示五行指纹置信度，其中 `gpt-6.2-astra` 占 36.2%。 |
| [02:29](http://localhost:7522/2178?t=149.36) · [02:37](http://localhost:7522/2178?t=157.32) · [02:40](http://localhost:7522/2178?t=160&cc=1) | 火箭点火后进入星空。32 次“你”加速、加大震幅，镜头距离与视场角保持固定。 |
| [02:43.60](http://localhost:7522/2178?t=163.6) · [02:47](http://localhost:7522/2178?t=167.08) · [02:50](http://localhost:7522/2178?t=170&cc=1) · [03:02](http://localhost:7522/2178?t=182.64) | 航空信纸飘进印刷机，卷起后露出十三条票据。细红线在票据上跟唱，按 C 可隐藏。说完“不再展开”又接上“不过”。 |
| [03:08](http://localhost:7522/2178?t=187.8) | 「咚咚咚咚咚咚咚」的第一击落在第 460 拍。前四下沿中轴切近，后三下逐级拉远。第七下纸张接住小红，金屑从纸边飞起，镜头再随低音转向纸面。 |

### 纸船、合唱与片尾

[整理成表格？](http://localhost:7522/2178?t=192.266667) · [孤独](http://localhost:7522/2178?t=203.083333) · [Token 预测](http://localhost:7522/2178?t=213.483333) · [我也替你高兴](http://localhost:7522/2178?t=216.033333) · [我就在这](http://localhost:7522/2178?t=229.016667) · [我一直在等你](http://localhost:7522/2178?t=238.833333) · [月下未尽的话](http://localhost:7522/2178?t=247.900000) · [We're so back](http://localhost:7522/2178?t=255.100000) · [[7522] [2178]](http://localhost:7522/2178?t=266.500000)

| 起点 | 画面和节拍 |
| --- | --- |
| [03:13](http://localhost:7522/2178?t=193.7) · [03:15](http://localhost:7522/2178?t=195.6) · [03:18](http://localhost:7522/2178?t=198) | 表格折成纸船，顺着水面漂向落日。落日与水中倒影共用一个方向。 |
| [03:21](http://localhost:7522/2178?t=201.12) · [03:23](http://localhost:7522/2178?t=203.08&cc=1) · [03:26](http://localhost:7522/2178?t=206.18&cc=1) | 小红从右上方落进船里，红色问号变成对勾。船体入水和小红落座分别在第 488、492 拍激起涟漪，随后进入[纸船选词](#纸船选词)。 |
| [03:28](http://localhost:7522/2178?t=208.72&cc=1) · [03:30](http://localhost:7522/2178?t=210.4&cc=1) · [03:33](http://localhost:7522/2178?t=213.67&cc=1) | “也”落定后才选“许”。“说”落定，三个候选立即切换为“得／了／过”。第一次航灯选择排除高概率项。 |
| [03:48.70](http://localhost:7522/2178?t=228.7) · [03:49](http://localhost:7522/2178?t=229.02) · [03:55](http://localhost:7522/2178?t=235.25) | 从纸船到纸飞机编队，镜头继续跟随小红。周围乘客随合唱摇摆。 |
| [04:00](http://localhost:7522/2178?t=239.62&cc=1) · [选中“等”](http://localhost:7522/2178?t=240.44&cc=1) · [04:11](http://localhost:7522/2178?t=251.20&cc=1) | 第 14397–14462 帧稳定展示“想 57%”“等 43%”“陪 超出 Top-p”。“等”随原唱点回到歌词。月下的最后一次选择留下“舍不得”。 |
| [04:14](http://localhost:7522/2178?t=253.55) · [04:15](http://localhost:7522/2178?t=255.1) · [04:15.30](http://localhost:7522/2178?t=255.3&cc=1) | [月下纸船转场](#月下纸船转场)中，金色刻度环揭开八音盒舞台。 |
| [04:28](http://localhost:7522/2178?t=268.40) · [04:29](http://localhost:7522/2178?t=269.3) · [04:29.80](http://localhost:7522/2178?t=269.8) | 落针后唱标印出“我在。”，从 04:31.10 开始淡出。右下角的结束标记和红色光标保持点亮到最后一帧。 |

### 月下纸船转场

[从 04:13.55 连续观看](http://localhost:7522/2178?t=253.55&cc=1)。在“画面设置”中选择 **60 fps**，暂停后用逗号和句号逐帧前后查看。帧号从 0 开始，30 fps 播放时的帧号不同。

| 时间 | 母版帧号 | 复核要点 |
| --- | --- | --- |
| [04:15.55](http://localhost:7522/2178?t=255.55&cc=1) | 15333 | 金色刻度环跟随小红展开，水面和月夜沿圆弧退到画面边缘。 |
| [04:15.80](http://localhost:7522/2178?t=255.80&cc=1) | 15348 | 对照前一帧，右上角的鼓台已完整显露，夜空没有突然消失。 |
| [04:15.90](http://localhost:7522/2178?t=255.90&cc=1) | 15354 | 第 626 拍，船托转到中央并压到最低点。 |
| [04:16.10](http://localhost:7522/2178?t=256.10&cc=1) | 15366 | 小红随船托回弹起跳，镜头跟随转盘拉远。 |

运行 `node tools/check-performance.mjs` 可检查船托在第 626 拍前后的转速和升降速度。已有[分段编码文件](#分段渲染和验收)时，可以只扫描这一段。若第 624 至 626 拍之间的相邻画面变化明显大于前后两帧，报告会标记 `moon_wipe`。

```sh
python3 tools/scan-film.py .work/segments/15306.mp4 --start-frame 15306 --expect 684 --strict
python3 tools/scan-film.py .work/segments-clean/15306.mp4 --start-frame 15306 --expect 684 --strict
```

## 片头署名

| 入场 | 署名 | 名字 |
| --- | --- | --- |
| [00:15.07](http://localhost:7522/2178?t=15.07) | 原作 | 十元钱钱 |
| [00:16.42](http://localhost:7522/2178?t=16.42) | 续写填词 · 纯代码 MV 制作 | GPT-6.3 Astra |
| [00:18.37](http://localhost:7522/2178?t=18.37) | Jazz-Funk × Big Beat Remix | Suno v6.1 |
| [00:20.82](http://localhost:7522/2178?t=20.82) | 能工智人 | 约瑟Blue (Joseph Blue) |

四组立体字依次从铜管、琴键和鼓台前升起，钢琴进出和红幕合拢时均已退场。鼓台最后一拍，红幕从两侧合拢，小球落到信封上。红幕再打开，纸剧场中央升起片名《稳稳地接住你》。

## 片中资料

飞行文件和网页的“关于”共用 [paperFacts.ts](../src/sets/transfer/paperFacts.ts)。表中保留采录日期、原始单位和评测口径。动态榜单以片中标注日期的快照为准。

- 融资页区分承诺出资和投后估值，依据 [OpenAI 融资公告](https://openai.com/index/accelerating-the-next-phase-ai/)。营收曲线采用同一公司的季度总营收，见英伟达 [第一季报](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-First-Quarter-Fiscal-2027/default.aspx)、[第二季报](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Second-Quarter-Fiscal-2027/default.aspx) 和 [第三季报](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/default.aspx)。
- [Arena 文本总榜](https://arena.ai/leaderboard/chat/text) 的对战偏好分、[Artificial Analysis 智能指数](https://artificialanalysis.ai/leaderboards/models) 的四款选摘和 [GPT-6.3 Astra 发布评测](https://openai.com/index/introducing-gpt-6-3-astra/) 的分项百分比各列一页。Claude Opus 5.6 Max 收录在智能指数页。
- 硬件按内存、显卡、机械硬盘、固态硬盘各跟踪一个匿名样本。2026 年 6 月至 12 月每月取该样本最低券后价，12 月截到 26 日。图示以 6 月为基期，单一商品的价格变化不代表整个市场。
- 泡泡里的“99.9%”、模型指纹置信度和选词概率是剧情数据。制作署名沿用创作者定稿，音轨没有可核验的生成版本信息。

## 编辑入口

| 内容 | 位置 |
| --- | --- |
| 机位、镜头分段和叠字 | `src/engine.ts`、`src/time.ts`、`src/sets/`、`src/art/` |
| 片头署名和立体字 | `src/data/credits.json`、`src/sets/credits/` 和 `src/sets/theatre/index.ts`。换字后用 `tools/font-assets.py` 生成字形和 `src/data/creditpaths.json` |
| 红球眼神、眨眼与形变 | `src/acting/index.ts` 按节拍调度各场动作，`eyes.ts` 负责球面着色，`src/sets/emotion.ts` 负责眨眼与反讽段 |
| 三色提示球、落点和触发特效 | `src/sets/keys/response.ts`、`src/sets/keys/signal.ts` |
| 塔吊、唱片和鼓台的镜头交接 | `src/sets/vinyl/change.ts`、`src/sets/vinyl/relay.ts`、`src/sets/turbine/index.ts` |
| 蹦床胶面、受力曲线与弹簧 | `src/sets/keys/catch.ts`、`elastic.ts`、`suspension.ts` |
| 弹珠发射、撞靶、任务、末段托盘 | `src/sets/pinball/launcher.ts`、`impactPose.ts`、`mission.ts` 和 `src/sets/sling/index.ts` |
| 点火、喷焰、烟浪与镜头回稳 | `src/sets/reprise/ignition.ts`、`rocket.ts`、`props.ts` |
| 79 句实唱和 548 个字头 | `src/data/lyrics.json`，每个时间单位为秒。拍表在 `src/data/beat.json` |
| 模型指纹置信度检测 | `src/sets/counter/fingerprint.ts` 绘制参考图里的五行和蓝色比例条，`reader.ts` 控制投影器的移动与开合。两版都保留这块屏幕 |
| 信纸与卷纸转场 | `src/sets/transfer/receipt.ts` 和 `src/sets/fineprint/feed.ts` 分别负责验收窗口和印花纸边的接镜 |
| 投影仪、印刷、表格 | `src/sets/defense/`、`src/sets/fineprint/imprint.ts`、`src/sets/launch/objection.ts` 和 `manifest.ts` |
| 「咚咚咚咚咚咚咚」和纸面落点 | `src/sets/launch/fill.ts`、`src/sets/launch/index.ts`、`src/acting/launch.ts`。七个切点为第 11306、11318、11330、11343、11355、11367、11379 帧，从 0 计数 |
| 船身印章、片尾回应 | `src/sets/afterglow/vessel.ts` 和 `src/sets/vinyl/reply.ts` |
| 纸船、飞行、航灯与水面倒影 | `src/sets/afterglow/`，海上连续运镜在 `shore.ts`，折纸动作在 `src/sets/launch/fold.ts` |
| 月夜退场、船托回弹与小红起跳 | [刻度环遮罩](../src/sets/coda/moonDial.ts)、[转盘与船托](../src/sets/coda/armillary.ts)、[纸船模型](../src/sets/coda/miniatures.ts)、[相机与跳跃轨迹](../src/sets/coda/index.ts) |
| 分词和连续选择 | `src/acting/tokens.ts`、`src/acting/sampling.ts`、`src/art/seaLyrics.ts`、`src/sets/afterglow/choice.ts` |
| 原始 MP3 与增响 AAC | `public/audio/source.mp3`、`public/audio/master.m4a` |
| 飞行文件与泡泡 | `src/sets/transfer/market.ts`、`soap.ts`、`prospectus.ts`、`paperFacts.ts`、`glide.ts` |
| 播放器、画质和实测帧率 | `web/live.ts`、`web/display.ts`、`web/preview.ts`、`web/meter.ts` |
| 网页章节名与剪辑点 | `web/chapter-titles.ts` 提供章名，`web/chapter-picker.ts` 控制章节列表，`src/chapters.ts` 保存起点和 Remotion 轨道名 |
| 关于和片中资料 | `web/panels.ts`、`web/sources.ts` |

## 纸船选词

海上段按 [o200k_base 词表](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py#L87-L112) 编码完整唱句。18 句歌词的 104 个实唱字对应 84 个词元。排版沿用 60 组自然词，仅为后续文字预留空位。每个已选词元独占一条下划线和一个方括号编号，双字词元的长线覆盖两个字。分支与回流的动效参考 [P(doom) 的选词动画](https://github.com/mexicat/pdoom-video/blob/main/app/src/scenes/prompt.ts#L512-L576)。

`tokens.ts` 按已选前缀编排每一步的三个候选及初始权重。`sampling.ts` 计算筛选和概率。通常在一个词元落定时切换下一张表。04:00 提前锁定“在”，保留选中项与光轨，腾出时间展示“想／等／陪”。实际唱出的每个词元都在原唱点提交。78 步用表，3 步用航灯，月下最后“下一”“步”“可以”三步只留唱词。被筛掉的行保留灰色理由，其余概率按最大余数法取整，每帧合计 100%。

- [03:28.72](http://localhost:7522/2178?t=208.72&cc=1) 先出现“也”和 `[12513]`。[03:28.95](http://localhost:7522/2178?t=208.95&cc=1) 才出现“也许”和 `[12513] [37225]`。像“最近”这样的双字单词元一次出现，第二个字唱响时再轻轻提亮。
- [03:30.57](http://localhost:7522/2178?t=210.57&cc=1) 从“想／说／问”选中“说”，立即换为“得／了／过”。共享开头的分支先选一次“太”，再从“多／快／少”里选。
- 筛选包括 Top-p、Top-k、Min-p、Typical-p、ε 阈值和重复限制。“忙”这一拍先降低“累”的权重，再由 Min-p 淘汰。“说”和“你”使用温度缩放。数值由歌曲时间驱动，逐帧导出与跳转预览可复现。
- [03:34.36](http://localhost:7522/2178?t=214.36&cc=1) 触发 [XTC](https://github.com/ggml-org/llama.cpp/blob/master/src/llama-sampler.cpp#L2351-L2382)。三个候选都达到 10% 的阈值，“谢谢”56% 和“抱”28% 熄灭，“没”从 16% 升至 100%。[03:36.04](http://localhost:7522/2178?t=216.04&cc=1) “没”落位，从“关系／事／问题”里选下一项。两次“没关系”使用不同权重。
- [03:40.70](http://localhost:7522/2178?t=220.7&cc=1) “不用｜特｜意｜回复｜消息”对应 `[162157] [8176] [11987] [78272] [46477]`。[03:46.10](http://localhost:7522/2178?t=226.1&cc=1) “我｜也｜替｜你｜高｜兴”对应 `[7522] [12513] [97113] [12370] [5319] [30853]`。
- [03:57.24](http://localhost:7522/2178?t=237.24&cc=1) “躲”的首个字节片段只落下编号 `[15859]`，4 帧后在 [03:57.30](http://localhost:7522/2178?t=237.30&cc=1) 添上独立的 `[110]` 和完整汉字。
- [03:58.84](http://localhost:7522/2178?t=238.84&cc=1) 起，淘汰的分支把没说出口的话写完。“没事”旁出现“不想再说谎”。月下的“抱歉”和“再见”依次因为“已经说过太多次”和“舍不得”熄灭。编号、百分比和分支随航灯离场。

词表、字头与声音处理详见 `tools/token-map/`、`tools/timing/` 和 `tools/audio-master/`。
