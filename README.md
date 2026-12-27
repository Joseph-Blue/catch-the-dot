# 稳稳地接住你 · Catch the Dot

[![代码许可 MIT](https://img.shields.io/badge/license-MIT-27966b)](LICENSE)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-417e38)](package.json)
[![Three.js · WebGL2](https://img.shields.io/badge/Three.js-WebGL2-4264b5)](src/engine.ts)
[![Remotion · 4K 60 fps](https://img.shields.io/badge/Remotion-4K%2060%20fps-cc493d)](src/Film.tsx)

聊天框里那三个跳动的点，有一个跑了出来。

它叫小红。等一条回复的工夫，它已经踩过键盘，跳上唱片，钻进了铜管。

![《稳稳地接住你》音乐短片封面](public/cover.webp)

<p align="center">
  <a href="https://joseph-blue.github.io/catch-the-dot/"><img src="docs/icons/play.svg" width="20" height="20" align="absmiddle" alt="">&nbsp;<strong>在线播放</strong></a> &emsp;
  <a href="https://joseph-blue.github.io/catch-the-dot/#about"><img src="docs/icons/info.svg" width="20" height="20" align="absmiddle" alt="">&nbsp;关于短片</a><br>
  <a href="https://www.youtube.com/watch?v=882R1y71Ndg"><img src="docs/icons/youtube.svg" width="23" height="23" align="absmiddle" alt="">&nbsp;YouTube</a> &emsp;
  <a href="https://www.bilibili.com/video/BV1BoSVzLEcQ/"><img src="docs/icons/bilibili.svg" width="20" height="20" align="absmiddle" alt="">&nbsp;哔哩哔哩</a>
</p>

<p align="center">网页版需要 WebGL2。想直接看成片，可以选 YouTube 或哔哩哔哩。</p>

《稳稳地接住你》是一支 4 分 33 秒的中文动画 MV。Three.js 绘制场景，Remotion 逐帧渲染成片。仓库里有动画源码、音乐和字体，MP4 另行分发。

[本地播放](#本地播放) · [导出 MP4](#导出-mp4) · [修改动画](#修改动画) · [制作手册](docs/production.md)

## 本地播放

拿到 **MP4** 可以直接播放。在本机启动网页播放器需要 **Node.js 24**，实时预览还需要支持 **WebGL2** 的浏览器。

**播放器压缩包**　完整解压 `catch-the-dot-player-*.zip`。Windows 双击 `start.cmd`，macOS 或 Linux 在解压目录运行 `sh start.command`。

**源码或工程包**　在项目根目录安装依赖并启动服务。下次启动只需运行第二行。Windows PowerShell 可将 `npm` 换成 `npm.cmd`。

```sh
npm ci --include=optional
npm run preview
```

服务启动后打开 [本地播放器](http://localhost:7522/2178)，按空格播放或暂停。看完在终端按 `Ctrl+C` 关闭服务。

- 播放器优先读取 `out/` 中的成片。没有成片也能看，浏览器会实时绘制画面。查看源码改动时可直接进入[实时预览](http://localhost:7522/2178?live)。
- 有 [4K 母版](docs/production.md#试看-4k)时可直接[看 4K 成片](http://localhost:7522/2178?4k&cc=1)，没有视频文件也能[实时预览 4K](http://localhost:7522/2178?live&4k&cc=1)。两个链接都不会改写平时的画质设置。
- “下载”只在已有对应母版时出现，保存的是带字幕或无字幕的 1080p60 原文件。想要更小的 MP4，见[导出说明](#导出-mp4)。
- “画面设置”默认选中“优化模式”。播放 MP4 时，进度和帧号跟随实际显示的画面更新。实时预览优先在后台预绘，切到“标准模式”可改用主线程绘制。
- 点底栏的 **FPS** 按钮，画面左上角会显示实测帧率。HI 和 LO 记录本次连续播放期间每秒帧率的最高值和最低值。再点一次即可关闭统计。
- 在底部章节菜单按场景名跳转。按 `C` 开关字幕，`F` 全屏，`M` 静音。右上角可切换原曲和增响版。

## 导出 MP4

完整工程里有独立的导出向导。使用 **Node.js 24**，从源码绘制还需安装 **Chrome**。在工程根目录运行

```sh
npm run render
```

Windows 也可以双击 `render.cmd`，macOS 或 Linux 可运行 `sh render.command`。首次使用按提示安装依赖。导出时不用启动网页播放器。

用方向键选中菜单项，按回车确认，也可以直接按数字。按 `0` 返回上一步，已选设置会保留。按 `Q` 退出向导。

| 菜单选项 | 导出规格 |
| --- | --- |
| 手机分享 | 720p、30 fps、省流 |
| 高清播放 | 1080p、60 fps、高清 |
| 4K 大屏 | 2160p、60 fps、高清 |
| 自定义 | 540p / 720p / 1080p / 4K，30 或 60 fps，省流或高清 |

选好字幕后，有现成母版可以直接复用。改过动画就选“从源码重新绘制”。没有母版时，向导会直接使用源码。

默认先在本机测速，给出全片预计用时，等你确认后再开始。也可以跳过测速，直接导出全片或前 5 秒样片。导出中会显示进度和剩余时间。MP4 默认保存在 `out/`，同名文件自动编号。

网页里的画质、帧率和优化模式只影响播放，FPS 统计也不会出现在成片里。制作手册里有[向导和命令行示例](docs/production.md#导出向导)、[各档文件大小](docs/production.md#怎么选参数)和[给本地播放器生成多种画质的方法](docs/production.md#导出不同画质和分辨率)。

## 修改动画

| 源码 | 内容 |
| --- | --- |
| [小红的表演](src/acting/index.ts) | 眨眼、眼神和身体的伸缩 |
| [场景与镜头](src/engine.ts) | 镜头怎么跟着小红走，场景怎么衔接 |
| [节拍与歌词](src/time.ts) | 音乐、动作和字幕怎样对齐 |
| [网页播放器](web/live.ts) | 播放、逐帧查看和音轨切换 |
| [网页章节](web/chapter-titles.ts) | 底部菜单和进度条上的场景名 |
| [封面构图](tools/poster/layout.ts) | 16:9 和 4:3 的机位与片名位置，[导出高清封面](docs/production.md#导出封面) |

运行 `npm run studio` 可在 Remotion Studio 里试镜头。网页服务已启动时，在另一个终端运行 `npm run publish:preview`，再点实时预览页右上角的“新版本 ↻”，就能从当前位置看改动。

**v1.8.2** · [更新日志](CHANGELOG.md) · [发布到 GitHub Pages](docs/production.md#在线播放) · [播放和审片](docs/production.md#播放和审片) · [渲染与验收](docs/production.md#渲染与验收)

## 幕后

原作 **十元钱钱**<br>
续写填词与 MV 制作 **GPT-6.3 Astra**<br>
Jazz-Funk × Big Beat Remix **Suno v6.1**<br>
能工智人 **约瑟Blue（Joseph Blue）**

原创代码采用 [MIT 许可证](LICENSE)。音乐、歌词、成片、封面和商标各有权利归属。字体、图标和依赖的来源与许可见[第三方声明](THIRD_PARTY_NOTICES.md)。
