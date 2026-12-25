"""Reproduce the sea scene's token IDs from OpenAI's public o200k_base table.

Only the CJK and punctuation cases used here are supported. For unrestricted
text, use tiktoken.get_encoding("o200k_base").encode_ordinary(text).
"""

import argparse
import base64
import codecs
import hashlib
import json
from pathlib import Path
import re
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "src/data"
TARGET = DATA / "token-map.json"
URL = "https://openaipublic.blob.core.windows.net/encodings/o200k_base.tiktoken"
# https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py#L87-L112
DIGEST = "446a9538cb6c348e3516120d7c08b09f57c36495e2acfffe59a5bf8b0cfb1a2d"
CANDIDATES = """
没 谢谢 其实 我 我们 可以 想 看 陪 等 你 他 这 如果 还 请 就 希望 最近 一直 在 …… 再 别
别急 不要 抱歉 对不起 等待 想念 想你 陪你 记得 记住 这里 那里 哪里 她 它 他们 你们
今天 后来 以后 现在 过去 好像 也许 可能 应该 需要 能 会 好 好的 是 不是 不 也 的 了 又
值得 关系 没关系 忙 回来 回 回复 消息 再见 解释 不用 愿意 愿 意 说 听 说话 去 到 做
支持 爱 相信 喜欢 继续 下一 步 下一步 当然 没问题 没事 没有 一定 一点 原则上 接住 选择
想起 知道 理解 和 但 可 可是 所以 只是 一起 依然 始终 永远 默默 仍 在等 等你 对 不起
真的 有 更 让 放心 欢迎 高兴 安静 出现 见 见面 不如 感谢 祝 祝福 很 想想 只 吗 呢 吧
看来 像 久 点 急 许 得 太 多 快 少 还是 事 问题 特 地 为 时间 新的 一个 重要 答案 方向
替 高 开心 兴 歌 声 哪 一天 天 次 起 回答 错 就在 都 躲 藏 逃 避 绕 你的 句
累 难过 说得 想得 问得 太多 太快 不够 了吧 了吗 特意 急着 有了 也有 还有
更好的 别的 我也 我会 替你 哪一天 有一天 记起 不去 没去 不会 不躲 不说 不逃 不藏
不避 不绕 不回 我在 晚安
啊 抱 望 要 记 走 躬 躺 过 问 难
， 。 ！ ？ …
""".split()

# Han characters here all have Unicode category Lo. Under the o200k_base
# pattern, a run of them may absorb one leading punctuation mark.
PIECES = re.compile(r"[，。！？…]?[\u4e00-\u9fff]+|[，。！？…]+")


def read_ranks(path):
    if path:
        table = path.read_bytes()
    else:
        with urlopen(URL, timeout=30) as response:
            table = response.read()
    if hashlib.sha256(table).hexdigest() != DIGEST:
        raise ValueError("The o200k_base file differs from the official table")
    return {base64.b64decode(value): int(rank)
            for value, rank in (line.split() for line in table.splitlines())}


def bpe(piece, ranks):
    parts = [bytes([byte]) for byte in piece.encode("utf-8")]
    while len(parts) > 1:
        # Merge the lowest-ranked adjacent pair, breaking ties to the left.
        rank, pos = min((ranks.get(a + b, float("inf")), i)
                        for i, (a, b) in enumerate(zip(parts, parts[1:])))
        if rank == float("inf"):
            break
        parts[pos:pos + 2] = [parts[pos] + parts[pos + 1]]
    return parts


def encode(text, ranks):
    pieces = PIECES.findall(text)
    if not pieces or "".join(pieces) != text:
        raise ValueError(f"Unsupported character in {text!r}")
    decoder = codecs.getincrementaldecoder("utf-8")()
    tokens = []
    for piece in pieces:
        for part in bpe(piece, ranks):
            display = decoder.decode(part)
            token = {"id": ranks[part], "text": display}
            if display.encode("utf-8") != part:
                # A partial character is displayed on the completing token.
                token["bytes"] = list(part)
            tokens.append(token)
    decoder.decode(b"", final=True)
    if "".join(token["text"] for token in tokens) != text:
        raise ValueError(f"Round-trip failure for {text!r}")
    return tokens


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--table", type=Path, help="Local o200k_base.tiktoken file")
    parser.add_argument("--check", action="store_true", help="Compare without writing")
    args = parser.parse_args()
    ranks = read_ranks(args.table)
    lyrics = json.loads((DATA / "lyrics.json").read_text(encoding="utf-8"))
    lines = {str(i): encode(lyrics[i]["text"], ranks) for i in range(61, 79)}
    candidates = {key: encode(key, ranks) for key in CANDIDATES}
    data = {"encoding": "o200k_base", "lines": lines, "candidates": candidates}
    output = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if args.check:
        if TARGET.read_text(encoding="utf-8") != output:
            raise SystemExit(f"Outdated token map: {TARGET}")
    else:
        TARGET.write_text(output, encoding="utf-8")
    print(f"{len(lines)} lyric lines, {len(candidates)} candidates verified")


if __name__ == "__main__":
    main()
