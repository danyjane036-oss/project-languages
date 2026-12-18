#!/usr/bin/env python3
"""Tải dữ liệu thứ tự nét (Nhật) cho các kanji N5/N4 từ KanjiVG.

Chạy:  python3 scripts/build_ja_strokes.py
Ra:    public/ja/strokes/<chữ>.json  = {"strokes": ["M..", ...]}  (khung 109×109, nét theo thứ tự viết)

Nguồn: KanjiVG (https://kanjivg.tagaini.net), © Ulrich Apel, giấy phép CC BY-SA 3.0.
Dùng KanjiVG thay vì dữ liệu hanzi-writer (chữ Trung) vì thứ tự nét và dạng chữ là của tiếng Nhật.
"""
import json
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).parent.parent
OUT = ROOT / "public/ja/strokes"
URL = "https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/{:05x}.svg"


def main():
    kanji = json.loads((ROOT / "src/data/ja/kanji.json").read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    missing = []
    for ch in kanji:
        try:
            svg = urllib.request.urlopen(URL.format(ord(ch)), timeout=30).read().decode("utf-8")
        except Exception:
            missing.append(ch)
            continue
        paths = re.findall(r'<path id="kvg:[0-9a-f]+-s(\d+)"[^>]*\sd="([^"]+)"', svg)
        strokes = [d for _, d in sorted(paths, key=lambda p: int(p[0]))]
        (OUT / f"{ch}.json").write_text(json.dumps({"strokes": strokes}, ensure_ascii=False), encoding="utf-8")
    (OUT / "LICENSE.txt").write_text(
        "Dữ liệu nét từ KanjiVG (https://kanjivg.tagaini.net)\nCopyright (C) Ulrich Apel. CC BY-SA 3.0\n", encoding="utf-8"
    )
    print(len(kanji) - len(missing), "chữ; thiếu:", "".join(missing) or "không có")


if __name__ == "__main__":
    main()
