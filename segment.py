import base64
import json
import re
from collections import Counter
from pathlib import Path

import jieba


root = Path(__file__).resolve().parent


def payload(path):
    return json.loads(path.read_text(encoding="utf8").split("=", 1)[1].strip().rstrip(";"))


def tokenizer():
    engine = jieba.Tokenizer()
    engine.initialize()
    for word in payload(root / "data/meanings.js"):
        if len(word) >= 3 and not engine.FREQ.get(word):
            engine.add_word(word, 50)
    source = (root / "terms.js").read_text(encoding="utf8")
    vocabulary = source.split("const vocabulary=`")[1].split("`")[0].split()
    preferred = source.split("const preferred=")[1].split(".sort(")[0]
    glossary = source.split("const glossary={")[1].split("}")[0]
    for word in vocabulary + re.findall(r"'([\u4e00-\u9fff]+)'", preferred) + re.findall(r"(\w+):", glossary):
        engine.add_word(word, max(engine.FREQ.get(word, 0), 2000))
    return engine


def encode(article, engine, counts):
    text = "".join(article["paras"])
    bits = bytearray((len(text.encode("utf-16-le")) // 2 + 7) // 8)
    offset = 0
    for paragraph in article["paras"]:
        for match in re.finditer(r"[\u4e00-\u9fff]+|[^\u4e00-\u9fff]+", paragraph):
            fragment = match.group()
            if not "\u4e00" <= fragment[0] <= "\u9fff":
                offset += len(fragment.encode("utf-16-le")) // 2
                continue
            words = engine.lcut(fragment, HMM=False)
            assert "".join(words) == fragment
            for word in words:
                bits[offset // 8] |= 1 << (offset % 8)
                counts[word] += 1
                offset += len(word)
    assert offset == len(text.encode("utf-16-le")) // 2
    return base64.b64encode(bits).decode("ascii")


def build():
    engine = tokenizer()
    counts = Counter()
    volumes = {}
    for path in sorted((root / "data/vols").glob("*.js")):
        volumes[path.stem] = {article["n"]: encode(article, engine, counts)
                              for article in payload(path)["articles"]}
    rows = [json.dumps(name, ensure_ascii=False) + ":" + json.dumps(volume, separators=(",", ":"))
            for name, volume in volumes.items()]
    output = "const wordStarts={\n" + ",\n".join(rows) + "\n}\n"
    (root / "segments.js").write_bytes(output.encode("utf8"))
    print(len(volumes), sum(map(len, volumes.values())), len(counts), sum(counts.values()))


if __name__ == "__main__":
    build()
