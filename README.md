# 稳稳地接住你 · Catch the Dot

[![代码许可 MIT](https://img.shields.io/badge/license-MIT-27966b)](LICENSE)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-417e38)](package.json)
[![Three.js · WebGL2](https://img.shields.io/badge/Three.js-WebGL2-4264b5)](src/engine.ts)
[![Remotion · 4K 60 fps](https://img.shields.io/badge/Remotion-4K%2060%20fps-cc493d)](src/Film.tsx)

你有没有盯着聊天框里那三个跳动的小点，等过一句回复？

我们把其中一个点涂成红色，叫它「小红」，给它一双眼睛，再给它一整首歌的时间。

![《稳稳地接住你》音乐短片封面](public/cover.webp)

这是一支用代码做的中文动画 MV。小红的每一次眨眼、起跳和落地，都写在乐曲的节拍里。你可以在浏览器里看完整部短片，也可以打开源码，试试改一个动作，看看它怎么跟着鼓点跳。

## 先看一遍

准备好 **Node.js 24** 和支持 **WebGL2** 的浏览器。在项目目录打开终端，运行

```sh
npm ci --include=optional
npm run preview
```

打开 [本地播放器](http://localhost:7522/2178)，按空格开始播放。看完回到终端，按 `Ctrl+C` 关闭服务。

- **Windows** 用户可以在 PowerShell 里把 `npm` 换成 `npm.cmd`。
- **已经拿到播放器压缩包？** 完整解压后，Windows 双击 `start.cmd`，macOS 或 Linux 运行 `sh start.command`。有 Node.js 就能打开，可以跳过上面两条命令。
- **想换个听法？** 右上角可以切换原曲和增响版。按 `C` 开关字幕，按 `F` 全屏，按 `M` 静音。

仓库里有画面代码、音乐和字体。第一次打开时，Three.js 会在本机实时画出每一帧。已有成片放在 `out/` 时，播放器优先播放视频。想直接看代码的效果，可以进[实时预览](http://localhost:7522/2178?live)。

## 想看看它是怎么做的？

| 从这里开始 | 你能改什么 |
| --- | --- |
| [小红的表演](src/acting/index.ts) | 眨眼、眼神和身体的伸缩 |
| [场景与镜头](src/engine.ts) | 镜头怎么跟着小红走，场景怎么衔接 |
| [节拍与歌词](src/time.ts) | 音乐、动作和字幕怎样对齐 |
| [网页播放器](web/live.ts) | 播放、逐帧查看和音轨切换 |
| [封面构图](tools/poster/layout.ts) | 给 16:9 和 4:3 分别摆好镜头与片名，按需[导出高清封面](docs/production.md#导出封面) |

运行 `npm run studio` 可以在 Remotion Studio 里试镜头。想在播放器里看改动，运行 `npm run publish:preview`，再点网页右上角的「新版本 ↻」。

**v1.7.1** · [更新日志](CHANGELOG.md) · [制作手册与导出方法](docs/production.md#渲染与验收) · [关于短片](http://localhost:7522/2178/about)

## 幕后

原作 **十元钱钱**<br>
续写填词与 MV 制作 **GPT-6.3 Astra**<br>
Jazz-Funk × Big Beat Remix **Suno v6.1**<br>
能工智人 **约瑟Blue（Joseph Blue）**

原创代码采用 [MIT 许可证](LICENSE)。音乐、歌词、成片、封面和商标各有权利归属。字体、图标和依赖的来源与许可见[第三方声明](THIRD_PARTY_NOTICES.md)。
