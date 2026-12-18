"""Gắn loại từ cho từ vựng N5, N4 để tô màu chữ: n danh từ, v động từ, a tính từ, d phó từ, o khác.

Ưu tiên cột "type" trong file từ vựng; từ chưa có loại thì đoán bằng fugashi + UniDic-lite.

    pip install fugashi unidic-lite
    python3 scripts/build_ja_pos.py      # ghi src/data/ja/pos.json
"""
import json
import re
from pathlib import Path

import fugashi

ROOT = Path(__file__).resolve().parent.parent
VOCAB = ROOT / "src/data/ja/vocab.json"
OUT = ROOT / "src/data/ja/pos.json"

TYPE_MAP = {"V": "v", "Ｖ": "v", "NV": "v", "ＮV": "v", "N": "n", "N/Adv": "n", "A": "a", "N/A": "a", "Adv/A": "a", "Adv": "d"}

tagger = fugashi.Tagger()


def guess(word: str) -> str:
    if "「な」" in word or word.endswith("な"):
        return "a"
    w = re.sub(r"[（(].*?[)）]|「.*?」|[〜~～\s]", "", word)
    if not w:
        return "o"
    # Câu/cụm giao tiếp (có trợ từ, quá dài) thì không tô theo loại từ
    if len(w) > 8 or re.search(r"[をがはでにへ][^ぁ-ゖ]*(ます|です|か)$", w) or re.search(r"(です|ですか|ました)$", w):
        return "o"
    if re.search(r"(します|する)$", w):
        return "v"
    toks = [t for t in tagger(w) if t.feature.pos1 not in ("接頭辞",)]
    if not toks:
        return "o"
    t = toks[0]
    p1, p3 = t.feature.pos1, t.feature.pos3
    if p1 == "動詞":
        return "v"
    if p1 in ("形容詞", "形状詞"):
        return "a"
    if p1 == "名詞":
        return "a" if p3 == "形状詞可能" and len(toks) == 1 else "n"
    if p1 == "副詞":
        return "d"
    if p1 == "代名詞":
        return "n"
    return "o"


def main():
    vocab = json.loads(VOCAB.read_text(encoding="utf-8"))
    out = {}
    for w in vocab:
        if w["level"] not in ("N5", "N4"):
            continue
        out[w["id"]] = TYPE_MAP.get(w["type"].strip()) or guess(w["word"])
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding="utf-8")
    from collections import Counter
    print(len(out), Counter(out.values()))


if __name__ == "__main__":
    main()
