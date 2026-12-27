# Catch the Dot · 授权与来源

本项目原创的播放器、场景代码和制作工具采用 [MIT 许可证](LICENSE)。分发这些代码或其实质部分时，请保留版权声明和许可文本。

音乐、歌词、录音、成片、封面、商标、字体和第三方资料各有其权利来源。项目的 MIT 许可不授予这些内容的再利用权。工程包内的音频用于同步预览和制作。另行发布作品或提取素材时，请核实相应授权。

## 标志与图标

- 站标、标题旁的圆点和播放控件使用项目内的 SVG 与 CSS，见 `web/index.html` 和 `web/live.ts`。
- 署名旁的 X、哔哩哔哩、YouTube 和 GitHub 图标取自 [Simple Icons](https://github.com/simple-icons/simple-icons) [14.15.0](https://www.npmjs.com/package/simple-icons/v/14.15.0)（CC0-1.0）。SVG 路径随播放器提供，各品牌商标归相应权利人所有。
- 片中的 Blossom 图案取自 [OpenAI 官方品牌资源](https://openai.com/brand/) 的 SVG 路径，数据见 `src/data/blossom.json`。OpenAI、Codex 等相关商标归各自权利人所有。本作品为独立创作，未获官方背书。使用标志请参照权利人的品牌规范。

## 播放器与字体

| 组件 | 来源与用途 | 许可 |
| --- | --- | --- |
| Three.js 0.188.0 | [Three.js](https://github.com/mrdoob/three.js) 的 WebGL 渲染器与扩展 | [MIT](https://github.com/mrdoob/three.js/blob/r188/LICENSE)，© 2010–2026 three.js authors |
| Earcut 3.0.2 | Three.js 内含的 [Mapbox 多边形三角剖分算法](https://github.com/mapbox/earcut/tree/v3.0.2) | [ISC](licenses/earcut.txt) |
| Paper.js | Three.js 的 ShapePath 移植了 [Paper.js](https://github.com/paperjs/paper.js) 的路径计算算法 | [MIT](licenses/paperjs.txt) |
| Noto Sans CJK SC Black | [Noto CJK](https://github.com/notofonts/noto-cjk)，© 2014–2021 Adobe，字重 900，`public/fonts/Block.woff2` 及下列字形轮廓 | [SIL OFL 1.1](public/fonts/OFL.txt) |
| Noto Serif CJK SC | [Noto CJK](https://github.com/notofonts/noto-cjk)，© 2017–2024 Adobe，字重 600，`public/fonts/Page.woff2` | [SIL OFL 1.1](public/fonts/OFL.txt) |

两个 WOFF2 文件都是本片使用的字体子集。`src/data/creditpaths.json`、`src/data/foil.json`、`src/data/typepaths.json` 存放由黑体子集提取的轮廓。构建脚本将项目、Three.js、Earcut、Paper.js 及字体许可写入网页包，在“关于 → 图标来源与软件许可”中可离线查看全文。

## 工程依赖

直接依赖与版本以 `package-lock.json` 为准。下表列出工程依赖的许可类型。各包随附的许可和声明适用于各自的代码。

| 用途 | 包名 | 许可 |
| --- | --- | --- |
| 合成与渲染 | `remotion`、`@remotion/bundler`、`@remotion/cli`、`@remotion/player`、`@remotion/renderer` | [Remotion License](https://www.remotion.dev/docs/license)，本工程锁定 4.0.551，使用条件见 `node_modules/remotion/LICENSE.md` |
| 组件、构建和类型 | `react`、`react-dom`、`@napi-rs/canvas`、`esbuild`、`vite`、`@types/node`、`@types/react`、`@types/react-dom`、`@types/three` | [MIT](https://opensource.org/license/mit) |
| 类型检查与浏览器自动化 | `typescript`、`puppeteer-core` | [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) |

Chrome、Node.js、Python、FFmpeg 和 FFprobe 由本机提供。分发自行打包的运行时或编解码器时，请检查所用构建的许可。

## 技术与数据参考

词元编号遵循 [OpenAI tiktoken 的 o200k_base](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py)。采样过程参考 [llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/src/llama-sampler.cpp)，可视化参考 [P(doom)](https://github.com/mexicat/pdoom-video)。片中数据的采录日期、统计口径及资料链接见网页“关于 → 片中数据与出处”。
