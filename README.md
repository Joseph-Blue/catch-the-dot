# Catch the Dot

《稳稳地接住你》的 Three.js 与 Remotion 音乐视频工程。目录与 npm 包名均为 `catch-the-dot`。

全长 4 分 30.72 秒，1920 × 1080，逐行 50 fps，共 13,536 帧。用 Three.js 做实体场景、材质和相机，Remotion 按绝对帧号调度渲染。整首沿用项目里的音源。

## 片头署名

| 入场 | 署名 | 名字 |
| --- | --- | --- |
| [00:15.02](http://127.0.0.1:5173/?t=15.02) | 原作 | 十元钱钱 |
| [00:17.04](http://127.0.0.1:5173/?t=17.04) | 续写填词 · 纯代码 MV 制作 | GPT-6.3 Astra |
| [00:19.10](http://127.0.0.1:5173/?t=19.10) | Jazz-Funk × Big Beat Remix | Suno v6.1 |
| [00:21.14](http://127.0.0.1:5173/?t=21.14) | 能工智人 | 约瑟Blue (Joseph Blue) |

四组立体字随乐器依次入场。鼓台最后一拍，红幕从两侧合拢，小球落到信封上。红幕再打开，纸剧场中央升起片名《稳稳地接住你》。

## 播放和审片

- [从头播放](http://127.0.0.1:5173/?t=0&cc=1) · [无字幕版](http://127.0.0.1:5173/?t=0&cc=0) · [实时渲染](http://127.0.0.1:5173/?live&t=0)
- 点击「字幕」或按 C 可在同一个时间点切换两个版本。播放器会记住偏好，链接里的 `cc=1` 开启字幕，`cc=0` 关闭字幕。无字幕版隐藏歌词、候选表和编号，保留琴键、署名、片名、任务仪表、全息投影、票据、折纸表格和片尾唱标等场景内文字。
- 空格播放或暂停，方向键跳 3 秒，按住 Shift 跳 10 秒。逗号和句号逐帧查看，F 全屏，M 静音。右上角可以切换原始音源和增响版。
- [蹦床](http://127.0.0.1:5173/?t=9.86) · [纸剧场](http://127.0.0.1:5173/?t=23.18) · [打砖块](http://127.0.0.1:5173/?t=28.1) · [接信](http://127.0.0.1:5173/?t=33.2) · [唱片刮擦](http://127.0.0.1:5173/?t=67.68&cc=1) · [弹珠台](http://127.0.0.1:5173/?t=115.06) · [发条弹射](http://127.0.0.1:5173/?t=131.42) · [点火](http://127.0.0.1:5173/?t=149.36)
- [纸船选词](http://127.0.0.1:5173/?t=203.08&cc=1) · [单候选](http://127.0.0.1:5173/?t=206.18&cc=1) · [纸飞机编队](http://127.0.0.1:5173/?t=229.02) · [选中「等」](http://127.0.0.1:5173/?t=240.44&cc=1) · [八音盒](http://127.0.0.1:5173/?t=255.1)
- 播放器优先读取 `out/` 里的两支 MP4。工程包单独解压后可直接用实时模式，帧率取决于显卡。用 `?live&t=35` 可强制在 35 秒处读取实时代码。

### 镜头索引

| 时间 | 画面 |
| --- | --- |
| [00:05](http://127.0.0.1:5173/?t=4.82) · [00:31](http://127.0.0.1:5173/?t=31.34) | 小球落向键帽。击中「解释」时摄影机降到砖块旁 |
| [00:49](http://127.0.0.1:5173/?t=49.62) | 绿楼升起投影，倒悬的橙城给出相反的论证 |
| [01:09](http://127.0.0.1:5173/?t=68.60) · [01:44](http://127.0.0.1:5173/?t=104.58) | 镜头落到唱针旁再抬起。验收台缩成信纸，小球离开窗口 |
| [01:46](http://127.0.0.1:5173/?t=106.06) | 消息传到 99%，「落地记录」弹出，光标去点「进一步澄清」 |
| [01:58](http://127.0.0.1:5173/?t=118.54) · [02:25](http://127.0.0.1:5173/?t=145.78) | 弹珠台定义「回避」。唱到「具体地去分析」，左侧全息屏显示五行模型指纹置信度 |
| [02:47](http://127.0.0.1:5173/?t=167.08) · [03:02](http://127.0.0.1:5173/?t=182.64) | 印过字的纸从小球脚下卷走，露出十三条票据。说完「不再展开」又接上「不过」 |
| [03:13](http://127.0.0.1:5173/?t=193.7) · [03:21](http://127.0.0.1:5173/?t=201.15) | 表格沿纸面折成船。球落进船里，红色问号变成对勾 |
| [03:28](http://127.0.0.1:5173/?t=208.72&cc=1) · [03:30](http://127.0.0.1:5173/?t=210.4&cc=1) | 「也」落定后才选「许」。「说」落定，三个候选立即切换为「得／了／过」 |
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
| 片头署名和立体字 | `src/data/credits.json`、`src/sets/credits/` 和 `src/sets/theatre/index.ts`。换字后用 `tools/font-assets.py` 生成字形和 `src/data/creditpaths.json` |
| 红球眼神、眨眼与形变 | `src/acting/index.ts` 按节拍调度各场动作，`eyes.ts` 负责球面着色，`src/sets/emotion.ts` 负责眨眼与反讽段 |
| 蹦床胶面、受力曲线与弹簧 | `src/sets/keys/catch.ts`、`elastic.ts`、`suspension.ts` |
| 弹珠发射、撞靶、任务、末段托盘 | `src/sets/pinball/launcher.ts`、`impactPose.ts`、`mission.ts` 和 `src/sets/sling/index.ts` |
| 点火、喷焰、烟浪与镜头回稳 | `src/sets/reprise/ignition.ts`、`rocket.ts`、`props.ts` |
| 79 句实唱和 548 个字头 | `src/data/lyrics.json`，每个时间单位为秒。拍表在 `src/data/beat.json` |
| 模型指纹置信度检测 | `src/sets/counter/fingerprint.ts` 绘制参考图里的五行和蓝色比例条，`reader.ts` 控制投影器的移动与开合。两版都保留这块屏幕 |
| 信纸与卷纸转场 | `src/sets/transfer/receipt.ts` 和 `src/sets/fineprint/feed.ts` 分别负责验收窗口和印花纸边的接镜 |
| 投影仪、印刷、表格 | `src/sets/defense/`、`src/sets/fineprint/imprint.ts`、`src/sets/launch/objection.ts` 和 `manifest.ts` |
| 船身印章、片尾回应 | `src/sets/afterglow/vessel.ts` 和 `src/sets/vinyl/reply.ts` |
| 纸船、飞行、航灯与水面倒影 | `src/sets/afterglow/`，海上连续运镜在 `shore.ts`，折纸动作在 `src/sets/launch/fold.ts` |
| 分词和连续选择 | `src/acting/tokens.ts`、`src/acting/sampling.ts`、`src/art/seaLyrics.ts`、`src/sets/afterglow/choice.ts` |
| 原始 MP3 与增响 AAC | `public/audio/source.mp3`、`public/audio/master.m4a` |
| 播放器与章节 | `web/live.ts`、`src/chapters.ts` |

## 纸船选词

海上段按 [o200k_base 词表](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py#L87-L112) 编码完整唱句。18 句歌词的 104 个实唱字对应 84 个词元。排版沿用 60 组自然词，每组先留位置，逐个词元填入已选文字和编号。每组编号用方括号包住，后续编号落定时才补逗号和空格。分支与回流的动效参考 [P(doom) 的选词动画](https://github.com/mexicat/pdoom-video/blob/main/app/src/scenes/prompt.ts#L512-L576)。

`tokens.ts` 按已选前缀编排每一步的三个候选及初始权重。`sampling.ts` 计算筛选和概率。连续唱句里，一个词元落定的同一帧就换上下一张表。78 步用表，3 步用航灯，月下最后「下一」「步」「可以」三步只留唱词。被筛掉的行保留灰色理由，其余概率按最大余数法取整，每帧合计 100%。

- [03:28.72](http://127.0.0.1:5173/?t=208.72&cc=1) 先出现「也」和 `[12513]`。[03:28.94](http://127.0.0.1:5173/?t=208.94&cc=1) 才出现「也许」和 `[12513, 37225]`。像「最近」这样的双字单词元一次出现，第二个字唱响时再轻轻提亮。
- [03:30.56](http://127.0.0.1:5173/?t=210.56&cc=1) 从「想／说／问」选中「说」，立即换为「得／了／过」。共享开头的分支先选一次「太」，再从「多／快／少」里选。
- 筛选包括 Top-p、Top-k、Min-p、Typical-p、ε 阈值和重复限制。「忙」这一拍先降低「累」的权重，再由 Min-p 淘汰。「说」和「你」使用温度缩放。数值由歌曲时间驱动，逐帧导出与跳转预览可复现。
- [03:34.36](http://127.0.0.1:5173/?t=214.36&cc=1) 触发 [XTC](https://github.com/ggml-org/llama.cpp/blob/master/src/llama-sampler.cpp#L2351-L2382)。三个候选都达到 10% 的阈值，「谢谢」56% 和「抱」28% 熄灭，「没」从 16% 升至 100%。[03:36.04](http://127.0.0.1:5173/?t=216.04&cc=1) 「没」落位，从「关系／事／问题」里选下一项。两次「没关系」使用不同权重。
- [03:57.24](http://127.0.0.1:5173/?t=237.24&cc=1) 「躲」的首个字节片段只落下编号 `[15859]`，编号变为 `[15859, 110]` 才显示完整汉字。
- [03:58.80](http://127.0.0.1:5173/?t=238.84&cc=1) 起，淘汰的分支把没说出口的话写完。「没事」旁出现「不想再说谎」。月下的「抱歉」和「再见」依次因为「已经说过太多次」和「舍不得」熄灭。编号、百分比和分支随航灯离场。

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
