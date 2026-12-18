#!/usr/bin/env python3
"""Tạo dữ liệu cho 3 chủ đề tiếng Nhật: kính ngữ, tự/tha động từ, ngữ pháp tương đồng.

Nguồn soạn tay: scripts/ja/topics/{keigo,jitadou,similar}.json (câu viết thường, không cần furigana).
Kết quả: src/data/ja/{keigo,jitadou,similar}.json, có furigana {漢字|かな} tự sinh.
«…» đánh dấu phần cần tô màu (giữ nguyên qua bước thêm furigana).

    pip install fugashi unidic-lite
    python3 scripts/build_ja_topics.py
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
from build_ja_grammar import Furi  # noqa: E402

SRC = HERE / "ja" / "topics"
OUT = HERE.parent / "src" / "data" / "ja"
JA_KEYS = {"ja", "q", "plain", "polite", "keigo", "son", "ken"}
KANJI = re.compile(r"[一-鿿々]")


def main():
    furi = Furi(None)

    def R(s: str) -> str:
        if not KANJI.search(s):
            return s
        # ruby từng đoạn, giữ «» nguyên chỗ
        parts = re.split(r"([«»])", s)
        return "".join(p if p in "«»" else furi.ruby(p) for p in parts)

    def walk(x, key=None):
        if isinstance(x, dict):
            return {k: walk(v, k) for k, v in x.items()}
        if isinstance(x, list):
            if key in ("ej", "et"):
                return [R(x[0]), x[1], R(x[2])]
            if key == "polite":
                return [[R(a), R(b), c] for a, b, c in x] if x and isinstance(x[0], list) else [walk(v) for v in x]
            if key == "options":
                return [R(v) for v in x]
            return [walk(v, key if key in JA_KEYS else None) for v in x]
        if isinstance(x, str) and key in JA_KEYS:
            return R(x)
        return x

    for name in ("keigo", "jitadou", "similar"):
        data = json.loads((SRC / f"{name}.json").read_text(encoding="utf-8"))
        (OUT / f"{name}.json").write_text(json.dumps(walk(data), ensure_ascii=False, indent=1), encoding="utf-8")
        print("ghi", OUT / f"{name}.json")


if __name__ == "__main__":
    main()
