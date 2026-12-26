# 《稳稳地接住你》制作手册

[返回项目首页](../README.md) · [更新日志](../CHANGELOG.md)

这份手册供剪辑、渲染和逐帧检查使用，后面有完整的分镜和剧情。文中的命令都在工程根目录运行。

## 从工程包启动

预览工程只需要 **Node.js 24** 和浏览器。推荐使用开启硬件加速的 Chrome，实时模式需要 WebGL2。请在解压后的工程根目录运行本地服务，直接双击 HTML 无法加载资源。

**macOS 和 Linux**

```sh
npm ci --include=optional
npm run preview
```

**Windows PowerShell**

```powershell
npm.cmd ci --include=optional
npm.cmd run preview
```

启动后打开 [本地播放器](http://localhost:7522/2178)。播放器优先读取 `out/` 中的两支 MP4。仅解压工程包时，播放器使用实时渲染，帧率取决于显卡。已有成片时，使用 [实时模式](http://localhost:7522/2178?live) 可直接查看代码改动。

`npm run preview` 默认监听本机的 `7522` 端口，兼容旧入口 `http://127.0.0.1:5173/`。指定 `PORT` 后只启用指定端口。

服务运行期间，修改源码后执行 `node tools/publish.mjs`，点击网页右上角的「新版本 ↻」即可在原位置刷新。此命令更新网页与实时渲染代码，已有的 MP4 需[另行渲染](#渲染与验收)。也可用 `npm run studio` 进入 Remotion Studio。

### Windows 与 macOS

- **免安装依赖的播放器包**　完整解压 `catch-the-dot-player-版本号.zip` 后，只需 Node.js 24。Windows 双击 `start.cmd`，macOS 在该目录执行 `sh start.command`，也可直接运行 `node tools/serve.mjs`。包内含编译好的网页、字体与两条音轨，默认实时绘制，不含视频文件。不要单独拷贝可见文件，包内的隐藏目录也要保留。
- **搬工程**　带上源码、`public/` 和锁文件。换系统或 CPU 架构后重新执行上面的安装命令，不要搬运 `node_modules/` 或 `.work/`。安装时保留可选依赖，esbuild 和 Remotion 会按平台选择对应的二进制文件。渲染进行中请在另一个目录做干净安装。
- **看成片**　只需播放视频时，直接打开 MP4 即可。要在网页中切换字幕，请把[两支母版](#本地交付)放入 `out/` 并保留原文件名。要切换全部画质，再复制同批次的 `out/media/`，保留修改时间。服务会跳过早于对应母版的派生文件。
- **试播**　先在目标机器打开播放器，试一下全屏、字幕、拖动和音轨切换。实时播放吃力时先在设置里选 720p、30 fps。片中使用的两套中文字体已随包提供。
- **渲染**　当前锁定的 Remotion 4.0.551 提供 Windows x64、macOS arm64 和 macOS x64 的合成器。建议 Apple Silicon 使用原生 arm64 Node.js。此版本会对低于 macOS 15 的系统给出渲染兼容性警告。可先执行 `npm run frames -- 1`（PowerShell 用 `npm.cmd run frames -- 1`），检查第 1 秒的单帧及终端输出。
- **工具**　审片与出帧脚本会查找已安装的 Chrome。若使用自定义路径，设置 `CHROME` 指向浏览器可执行文件。Python 制作流程还需要 FFmpeg、FFprobe、Python 3、NumPy 和 Pillow。PowerShell 可用 `py -3 -X utf8` 代替下文的 `python3`，并先单独设置环境变量，如 `$env:JOBS = '2'`。切换任务前用 `Remove-Item Env:JOBS` 清除本次设置。
- **字体再制作**　只有新增字形才需要 FontTools 和 Brotli。可通过 `python3 tools/font-assets.py --sans-ttc "路径/NotoSansCJK-Black.ttc" --serif-ttc "路径/NotoSerifCJK-VF.ttc"` 指定两套原始字体集合。脚本按集合中的简体中文面提取字形。

工程文本统一按 LF 检出，Windows 批处理文件单独使用 CRLF。Git 忽略 Finder、资源管理器、KDE、编辑器缓存、本地环境配置和渲染输出。请保留 `package-lock.json`、字体许可与示例配置。

## 播放和审片

[http://localhost:7522/2178](http://localhost:7522/2178) 是一句藏在地址里的「我在」。在工程使用的 `o200k_base` 词表中，「我」对应端口 `7522`，「在」对应路径 `2178`。跳到指定时间或切换字幕时，地址里仍会保留 `/2178`。

- [从头播放](http://localhost:7522/2178?t=0&cc=1) · [无字幕版](http://localhost:7522/2178?t=0&cc=0) · [实时渲染](http://localhost:7522/2178?live&t=0)
- 点击「字幕」或按 C 可在同一个时间点切换两个版本。播放器会记住偏好，链接里的 `cc=1` 开启字幕，`cc=0` 关闭字幕。无字幕版隐藏歌词、候选表和编号，保留琴键、署名、片名、任务仪表、全息投影、票据、折纸表格和片尾唱标等场景内文字。
- 空格播放或暂停，方向键跳 3 秒，按住 Shift 跳 10 秒。逗号和句号按当前帧率退、进一帧，F 全屏，M 静音。右上角可以切换原始音源和增响版。鼠标点击操作后可直接使用快捷键。
- 齿轮内可选高清或省流、1080p / 720p / 540p、60 或 30 fps。字幕和无字幕各 12 档，默认高清 1080p60。设置和字幕偏好会保留。实时渲染可调整分辨率和目标帧率。
- 进度条下方的帧号从 0 开始，按当前播放帧率计数。右侧显示最近一秒的实测 FPS。全屏播放时，鼠标静止 0.5 秒会收起控制栏，移动鼠标即可唤回。
- 播放器用时间和编号标记段落，进度条提示与读屏文本保持一致。编辑时仍可在 [chapters.ts](../src/chapters.ts) 查看完整段名。30 fps 下会定位到该段的首个可显示帧。
- [关于 Catch the Dot](http://localhost:7522/2178/about) 收录封面、署名、版本号、图标来源和软件许可。片中资料默认收起，观后可展开「片中数据与出处」。桌面控制栏与关于页共用 `package.json` 的版本号，当前播放参数见设置面板。

### 实时预览和成片有什么区别

播放器右上角显示「实时预览 · Three.js」时，浏览器边播放音乐边绘制画面。支持后台 WebGL 的浏览器可以提前画好接下来的一小段，配置允许时还会提前准备下一场景。拖动、暂停和切换字幕时，播放器按新的位置和字幕状态取帧。帧号旁的 FPS 只统计交给播放器显示的画面，提前画好的帧不计入。

预览使用当前设置里的分辨率和目标帧率。浏览器无法在后台绘制时会回到主线程。首次打开需要给字体和场景留一点加载时间。想看已经渲染好的视频时，把两支母版放进 `out/`，从[默认入口](http://localhost:7522/2178)进入即可。

### 授权与来源

本项目原创代码采用 [MIT 许可证](../LICENSE)。音乐、歌词、成片、封面、商标与第三方素材另有权利归属。Noto 字体子集适用 [SIL OFL 1.1](../public/fonts/OFL.txt)，Remotion 适用其独立许可。分发前请查看[图标、字体与依赖声明](../THIRD_PARTY_NOTICES.md)。

### 月下纸船转场

[从 04:13.55 连续观看](http://localhost:7522/2178?t=253.55&cc=1)。在齿轮菜单选择 **60 fps**，暂停后用逗号和句号逐帧前后查看。帧号从 0 开始，30 fps 播放时的帧号不同。

| 时间 | 母版帧号 | 复核要点 |
| --- | --- | --- |
| [04:15.55](http://localhost:7522/2178?t=255.55&cc=1) | 15333 | 金色刻度环跟随小红展开，水面和月夜沿圆弧退到画面边缘。 |
| [04:15.80](http://localhost:7522/2178?t=255.80&cc=1) | 15348 | 对照前一帧，右上角的鼓台已完整显露，夜空没有突然消失。 |
| [04:15.90](http://localhost:7522/2178?t=255.90&cc=1) | 15354 | 第 626 拍，船托转到中央并压到最低点。 |
| [04:16.10](http://localhost:7522/2178?t=256.10&cc=1) | 15366 | 小红随船托回弹起跳，镜头跟随转盘拉远。 |

运行 `node tools/check-performance.mjs` 可检查船托在第 626 拍前后的转速和升降速度。已有 [分段编码文件](#渲染与验收) 时，可以只扫描这一段。若第 624 至 626 拍之间的相邻画面变化明显大于前后两帧，报告会标记 `moon_wipe`。

```sh
python3 tools/scan-film.py .work/segments/15306.mp4 --start-frame 15306 --expect 684 --strict
python3 tools/scan-film.py .work/segments-clean/15306.mp4 --start-frame 15306 --expect 684 --strict
```

## 镜头索引

点击时间定位到对应镜头。部分链接会提前几帧或几秒，方便查看动作的衔接。帧号以 60 fps 母版为准。

### 片头与纸剧场

| 起点 | 画面和节拍 |
| --- | --- |
| [00:00](http://localhost:7522/2178?t=0) · [00:01](http://localhost:7522/2178?t=1) | 小红落下时键帽下沉，发送键的回波展开成消息窗。显示器和 `CODEX AGENT` 铭牌采用 [OpenAI 标志](https://openai.com/brand/)。 |
| [00:03.55](http://localhost:7522/2178?t=3.55) · [00:05](http://localhost:7522/2178?t=4.82) | 小红依次踩亮红、黄、绿三颗圆点，触发双环、星芒和碎光。下方的短灯记下每次落点，小红随后落向键帽。 |
| [00:09.86](http://localhost:7522/2178?t=9.86) · [00:23.18](http://localhost:7522/2178?t=23.18) | 蹦床和喇叭带出[四组署名](#片头署名)，红幕拉开后纸剧场升起片名。 |
| [00:27](http://localhost:7522/2178?t=27) · [00:28](http://localhost:7522/2178?t=28.1) · [00:31](http://localhost:7522/2178?t=31.34) · [00:33](http://localhost:7522/2178?t=33.2) | 信封跟着红幕滑入打砖块场景。击中「解释」时摄影机降到砖块旁，随后进入接信段。 |
| [00:49](http://localhost:7522/2178?t=49.62) · [00:57](http://localhost:7522/2178?t=57.18) | 绿楼升起投影，倒悬的橙城给出相反的论证。塔吊的金环接上轨道。 |

### 唱片、鼓台与纸飞机

| 起点 | 画面和节拍 |
| --- | --- |
| [01:02](http://localhost:7522/2178?t=62) · [01:07.68](http://localhost:7522/2178?t=67.68&cc=1) · [01:09](http://localhost:7522/2178?t=68.60) | 塔吊松钩后，镜头跟着小红落向唱片，沿唱针抬起。发光的舞台边框把城市收进唱机房。 |
| [01:16](http://localhost:7522/2178?t=76.03) · [01:18](http://localhost:7522/2178?t=78) · [01:22](http://localhost:7522/2178?t=82) | 金柱收进唱片沟槽，鼓台从唱标里露出。两台相机交接时，小红保持相同的位置和大小。镶金的青色幕布落下，小红顺势飞向喇叭口。 |
| [01:31](http://localhost:7522/2178?t=91) · [01:34](http://localhost:7522/2178?t=93.45) | 保留 01:31 的近景。鼓台末三击落在第 5637、5661、5673 帧。 |
| [01:42](http://localhost:7522/2178?t=101.96) · [01:42.82](http://localhost:7522/2178?t=102.82&cc=1) · [01:44.50](http://localhost:7522/2178?t=104.50&cc=1) | 「说错」与「做错」之间，小红踩到纸飞机折痕再起跳。检查圆台回弹和文件夹的间隙。 |
| [01:44](http://localhost:7522/2178?t=104.58) · [01:46](http://localhost:7522/2178?t=106.06) | 验收台缩成信纸。消息传到 99% 时「落地记录」弹出，光标点向「进一步澄清」。 |
| [01:48](http://localhost:7522/2178?t=107.7) · [01:54](http://localhost:7522/2178?t=113.8) · [01:54.70](http://localhost:7522/2178?t=114.7) | [飞行文件](#片中资料)和泡泡遮住落日。最后一颗泡泡留下纸飞机，机翼掠过晚霞，带出弹珠台。 |

### 弹珠台与印刷机

| 起点 | 画面和节拍 |
| --- | --- |
| [01:55](http://localhost:7522/2178?t=115.06) · [01:58](http://localhost:7522/2178?t=118.54) · [02:11](http://localhost:7522/2178?t=131.42) | 弹珠台定义「回避」，发条弹射后保留 02:14 的近景。 |
| [02:20](http://localhost:7522/2178?t=139.55) · [02:23](http://localhost:7522/2178?t=142.55) · [02:25.78](http://localhost:7522/2178?t=145.78) | 透过齿轮和放大镜看到下一场。「具体地去分析」时左侧投影显示五行指纹置信度，其中 `gpt-6.2-astra` 占 36.2%。 |
| [02:29](http://localhost:7522/2178?t=149.36) · [02:37](http://localhost:7522/2178?t=157.32) · [02:40](http://localhost:7522/2178?t=160&cc=1) | 火箭点火后进入星空。32 次「你」加速、加大震幅，镜头距离与视场角保持固定。 |
| [02:43.60](http://localhost:7522/2178?t=163.6) · [02:47](http://localhost:7522/2178?t=167.08) · [02:50](http://localhost:7522/2178?t=170&cc=1) · [03:02](http://localhost:7522/2178?t=182.64) | 航空信纸飘进印刷机，卷起后露出十三条票据。细红线在票据上跟唱，按 C 可隐藏。说完「不再展开」又接上「不过」。 |
| [03:08](http://localhost:7522/2178?t=187.8) | 七连击从第 460 拍开始。前四下沿中轴切近，后三下逐级拉远。第七下纸张接住小红，金屑从纸边飞起，镜头再随低音转向纸面。 |

### 纸船、合唱与片尾

| 起点 | 画面和节拍 |
| --- | --- |
| [03:13](http://localhost:7522/2178?t=193.7) · [03:15](http://localhost:7522/2178?t=195.6) · [03:18](http://localhost:7522/2178?t=198) | 表格折成纸船，顺着水面漂向落日。落日与水中倒影共用一个方向。 |
| [03:21](http://localhost:7522/2178?t=201.12) · [03:23](http://localhost:7522/2178?t=203.08&cc=1) · [03:26](http://localhost:7522/2178?t=206.18&cc=1) | 小红从右上方落进船里，红色问号变成对勾。船体入水和小红落座分别在第 488、492 拍激起涟漪，随后进入[纸船选词](#纸船选词)。 |
| [03:28](http://localhost:7522/2178?t=208.72&cc=1) · [03:30](http://localhost:7522/2178?t=210.4&cc=1) · [03:33](http://localhost:7522/2178?t=213.67&cc=1) | 「也」落定后才选「许」。「说」落定，三个候选立即切换为「得／了／过」。第一次航灯选择排除高概率项。 |
| [03:48.70](http://localhost:7522/2178?t=228.7) · [03:49](http://localhost:7522/2178?t=229.02) · [03:55](http://localhost:7522/2178?t=235.25) | 从纸船到纸飞机编队，镜头继续跟随小红。周围乘客随合唱摇摆。 |
| [04:00](http://localhost:7522/2178?t=239.62&cc=1) · [选中「等」](http://localhost:7522/2178?t=240.44&cc=1) · [04:11](http://localhost:7522/2178?t=251.20&cc=1) | 第 14397–14462 帧稳定展示「想 57%」「等 43%」「陪 超出 Top-p」。「等」随原唱点回到歌词。月下的最后一次选择留下「舍不得」。 |
| [04:14](http://localhost:7522/2178?t=253.55) · [04:15](http://localhost:7522/2178?t=255.1) · [04:15.30](http://localhost:7522/2178?t=255.3&cc=1) | [月下纸船转场](#月下纸船转场)中，金色刻度环揭开八音盒舞台。 |
| [04:28](http://localhost:7522/2178?t=268.40) · [04:29](http://localhost:7522/2178?t=269.3) · [04:29.80](http://localhost:7522/2178?t=269.8) | 落针后唱标印出「我在。」，从 04:31.10 开始淡出。右下角的结束标记和红色光标保持点亮到最后一帧。 |

## 片头署名

| 入场 | 署名 | 名字 |
| --- | --- | --- |
| [00:15.07](http://localhost:7522/2178?t=15.07) | 原作 | 十元钱钱 |
| [00:16.42](http://localhost:7522/2178?t=16.42) | 续写填词 · 纯代码 MV 制作 | GPT-6.3 Astra |
| [00:18.37](http://localhost:7522/2178?t=18.37) | Jazz-Funk × Big Beat Remix | Suno v6.1 |
| [00:20.82](http://localhost:7522/2178?t=20.82) | 能工智人 | 约瑟Blue (Joseph Blue) |

四组立体字依次从铜管、琴键和鼓台前升起，钢琴进出和红幕合拢时均已退场。鼓台最后一拍，红幕从两侧合拢，小球落到信封上。红幕再打开，纸剧场中央升起片名《稳稳地接住你》。

## 片中资料

飞行文件和网页的「关于」共用 [paperFacts.ts](../src/sets/transfer/paperFacts.ts)。表中保留采录日期、原始单位和评测口径。动态榜单以片中标注日期的快照为准。

- 融资页区分承诺出资和投后估值，依据 [OpenAI 融资公告](https://openai.com/index/accelerating-the-next-phase-ai/)。营收曲线采用同一公司的季度总营收，见英伟达 [第一季报](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-First-Quarter-Fiscal-2027/default.aspx)、[第二季报](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Second-Quarter-Fiscal-2027/default.aspx) 和 [第三季报](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/default.aspx)。
- [Arena 文本总榜](https://arena.ai/leaderboard/chat/text) 的对战偏好分、[Artificial Analysis 智能指数](https://artificialanalysis.ai/leaderboards/models) 的四款选摘和 [GPT-6.3 Astra 发布评测](https://openai.com/index/introducing-gpt-6-3-astra/) 的分项百分比各列一页。Claude Opus 5.6 Max 收录在智能指数页。
- 硬件按内存、显卡、机械硬盘、固态硬盘各跟踪一个匿名样本。2026 年 6 月至 12 月每月取该样本最低券后价，12 月截到 26 日。图示以 6 月为基期，单一商品的价格变化不代表整个市场。
- 泡泡里的「99.9%」、模型指纹置信度和选词概率是剧情数据。制作署名沿用创作者定稿，音轨没有可核验的生成版本信息。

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
| 月夜退场、船托回弹与小红起跳 | [刻度环遮罩](../src/sets/coda/moonDial.ts)、[转盘与船托](../src/sets/coda/armillary.ts)、[纸船模型](../src/sets/coda/miniatures.ts)、[相机与跳跃轨迹](../src/sets/coda/index.ts) |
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

播放器测试在本机独立端口运行，检查暂停、全屏、换源、逐帧定位、连续开关字幕、窄屏布局以及没有成片时的实时预览。图像记录写入 `.work/player-test/`。网页的两支高清 1080p60 直接引用母版，其余 22 个 MP4 存放在 `out/media/`。播放服务启动后执行 `node tools/check-display.mjs`，可检查画质、帧率、全屏隐藏、关于页和移动端布局。

### 导出 4K 视频

在工程根目录准备好 `.work/` 和 `out/` 两个目录。需要 FFmpeg。下面第一条命令在终端显示 Remotion 的渲染进度，生成无声的 3840 × 2160、60 fps 画面。等它正常结束后再执行第二条，将增响版音轨直接封装进去。音轨比画面略短，请保留完整片尾。

```sh
npx remotion render src/index.ts MV-4K .work/MV-4K.mp4 --muted --codec=h264 --crf=16
ffmpeg -n -i .work/MV-4K.mp4 -i public/audio/master.m4a -map 0:v:0 -map 1:a:0 -c copy -movflags +faststart "out/稳稳地接住你 - MV-4K-60fps.mp4"
```

要导出无字幕版，把合成名换成 `Clean-4K`，并为中间文件和输出文件另取名字。只想换音轨时，保留第一步的画面，调整第二条命令的音频输入和输出文件名即可。

### 导出封面

网页和项目首页使用 [16:9 封面](../public/cover.webp)。需要投稿原图时，在装好依赖和 Chrome 的电脑上，从工程根目录运行下表中的一条命令即可。封面用 [Three.js 场景](../tools/poster/shot.ts) 单独渲染，无需先导出视频。

| 构图 | 导出命令 | `out/` 下的文件 |
| --- | --- | --- |
| 16:9 · 3840 × 2160 | `node tools/poster/export.mjs` | `稳稳地接住你 - 封面.jpg` |
| 4:3 · 3840 × 2880 | `node tools/poster/export.mjs --4x3` | `稳稳地接住你 - 封面-4x3.jpg` |
| 4:3 · 1600 × 1200 | `node tools/poster/export.mjs --4x3 --small` | `稳稳地接住你 - 封面-4x3-1600.jpg` |

两种比例各有一套[机位与标题位置](../tools/poster/layout.ts)。4:3 版给纸飞机留出了完整的翼展，背景机群和光轨也跟着重排。重复运行同一命令会替换同名图片。

## 本地交付

- 在已安装依赖的工程中运行 `python3 tools/pack-player.py`，可重新构建网页并生成跨平台播放器 ZIP。打包使用明确的文件清单，不会带入本机安装的依赖、帧缓存和个人设置。
- `out/稳稳地接住你 - MV.mp4` 和 `out/稳稳地接住你 - 无字幕.mp4` 是两版完整成片。独立字幕为 `out/稳稳地接住你.srt`。
- 本次审片的 6.4 秒带声片段为 `out/稳稳地接住你 - 月下八音盒.mp4`，并排对照为 `out/稳稳地接住你 - 月下转场对照.mp4`，左侧 v1.7.0，右侧 v1.7.1。
- 工程包保留源码、[更新日志](../CHANGELOG.md)、原始音频、增响音频、字形与授权。`out/`、依赖和渲染缓存单独存放。若要从本地 Git 仓库打包当前提交，运行下列命令。

```sh
mkdir -p out
git archive --format=zip --output="out/catch-the-dot-$(git rev-parse --short HEAD).zip" HEAD
```
