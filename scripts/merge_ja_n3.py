#!/usr/bin/env python3
"""Gộp dữ liệu N3 (scripts/ja/n3/data) vào dữ liệu web src/data/ja.

Chạy lại được nhiều lần: xoá phần N3 cũ rồi thêm lại, không đụng id N5/N4.
build_ja_data.py và build_ja_grammar.py tự gọi bước này ở cuối, nên dựng lại N5/N4 không làm mất N3.

    python3 scripts/merge_ja_n3.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
N3 = ROOT / "scripts" / "ja" / "n3" / "data"
OUT = ROOT / "src" / "data" / "ja"


def load(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))


def save(p: Path, data):
    p.write_text(json.dumps(data, ensure_ascii=False, indent=0), encoding="utf-8")


def merge_vocab_kanji():
    vocab = [w for w in load(OUT / "vocab.json") if w["level"] != "N3"] + load(N3 / "vocab.json")
    save(OUT / "vocab.json", vocab)

    kanji = {k: v for k, v in load(OUT / "kanji.json").items() if v["level"] != "N3"}
    # từ Kanji 700 cho chữ N5/N4 (chỉ thêm từ chưa có)
    for ch, words in load(N3 / "kanji-n5n4-them-tu.json").items():
        if ch in kanji:
            have = {w["word"] for w in kanji[ch]["words"]}
            kanji[ch]["words"] += [w for w in words if w["word"] not in have]
    for ch, v in load(N3 / "kanji.json").items():
        if ch not in kanji:
            kanji[ch] = {**v, "words": [{k: x for k, x in w.items() if k != "extra"} for w in v["words"]]}
    save(OUT / "kanji.json", kanji)

    groups = [g for g in load(OUT / "kanji-groups.json") if g["level"] != "N3"] + load(N3 / "kanji-groups.json")
    save(OUT / "kanji-groups.json", groups)


def merge_grammar():
    lessons = [l for l in load(OUT / "grammar.json") if not l["key"].startswith("N3:")] + load(N3 / "grammar.json")
    save(OUT / "grammar.json", lessons)


def main():
    merge_vocab_kanji()
    merge_grammar()
    print("Đã gộp N3 vào src/data/ja")


if __name__ == "__main__":
    main()
