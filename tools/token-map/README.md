# 小船段的分词

[OpenAI 分词器](https://developers.openai.com/api/docs/tokenizer) 的 GPT‑6.x、GPT‑5.x、o1、o3 选项使用 `o200k_base`。脚本显式选择这份[公开词表](https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py#L87-L112)，只在本地处理歌词，不调用模型。画面中的概率是艺术模拟，词表仅提供编码。真实推理对应位置的对数概率见 [logprobs 文档](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create/)。

从项目根目录运行以下命令。脚本仅需 Python 3 标准库。默认在内存中读取并校验官方词表，也可以用 `--table /path/to/o200k_base.tiktoken` 离线读取。

```sh
python3 tools/token-map/build.py
python3 tools/token-map/build.py --check
```

生成的 `src/data/token-map.json` 有两个索引。每项均为按顺序排列的 token 数组。

- `lines["76"]` 对应 `src/data/lyrics.json` 中从零计数的第 76 句，按整句编码为「我｜一直｜在｜等｜你」。
- `candidates["等"]` 只含一个 token。单步候选请筛选数组长度为 1 的条目。「对不起」会被分成「对｜不起」。

`id` 是词表编号，`text` 为可显示的文字。第 75 句的「躲」由 15859 和 110 两个 token 组成，分别保存原始 `bytes`。前者的 `text` 为空，后者输出完整的「躲」。拼接所有 `text` 可还原整句。脚本仅实现本段所用汉字及标点的预切分，遇到范围外字符会报错。
