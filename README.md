# Catch the Dot

《稳稳地接住你》的 Three.js 与 Remotion 音乐视频工程。目录与 npm 包名均为 `catch-the-dot`。

成片长 4 分 33 秒，1920 × 1080，逐行 60 fps，每版 16,380 帧。音轨长 4 分 30.72 秒，最后 2.28 秒留给唱标和光标。用 Three.js 做实体场景、材质和相机，Remotion 按绝对帧号调度渲染。整首沿用项目里的音源。

## 片头署名

| 入场 | 署名 | 名字 |
| --- | --- | --- |
| [00:15.07](http://localhost:7522/2178?t=15.07) | 原作 | 十元钱钱 |
| [00:16.42](http://localhost:7522/2178?t=16.42) | 续写填词 · 纯代码 MV 制作 | GPT-6.3 Astra |
| [00:18.37](http://localhost:7522/2178?t=18.37) | Jazz-Funk × Big Beat Remix | Suno v6.1 |
| [00:20.82](http://localhost:7522/2178?t=20.82) | 能工智人 | 约瑟Blue (Joseph Blue) |

四组立体字依次从铜管、琴键和鼓台前升起，钢琴进出和红幕合拢时均已退场。鼓台最后一拍，红幕从两侧合拢，小球落到信封上。红幕再打开，纸剧场中央升起片名《稳稳地接住你》。

## 播放和审片

[http://localhost:7522/2178](http://localhost:7522/2178) 是一句藏在地址里的「我在」。在工程使用的 `o200k_base` 词表中，「我」对应端口 `7522`，「在」对应路径 `2178`。跳到指定时间或切换字幕时，地址里仍会保留 `/2178`。

- [从头播放](http://localhost:7522/2178?t=0&cc=1) · [无字幕版](http://localhost:7522/2178?t=0&cc=0) · [实时渲染](http://localhost:7522/2178?live&t=0)
- 点击「字幕」或按 C 可在同一个时间点切换两个版本。播放器会记住偏好，链接里的 `cc=1` 开启字幕，`cc=0` 关闭字幕。无字幕版隐藏歌词、候选表和编号，保留琴键、署名、片名、任务仪表、全息投影、票据、折纸表格和片尾唱标等场景内文字。
- 空格播放或暂停，方向键跳 3 秒，按住 Shift 跳 10 秒。逗号和句号按当前帧率退、进一帧，F 全屏，M 静音。右上角可以切换原始音源和增响版。鼠标点击操作后可直接使用快捷键。
- 齿轮内可选高清或省流、1080p / 720p / 540p、60 或 30 fps。字幕和无字幕各 12 档，默认高清 1080p60。设置和字幕偏好会保留。实时渲染可调整分辨率和目标帧率。
- 进度条下方的帧号从 0 开始，按当前播放帧率计数。右侧显示最近一秒的实测 FPS。全屏播放时，鼠标静止 0.5 秒会收起控制栏，移动鼠标即可唤回。
- [关于 Catch the Dot](http://localhost:7522/2178/about) 收录封面、片头署名、技术参数和片中数据。展开「片中数据与出处」可以读全飞过的文件。
- [蹦床](http://localhost:7522/2178?t=9.86) · [纸剧场](http://localhost:7522/2178?t=23.18) · [打砖块](http://localhost:7522/2178?t=28.1) · [接信](http://localhost:7522/2178?t=33.2) · [唱片刮擦](http://localhost:7522/2178?t=67.68&cc=1) · [弹珠台](http://localhost:7522/2178?t=115.06) · [发条弹射](http://localhost:7522/2178?t=131.42) · [点火](http://localhost:7522/2178?t=149.36)
- [纸船选词](http://localhost:7522/2178?t=203.08&cc=1) · [单候选](http://localhost:7522/2178?t=206.18&cc=1) · [纸飞机编队](http://localhost:7522/2178?t=229.02) · [选中「等」](http://localhost:7522/2178?t=240.44&cc=1) · [八音盒](http://localhost:7522/2178?t=255.1)
- 播放器优先读取 `out/` 里的两支 MP4。工程包单独解压后可直接用实时模式，帧率取决于显卡。用 `?live&t=35` 可强制在 35 秒处读取实时代码。

### v1.7.1 月下纸船

[04:13.55 从「我下一步可以」看起](http://localhost:7522/2178?t=253.55&cc=1) · [04:15.30 看八音盒起转](http://localhost:7522/2178?t=255.3&cc=1)

刻度环随小红移动，扩到画面最远的角，月光和水面沿圆弧退场。船托接上转盘的速度，小红压下底座，在第 626 拍起跳。成片检查会复查第 624–626 拍，防止残留的夜空在一帧中消失。

### v1.7.0 审片位置

下列帧号按 60 fps 母版计数。打开带时间的链接可以从动作开始前审片。

| 起点 | 画面和节拍 |
| --- | --- |
| [00:00](http://localhost:7522/2178?t=0) · [00:03.55](http://localhost:7522/2178?t=3.55) | 小红落下时键帽下沉，发送键的回波展开成消息窗。显示器和键盘铭牌采用 [OpenAI 标志](https://openai.com/brand/)。小红沿弧线落上第一颗圆点，三次落点依次亮起红、黄、绿三色的双环、星芒和碎光。 |
| [00:27](http://localhost:7522/2178?t=27) · [00:57](http://localhost:7522/2178?t=57.18) · [01:16](http://localhost:7522/2178?t=76.03) | 信封跟着红幕滑入砖墙，塔吊的金环接上轨道，金柱收进唱片沟槽。 |
| [01:34](http://localhost:7522/2178?t=93.45) · [01:43](http://localhost:7522/2178?t=101.96) | 铜管的末三击落在第 5637、5661、5673 帧。「说错」与「做错」之间，小红踩到飞机折痕再起跳。 |
| [01:48](http://localhost:7522/2178?t=107.7) · [01:54](http://localhost:7522/2178?t=113.8) | 资本、算力和承诺膨胀又破灭。留一颗装着纸飞机的小泡泡，机翼在晚霞和弹珠台之间掠过。 |
| [02:20](http://localhost:7522/2178?t=139.55) · [02:23](http://localhost:7522/2178?t=142.55) | 透过齿轮和放大镜看到下一场。保留 01:31、02:14 的近景、文件掠镜和 03:08 的七连击。 |
| [02:37](http://localhost:7522/2178?t=157.32) | 32 次「你」加速、加大震幅，镜头位置与视场角固定。 |
| [03:15](http://localhost:7522/2178?t=195.6) · [03:21](http://localhost:7522/2178?t=201.12) | 纸船落水，小红从右上方沿抛物线落进船里。落日和水面的镜像共用一个方向。船体和小红的两次触水响应分别从第 488、492 拍展开。 |
| [03:55](http://localhost:7522/2178?t=235.25) · [04:00](http://localhost:7522/2178?t=239.62&cc=1) | 周围的乘客跟着合唱摇摆。第 14397–14462 帧稳定展示「想 57%」「等 43%」「陪 超出 Top-p」，「等」随原唱点回到歌词。 |
| [04:14](http://localhost:7522/2178?t=253.55) · [04:29](http://localhost:7522/2178?t=269.3) | 月下的纸船收拢成八音盒上的小船，金色刻度环揭开舞台。唱标从 04:31.10 淡出，右下角 `<|endoftext|>|` 保持点亮到最后一帧。 |

#### 片中资料

飞行文件和网页的「关于」共用 [paperFacts.ts](src/sets/transfer/paperFacts.ts)。表中保留采录日期、原始单位和评测口径。动态榜单以片中标注日期的快照为准。

- 融资页区分承诺出资和投后估值，依据 [OpenAI 融资公告](https://openai.com/index/accelerating-the-next-phase-ai/)。营收曲线采用同一公司的季度总营收，见英伟达 [第一季报](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-First-Quarter-Fiscal-2027/default.aspx)、[第二季报](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Second-Quarter-Fiscal-2027/default.aspx) 和 [第三季报](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/default.aspx)。
- [Arena 文本总榜](https://arena.ai/leaderboard/chat/text) 的对战偏好分、[Artificial Analysis 智能指数](https://artificialanalysis.ai/leaderboards/models) 的四款选摘和 [GPT-6.3 Astra 发布评测](https://openai.com/index/introducing-gpt-6-3-astra/) 的分项百分比各列一页。Claude Opus 5.6 Max 收录在智能指数页。
- 硬件按内存、显卡、机械硬盘、固态硬盘各跟踪一个匿名样本。2026 年 6 月至 12 月每月取该样本最低券后价，12 月截到 26 日。图示以 6 月为基期，单一商品的价格变化不代表整个市场。
- 泡泡里的「99.9%」、模型指纹置信度和选词概率是剧情数据。制作署名沿用创作者定稿，音轨没有可核验的生成版本信息。

### v1.6.0 审片位置

- [00:03.55](http://localhost:7522/2178?t=3.55) 红球逐个踩亮对话框里的三颗圆点。双环、星芒和碎光依次出现。下方的短灯记下每次落点。
- [01:02](http://localhost:7522/2178?t=62) 塔吊松钩后，镜头跟着球落向唱片。换景时利用发光的舞台边框，把城市收进唱机房。
- [01:18](http://localhost:7522/2178?t=78) 唱片中心打开，鼓台从唱标里露出来。两台相机交接时，共用同一颗红球的画面位置和大小。
- [01:22](http://localhost:7522/2178?t=82) 红球踩鼓跃起，镶金的青色幕布落下，背后露出铜管。球沿原来的方向飞向喇叭口。
- [01:54.70](http://localhost:7522/2178?t=114.7) 纸飞机带画面进入弹珠台。[02:43.60](http://localhost:7522/2178?t=163.6) 航空信纸从星空飘进印刷机。
- [03:18](http://localhost:7522/2178?t=198) 折好的纸船顺着水面漂向落日。[03:48.70](http://localhost:7522/2178?t=228.7) 从船到纸飞机编队，镜头继续跟着红球走。

### v1.5.0 审片位置

- [00:01](http://localhost:7522/2178?t=1) 键盘铭牌改为 `CODEX AGENT`。前奏由琴键、蹦床和喇叭的运动带出下一镜，钢琴进出时只跟随一颗红球。
- [01:42.82](http://localhost:7522/2178?t=102.82&cc=1) 和 [01:44.50](http://localhost:7522/2178?t=104.50&cc=1) 在「说错」「做错」两处检查圆台回弹、纸飞机和文件夹的间隙。
- [02:25.78](http://localhost:7522/2178?t=145.78) 指纹投影中 `gpt-6.2-astra` 占 36.2%。[02:40](http://localhost:7522/2178?t=160&cc=1) 绕行星时留出完整星空。[02:50](http://localhost:7522/2178?t=170&cc=1) 细红线在票据上跟唱，按 C 可隐藏。
- [03:08](http://localhost:7522/2178?t=187.8) 七连击从第 460 拍开始。前四下沿中轴切近，后三下逐级拉远。第七下纸张接住小球，金屑从纸边飞起，镜头再随低音转向纸面。
- [04:29.80](http://localhost:7522/2178?t=269.8) 「我在。」落印后，右下角亮起 `<|endoftext|>|` 和红色光标。

### 镜头索引

| 时间 | 画面 |
| --- | --- |
| [00:05](http://localhost:7522/2178?t=4.82) · [00:31](http://localhost:7522/2178?t=31.34) | 小球落向键帽。击中「解释」时摄影机降到砖块旁 |
| [00:49](http://localhost:7522/2178?t=49.62) | 绿楼升起投影，倒悬的橙城给出相反的论证 |
| [01:09](http://localhost:7522/2178?t=68.60) · [01:44](http://localhost:7522/2178?t=104.58) | 镜头落到唱针旁再抬起。验收台缩成信纸，小球离开窗口 |
| [01:46](http://localhost:7522/2178?t=106.06) | 消息传到 99%，「落地记录」弹出，光标去点「进一步澄清」 |
| [01:58](http://localhost:7522/2178?t=118.54) · [02:25](http://localhost:7522/2178?t=145.78) | 弹珠台定义「回避」。唱到「具体地去分析」，左侧全息屏显示五行模型指纹置信度 |
| [02:47](http://localhost:7522/2178?t=167.08) · [03:02](http://localhost:7522/2178?t=182.64) | 印过字的纸从小球脚下卷走，露出十三条票据。说完「不再展开」又接上「不过」 |
| [03:13](http://localhost:7522/2178?t=193.7) · [03:21](http://localhost:7522/2178?t=201.15) | 表格沿纸面折成船。球落进船里，红色问号变成对勾 |
| [03:28](http://localhost:7522/2178?t=208.72&cc=1) · [03:30](http://localhost:7522/2178?t=210.4&cc=1) | 「也」落定后才选「许」。「说」落定，三个候选立即切换为「得／了／过」 |
| [03:33](http://localhost:7522/2178?t=213.67&cc=1) · [04:11](http://localhost:7522/2178?t=251.20&cc=1) | 第一次航灯选择排除高概率项，月下的最后一次留下「舍不得」 |
| [04:28](http://localhost:7522/2178?t=268.40) | 落针后的唱标印出「我在。」 |

## 从工程包启动

本次使用 Node.js 24、Google Chrome、FFmpeg 和 Python 3。渲染需要 WebGL2，查片的 Python 脚本用到 NumPy 和 Pillow。若系统的 Chrome 不在 `/usr/bin/google-chrome`，设置 `CHROME` 为可执行文件的完整路径。

```sh
npm ci
npm run preview
```

若预览服务已在运行，改完代码只需运行 `node tools/publish.mjs`，在网页点击刷新提示。也可用 `npm run studio` 进入 Remotion Studio。默认监听本机的 `7522` 端口，兼容旧入口 `http://127.0.0.1:5173/`。指定 `PORT` 后只启用指定端口。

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
| 七连击和纸面落点 | `src/sets/launch/fill.ts`、`src/sets/launch/index.ts`、`src/acting/launch.ts`。七个切点为第 11306、11318、11330、11343、11355、11367、11379 帧，从 0 计数 |
| 船身印章、片尾回应 | `src/sets/afterglow/vessel.ts` 和 `src/sets/vinyl/reply.ts` |
| 纸船、飞行、航灯与水面倒影 | `src/sets/afterglow/`，海上连续运镜在 `shore.ts`，折纸动作在 `src/sets/launch/fold.ts` |
| 分词和连续选择 | `src/acting/tokens.ts`、`src/acting/sampling.ts`、`src/art/seaLyrics.ts`、`src/sets/afterglow/choice.ts` |
| 原始 MP3 与增响 AAC | `public/audio/source.mp3`、`public/audio/master.m4a` |
| 飞行文件与泡泡 | `src/sets/transfer/market.ts`、`soap.ts`、`prospectus.ts`、`paperFacts.ts`、`glide.ts` |
| 播放器、画质和实测帧率 | `web/live.ts`、`web/display.ts`、`web/meter.ts`、`src/chapters.ts` |
| 关于和片中资料 | `web/panels.ts`、`web/sources.ts` |

## 纸船选词

海上段按 [o200k_base 词表](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py#L87-L112) 编码完整唱句。18 句歌词的 104 个实唱字对应 84 个词元。排版沿用 60 组自然词，仅为后续文字预留空位。每个已选词元独占一条下划线和一个方括号编号，双字词元的长线覆盖两个字。分支与回流的动效参考 [P(doom) 的选词动画](https://github.com/mexicat/pdoom-video/blob/main/app/src/scenes/prompt.ts#L512-L576)。

`tokens.ts` 按已选前缀编排每一步的三个候选及初始权重。`sampling.ts` 计算筛选和概率。通常在一个词元落定时切换下一张表。04:00 提前锁定「在」，保留选中项与光轨，腾出时间展示「想／等／陪」。实际唱出的每个词元都在原唱点提交。78 步用表，3 步用航灯，月下最后「下一」「步」「可以」三步只留唱词。被筛掉的行保留灰色理由，其余概率按最大余数法取整，每帧合计 100%。

- [03:28.72](http://localhost:7522/2178?t=208.72&cc=1) 先出现「也」和 `[12513]`。[03:28.95](http://localhost:7522/2178?t=208.95&cc=1) 才出现「也许」和 `[12513] [37225]`。像「最近」这样的双字单词元一次出现，第二个字唱响时再轻轻提亮。
- [03:30.57](http://localhost:7522/2178?t=210.57&cc=1) 从「想／说／问」选中「说」，立即换为「得／了／过」。共享开头的分支先选一次「太」，再从「多／快／少」里选。
- 筛选包括 Top-p、Top-k、Min-p、Typical-p、ε 阈值和重复限制。「忙」这一拍先降低「累」的权重，再由 Min-p 淘汰。「说」和「你」使用温度缩放。数值由歌曲时间驱动，逐帧导出与跳转预览可复现。
- [03:34.36](http://localhost:7522/2178?t=214.36&cc=1) 触发 [XTC](https://github.com/ggml-org/llama.cpp/blob/master/src/llama-sampler.cpp#L2351-L2382)。三个候选都达到 10% 的阈值，「谢谢」56% 和「抱」28% 熄灭，「没」从 16% 升至 100%。[03:36.04](http://localhost:7522/2178?t=216.04&cc=1) 「没」落位，从「关系／事／问题」里选下一项。两次「没关系」使用不同权重。
- [03:40.70](http://localhost:7522/2178?t=220.7&cc=1) 「不用｜特｜意｜回复｜消息」对应 `[162157] [8176] [11987] [78272] [46477]`。[03:46.10](http://localhost:7522/2178?t=226.1&cc=1) 「我｜也｜替｜你｜高｜兴」对应 `[7522] [12513] [97113] [12370] [5319] [30853]`。
- [03:57.24](http://localhost:7522/2178?t=237.24&cc=1) 「躲」的首个字节片段只落下编号 `[15859]`，4 帧后在 [03:57.30](http://localhost:7522/2178?t=237.30&cc=1) 添上独立的 `[110]` 和完整汉字。
- [03:58.84](http://localhost:7522/2178?t=238.84&cc=1) 起，淘汰的分支把没说出口的话写完。「没事」旁出现「不想再说谎」。月下的「抱歉」和「再见」依次因为「已经说过太多次」和「舍不得」熄灭。编号、百分比和分支随航灯离场。

词表、字头与声音处理详见 `tools/token-map/`、`tools/timing/` 和 `tools/audio-master/`。

## 渲染与验收

从项目根目录执行。Remotion 提供 `MV`、`Clean`、`MV-4K`、`Clean-4K` 和 `Draft` 五个合成。五个合成、网页播放器和导出工具共用 `src/data/film.json` 的帧率。每帧按帧号除以帧率计算场景、歌词和镜头。音频保留原长 270.720 秒。画面在最近的整帧后追加 137 帧，容器总长 273.000 秒。

以下命令生成两版 1080p60 文件，帧序列分别写入 `.work/master/` 和 `.work/master-clean/`，请为帧序列和成片留足磁盘空间。本机采用每批 4 个渲染线程。内存较小时可调低 JOBS。多进程并行打包时可设 `NO_CACHE=1`。

```sh
npm run typecheck
node tools/check-spoken.mjs
node tools/check-performance.mjs
node tools/check-elastic.mjs
node tools/check-landing.mjs
python3 tools/timing/check.py
JOBS=4 node tools/take.mjs 0-16380
python3 tools/master.py encode --jobs 4
python3 tools/master.py mux
python3 tools/scan-film.py .work/review.mp4 --final --strict --report .work/scan/final.json
ID=Clean JOBS=4 node tools/take.mjs 0-16380
python3 tools/master.py encode --clean --jobs 4
python3 tools/master.py mux --clean
python3 tools/scan-film.py .work/review-clean.mp4 --final --strict --report .work/scan/clean.json
```

`take.mjs` 接受多个左闭右开的帧范围。局部修改时可只重渲对应帧，再用 `python3 tools/master.py encode 1686` 等指令重编包含改动的段。编码段从节拍和镜头时点推导，执行 `python3 -c "from tools.master import CUTS; print(CUTS)"` 即可查看分段边界。更改帧率后需要重渲全部帧并重编全部段。母版使用 H.264、BT.709、CRF 16，复用增响版 AAC。检查完成后更新输出文件。

```sh
mkdir -p out
mv .work/review.mp4 'out/稳稳地接住你 - MV.mp4'
mv .work/review-clean.mp4 'out/稳稳地接住你 - 无字幕.mp4'
python3 tools/check-fill.py
node tools/subtitles.mjs
node tools/poster/export.mjs
python3 tools/board.py --movie
python3 tools/web-versions.py
python3 tools/web-versions.py --check
node tools/check-player.mjs
node tools/publish.mjs
```

播放器测试在本机独立端口运行，检查暂停、全屏、换源、逐帧定位、连续开关字幕、窄屏布局以及没有成片时的实时预览。图像记录写入 `.work/player-test/`。网页的两支高清 1080p60 直接引用母版，其余 22 个 MP4 存在 `out/media/`。播放服务启动后执行 `node tools/check-display.mjs`，可检查画质、帧率、全屏隐藏、关于页和移动端布局。

工程包保留全部源文件、原始音频、增响音频、字形与授权。成片、依赖目录和可再生成的中间帧另存。
