# 小船段的分词

脚本使用 OpenAI 的 [o200k_base 公开词表](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py#L87-L112) 编码完整唱句。画面以自然词组为一次选择，候选权重随音乐编排，原始编号来自词表。

从项目根目录运行以下命令。脚本仅需 Python 3 标准库。默认在内存中读取并校验官方词表，也可以用 `--table /path/to/o200k_base.tiktoken` 离线读取。

```sh
python3 tools/token-map/build.py
python3 tools/token-map/build.py --check
```

生成的 `src/data/token-map.json` 有两个索引。每项均为按顺序排列的 token 数组。

- `lines["76"]` 对应 `src/data/lyrics.json` 中从零计数的第 76 句，按整句编码为「我｜一直｜在｜等｜你」。
- `candidates["等"]` 只含一个 token。「对不起」会被分成「对｜不起」。动画把它们放在同一组，编号用 `+` 相连。

`id` 是词表编号，`text` 为可显示的文字。第 75 句的「躲」由 15859 和 110 两个 token 组成，分别保存原始 `bytes`。前者的 `text` 为空，后者输出完整的「躲」。拼接所有 `text` 可还原整句。脚本仅实现本段所用汉字及标点的预切分，遇到范围外字符会报错。


`src/acting/tokens.ts` 将相邻词元合成 60 组。各组起点取首个实唱字的时间，组内仍按原有字头点亮。所有组的编号按原顺序拼回后，应与整句编码去除标点后的结果一致。候选筛选、权重变化和情绪落点在 `src/acting/sampling.ts` 中定义。执行 `node tools/check-spoken.mjs` 可离线检查字头、词元、动态选择和可见概率。
