# Catch the Dot

《稳稳地接住你》的 Three.js 与 Remotion 音乐视频工程。目录与 npm 包名均为 `catch-the-dot`。

全长 4 分 30.72 秒，1920 × 1080，逐行 50 fps，共 13,536 帧。用 Three.js 做实体场景、材质和相机，Remotion 按绝对帧号调度渲染。整首沿用项目里的音源。

## 播放和审片

- [从头播放](http://127.0.0.1:5173/?t=0&cc=1) · [无字幕版](http://127.0.0.1:5173/?t=0&cc=0) · [实时渲染](http://127.0.0.1:5173/?live&t=0)
- 点击「字幕」或按 C 可在同一个时间点切换两个版本。播放器会记住偏好，链接里的 `cc=1` 开启字幕，`cc=0` 关闭字幕。无字幕版隐藏歌词、候选表和编号，保留琴键、片名、任务仪表、全息投影、票据、折纸表格和片尾唱标等场景内文字。
- 空格播放或暂停，方向键跳 3 秒，按住 Shift 跳 10 秒。逗号和句号逐帧查看，F 全屏，M 静音。右上角可以切换原始音源和增响版。
- [蹦床](http://127.0.0.1:5173/?t=9.86) · [纸剧场](http://127.0.0.1:5173/?t=23.18) · [打砖块](http://127.0.0.1:5173/?t=28.1) · [接信](http://127.0.0.1:5173/?t=33.2) · [唱片刮擦](http://127.0.0.1:5173/?t=67.68&cc=1) · [弹珠台](http://127.0.0.1:5173/?t=115.06) · [发条弹射](http://127.0.0.1:5173/?t=131.42) · [点火](http://127.0.0.1:5173/?t=149.36)
- [纸船选词](http://127.0.0.1:5173/?t=203.08&cc=1) · [单候选](http://127.0.0.1:5173/?t=206.18&cc=1) · [纸飞机编队](http://127.0.0.1:5173/?t=229.02) · [选中「等」](http://127.0.0.1:5173/?t=240.44&cc=1) · [八音盒](http://127.0.0.1:5173/?t=255.1)
- 播放器优先读取 `out/` 里的两支 MP4。工程包单独解压后可直接用实时模式，帧率取决于显卡。用 `?live&t=35` 可强制在 35 秒处读取实时代码。

### 这次的几个落点

| 时间 | 画面 |
| --- | --- |
| [00:49](http://127.0.0.1:5173/?t=49.62) | 绿楼升起投影，倒悬的橙城给出相反的论证 |
| [01:46](http://127.0.0.1:5173/?t=106.06) | 消息传到 99%，「落地记录」弹出，光标去点「进一步澄清」 |
| [01:58](http://127.0.0.1:5173/?t=118.54) · [02:25](http://127.0.0.1:5173/?t=145.78) | 弹珠台定义「回避」，机械臂扫描「承诺」 |
| [02:47](http://127.0.0.1:5173/?t=167.08) · [03:02](http://127.0.0.1:5173/?t=182.64) | 四枚印章、十三条票据和「不再展开」之后的「不过」 |
| [03:13](http://127.0.0.1:5173/?t=193.7) · [03:21](http://127.0.0.1:5173/?t=201.15) | 表格沿纸面折成船。球落进船里，红色问号变成对勾 |
| [03:33](http://127.0.0.1:5173/?t=213.67&cc=1) · [04:11](http://127.0.0.1:5173/?t=251.20&cc=1) | 第一次航灯选择排除高概率项，月下的最后一次留下「舍不得」 |
| [04:28](http://127.0.0.1:5173/?t=268.40) | 落针后的唱标印出「我在。」 |

## 从工程包启动

本次使用 Node.js 24、Google Chrome、FFmpeg 和 Python 3。渲染需要 WebGL2，查片的 Python 脚本用到 NumPy 和 Pillow。若系统的 Chrome 不在 `/usr/bin/google-chrome`，设置 `CHROME` 为可执行文件的完整路径。

```sh
npm ci
npm run preview
```

若预览服务已在运行，改完代码只需运行 `node tools/publish.mjs`，在网页点击刷新提示。也可用 `npm run studio` 进入 Remotion Studio。默认网页端口由 `PORT` 控制。

## 编辑入口

| 内容 | 位置 |
| --- | --- |
| 机位、镜头分段和叠字 | `src/engine.ts`、`src/time.ts`、`src/sets/`、`src/art/` |
| 红球眼神、眨眼与形变 | `src/acting/index.ts` 按节拍调度各场动作，`eyes.ts` 负责球面着色，`src/sets/emotion.ts` 负责眨眼与反讽段 |
| 蹦床胶面、受力曲线与弹簧 | `src/sets/keys/catch.ts`、`elastic.ts`、`suspension.ts` |
| 弹珠发射、撞靶、任务、末段托盘 | `src/sets/pinball/launcher.ts`、`impactPose.ts`、`mission.ts` 和 `src/sets/sling/index.ts` |
| 点火、喷焰、烟浪与镜头回稳 | `src/sets/reprise/ignition.ts`、`rocket.ts`、`props.ts` |
| 79 句实唱和 548 个字头 | `src/data/lyrics.json`，每个时间单位为秒。拍表在 `src/data/beat.json` |
| 投影仪、印刷、表格 | `src/sets/defense/`、`src/sets/fineprint/imprint.ts`、`src/sets/launch/objection.ts` 和 `manifest.ts` |
| 船身印章、片尾回应 | `src/sets/afterglow/vessel.ts` 和 `src/sets/vinyl/reply.ts` |
| 纸船、飞行、航灯与水面倒影 | `src/sets/afterglow/`，折纸动作在 `src/sets/launch/fold.ts` |
| 分词和连续选择 | `src/acting/tokens.ts`、`src/acting/sampling.ts`、`src/art/seaLyrics.ts`、`src/sets/afterglow/choice.ts` |
| 原始 MP3 与增响 AAC | `public/audio/source.mp3`、`public/audio/master.m4a` |
| 播放器与章节 | `web/live.ts`、`src/chapters.ts` |

## 纸船选词

海上段用 [o200k_base 公开词表](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py#L87-L112) 逐句编码。18 句歌词的 104 个实唱字对应 84 个底层词元。画面按唱词分成 60 组，其中 32 组双字、6 组三字。跨越多个词元的词组按原顺序用加号列出所有编号，例如「没关系」的 `14612+51746`。每组先以灰色整词预显，唱到首字时落定，再随各字的实唱轻微点亮。分支和回流的表现参考 [P(doom) 的选词动画](https://github.com/mexicat/pdoom-video/blob/main/app/src/scenes/prompt.ts#L512-L576)。

`tokens.ts` 按叙事编排候选词组和原始权重。`sampling.ts` 在每个词组的三条路径上计算筛选结果。连续唱句里，上一组落定时下一组即出现。55 组用表，3 组用航灯，最后「下一步」「可以」只留唱词。灰项只显示原因。其余权重用最大余数法显示为整数百分比，每帧合计 100%。

- 常规选词用 Top-p、Top-k、Min-p、Typical-p、ε 阈值和重复限制。「忙」这一组先降低「累」的权重，再由 Min-p 淘汰。「说得」和「你」使用温度缩放。这些数值由歌曲时间驱动，逐帧导出与跳转预览可复现。
- [03:34.36](http://127.0.0.1:5173/?t=214.36&cc=1) 触发 [llama.cpp 的 XTC 筛选规则](https://github.com/ggml-org/llama.cpp/blob/master/src/llama-sampler.cpp#L2351-L2382)。阈值为 10%，达到阈值的词组中只保留概率最低的一组，同时保留低于阈值的组。本次三组全部达到阈值，「谢谢」56% 和「抱歉」28% 熄灭，「没关系」从 16% 变成 100%。
- [03:58.80](http://127.0.0.1:5173/?t=238.84&cc=1) 开始出现角色自己的理由。「没事」旁写着「不想再说谎」。月下的「抱歉」和「再见」依次因为「已经说过太多次」和「舍不得」熄灭。最后的编号、百分比和分支随航灯离场。

词表、字头与声音处理详见 `tools/token-map/`、`tools/timing/` 和 `tools/audio-master/`。

## 渲染与验收

从项目根目录执行。Remotion 提供 `MV`、`Clean`、`MV-4K`、`Clean-4K` 和 `Draft` 五个合成。以下命令生成两版 1080p50 文件，帧序列分别写入 `.work/master/` 和 `.work/master-clean/`，请为帧序列和成片留足磁盘空间。本机采用每批 5 个渲染线程。内存较小时可调低 JOBS。多进程并行打包时可设 `NO_CACHE=1`。

```sh
npm run typecheck
node tools/check-spoken.mjs
node tools/check-elastic.mjs
python3 tools/timing/check.py
JOBS=5 node tools/take.mjs 0-13536
python3 tools/master.py encode --jobs 4
python3 tools/master.py mux
python3 tools/scan-film.py .work/review.mp4 --final --report .work/scan/final.json
ID=Clean JOBS=5 node tools/take.mjs 0-13536
python3 tools/master.py encode --clean --jobs 4
python3 tools/master.py mux --clean
python3 tools/scan-film.py .work/review-clean.mp4 --final --report .work/scan/clean.json
```

`take.mjs` 接受多个左闭右开的帧范围。局部修改时可只重渲对应帧，再用 `python3 tools/master.py encode 1405` 等指令重编包含改动的段。编码段起点列在 `tools/master.py` 的 CUTS。母版使用 H.264、BT.709、CRF 16，复用增响版 AAC。检查完成后更新输出文件。

```sh
mkdir -p out
mv .work/review.mp4 'out/稳稳地接住你 - MV.mp4'
mv .work/review-clean.mp4 'out/稳稳地接住你 - 无字幕.mp4'
node tools/subtitles.mjs
node tools/poster/export.mjs
python3 tools/board.py --movie
node tools/check-player.mjs
```

播放器测试在本机独立端口运行，检查暂停、全屏、换源、逐帧定位、连续开关字幕、窄屏布局以及没有成片时的实时预览。图像记录写入 `.work/player-test/`。

工程包保留全部源文件、原始音频、增响音频、字形与授权。成片、依赖目录和可再生成的中间帧另存。
