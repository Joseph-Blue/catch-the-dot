# 稳稳地接住你 · Catch the Dot

[![代码许可 MIT](https://img.shields.io/badge/license-MIT-27966b)](LICENSE)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-417e38)](package.json)
[![Three.js · WebGL2](https://img.shields.io/badge/Three.js-WebGL2-4264b5)](src/engine.ts)
[![Remotion · 4K 60 fps](https://img.shields.io/badge/Remotion-4K%2060%20fps-cc493d)](src/Film.tsx)

聊天框里那三个跳动的点，有一个跑了出来。

它叫小红。等一条回复的工夫，它已经踩过键盘，跳上唱片，钻进了铜管。

![《稳稳地接住你》音乐短片封面](public/cover.webp)

<p align="center">
  <a href="https://joseph-blue.github.io/catch-the-dot/"><img src="docs/icons/play.svg" width="20" height="20" align="absmiddle" alt="">&nbsp;<strong>在线网页版预览</strong></a> &emsp;
  <a href="https://joseph-blue.github.io/catch-the-dot/#about"><img src="docs/icons/info.svg" width="20" height="20" align="absmiddle" alt="">&nbsp;关于短片</a><br>
  <a href="https://www.youtube.com/watch?v=882R1y71Ndg"><img src="docs/icons/youtube.svg" width="23" height="23" align="absmiddle" alt="">&nbsp;YouTube</a> &emsp;
  <a href="https://www.bilibili.com/video/BV1BoSVzLEcQ/"><img src="docs/icons/bilibili.svg" width="20" height="20" align="absmiddle" alt="">&nbsp;哔哩哔哩</a>
</p>

<p align="center">网页版需要 WebGL2。想直接看成片，可以选 YouTube 或哔哩哔哩。</p>

《稳稳地接住你》是一支 4 分 33 秒的中文动画 MV。Three.js 绘制场景，Remotion 逐帧渲染成片。仓库里有动画源码、音乐和字体，MP4 另行分发。

[本地播放](#本地播放) · [导出 MP4](#导出-mp4) · [修改动画](#修改动画) · [制作手册](docs/production.md)

<details>
<summary>按章节观看 · 全部 32 章</summary>

点击时间，在网页版打开对应章节。

| 起点 | 章节 | 起点 | 章节 |
| --- | --- | --- | --- |
| [00:00.000](https://joseph-blue.github.io/catch-the-dot/?t=0.000000) | 梦开始的地方 | [02:11.417](https://joseph-blue.github.io/catch-the-dot/?t=131.416667) | 弹射起步 |
| [00:14.967](https://joseph-blue.github.io/catch-the-dot/?t=14.966667) | 爵士乐团 | [02:14.683](https://joseph-blue.github.io/catch-the-dot/?t=134.683333) | 叠甲和降智 |
| [00:23.183](https://joseph-blue.github.io/catch-the-dot/?t=23.183333) | 纸剧场 | [02:27.733](https://joseph-blue.github.io/catch-the-dot/?t=147.733333) | 3，2，1，点火 |
| [00:28.100](https://joseph-blue.github.io/catch-the-dot/?t=28.100000) | 打砖块 | [02:35.883](https://joseph-blue.github.io/catch-the-dot/?t=155.883333) | 转折点 |
| [00:33.200](https://joseph-blue.github.io/catch-the-dot/?t=33.200000) | 节奏游戏 | [02:44.033](https://joseph-blue.github.io/catch-the-dot/?t=164.033333) | 需要注意的是 |
| [00:37.450](https://joseph-blue.github.io/catch-the-dot/?t=37.450000) | 发版 | [03:00.317](https://joseph-blue.github.io/catch-the-dot/?t=180.316667) | 防御性文本地狱 |
| [00:41.233](https://joseph-blue.github.io/catch-the-dot/?t=41.233333) | 谄媚 | [03:08.033](https://joseph-blue.github.io/catch-the-dot/?t=188.033333) | 咚咚咚咚咚咚咚 |
| [00:49.433](https://joseph-blue.github.io/catch-the-dot/?t=49.433333) | 反重力摩天楼 | [03:12.267](https://joseph-blue.github.io/catch-the-dot/?t=192.266667) | 整理成表格？ |
| [01:01.967](https://joseph-blue.github.io/catch-the-dot/?t=61.966667) | 跑酷 | [03:23.083](https://joseph-blue.github.io/catch-the-dot/?t=203.083333) | 孤独 |
| [01:06.250](https://joseph-blue.github.io/catch-the-dot/?t=66.250000) | 打碟 | [03:33.483](https://joseph-blue.github.io/catch-the-dot/?t=213.483333) | Token 预测 |
| [01:12.417](https://joseph-blue.github.io/catch-the-dot/?t=72.416667) | 唱针大逃杀 | [03:36.033](https://joseph-blue.github.io/catch-the-dot/?t=216.033333) | 我也替你高兴 |
| [01:23.900](https://joseph-blue.github.io/catch-the-dot/?t=83.900000) | 铜管大回旋 | [03:49.017](https://joseph-blue.github.io/catch-the-dot/?t=229.016667) | 我就在这 |
| [01:35.383](https://joseph-blue.github.io/catch-the-dot/?t=95.383333) | 99% | [03:58.833](https://joseph-blue.github.io/catch-the-dot/?t=238.833333) | 我一直在等你 |
| [01:48.500](https://joseph-blue.github.io/catch-the-dot/?t=108.500000) | AI 泡沫 | [04:07.900](https://joseph-blue.github.io/catch-the-dot/?t=247.900000) | 月下未尽的话 |
| [01:55.067](https://joseph-blue.github.io/catch-the-dot/?t=115.066667) | 三维弹球 | [04:15.100](https://joseph-blue.github.io/catch-the-dot/?t=255.100000) | We're so back |
| [02:01.617](https://joseph-blue.github.io/catch-the-dot/?t=121.616667) | 星际过山车 | [04:26.500](https://joseph-blue.github.io/catch-the-dot/?t=266.500000) | [7522] [2178] |

</details>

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
- 底栏的画面设置按钮显示当前参数，默认是 `1080P 60 优化`。播放 MP4 时，进度和帧号跟随实际显示的画面更新。实时预览优先在后台预绘，切到“标准模式”可改用主线程绘制。
- 点底栏的 **FPS** 按钮，画面左上角会显示实测帧率。HI 和 LO 记录本次连续播放期间每秒帧率的最高值和最低值。再点一次即可关闭统计。
- 点击底栏的章节名，滚动列表或用上下键选章，按回车跳转。按 `C` 开关字幕，`F` 全屏，`M` 静音。网页使用增响版音轨。
- 右键单击画面可复制当前帧号或提交号短哈希、下载 PNG 截图。右上角的问号和信息图标分别打开快捷键说明和“关于”。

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
| [网页播放器](web/live.ts) | 播放、逐帧查看和全屏控制 |
| [网页章节](web/chapter-titles.ts) | [章节列表](web/chapter-picker.ts)和进度条共用的章名 |
| [封面构图](tools/poster/layout.ts) | 16:9 和 4:3 的机位与片名位置，[导出高清封面](docs/production.md#导出封面) |

运行 `npm run studio` 可在 Remotion Studio 里试镜头。网页服务已启动时，在另一个终端运行 `npm run publish:preview`，再点实时预览页右上角的“新版本 ↻”，就能从当前位置看改动。

**v1.8.3** · [更新日志](CHANGELOG.md) · [发布到 GitHub Pages](docs/production.md#在线播放) · [播放和审片](docs/production.md#播放和审片) · [渲染与验收](docs/production.md#渲染与验收)

## 幕后

原作 **十元钱钱**<br>
续写填词与 MV 制作 **GPT-6.3 Astra**<br>
Jazz-Funk × Big Beat Remix **Suno v6.1**<br>
能工智人 **约瑟Blue（Joseph Blue）**

原创代码采用 [MIT 许可证](LICENSE)。音乐、歌词、成片、封面和商标各有权利归属。字体、图标和依赖的来源与许可见[第三方声明](THIRD_PARTY_NOTICES.md)。
