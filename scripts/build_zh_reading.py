#!/usr/bin/env python3
"""Thêm phần Đọc hiểu (đoạn văn ngắn + câu hỏi) vào src/data/zh/lessons.json.

Chạy SAU build_zh_data.py (script đó ghi đè lessons.json):
    python3 scripts/build_zh_reading.py

Nguồn: scripts/zh/readings.json (tự soạn), khoá là số bài toàn cục (HSK 2 · Bài 1 = 16).
Đoạn văn chỉ dùng từ đã học tới bài đó; script báo các từ chưa học. Từ mới của bài được tô màu.
Cần pypinyin (MIT).
"""
import json
import re
from pathlib import Path

from pypinyin import Style, pinyin

from build_zh_data import BLANK_LEVELS

HERE = Path(__file__).parent
ROOT = HERE.parent
HAN = re.compile(r"[一-鿿]")
ERHUA = {"这儿", "那儿", "哪儿", "点儿", "会儿", "玩儿", "块儿", "边儿"}


def sentence(zh: str) -> list[list[str]]:
    py = pinyin(zh, style=Style.TONE, heteronym=False, errors=lambda s: list(s))
    out = []
    for i, (ch, p) in enumerate(zip(zh, py)):
        tone = p[0] if HAN.match(ch) else ""
        if ch == "儿" and i and any(zh[max(0, i - len(w) + 1) : i + 1] == w for w in ERHUA):
            tone = "r"
        out.append([ch, tone])
    return out


def main():
    words = json.loads((ROOT / "src/data/zh/words.json").read_text(encoding="utf-8"))
    first = {}
    for w in words:
        first.setdefault(w["hanzi"], w)
    longest = max(len(w) for w in first)
    readings = json.loads((HERE / "zh/readings.json").read_text(encoding="utf-8"))
    path = ROOT / "src/data/zh/lessons.json"
    lessons = json.loads(path.read_text(encoding="utf-8"))
    problems = []
    for L in lessons:
        R = readings.get(str(L["n"]))
        L.pop("reading", None)
        if not R or L["level"] in BLANK_LEVELS:
            continue
        n = L["n"]
        sents = []
        for zh, vi in R["sentences"]:
            hl, i = [], 0
            while i < len(zh):
                if not HAN.match(zh[i]):
                    hl.append(0)
                    i += 1
                    continue
                tok = zh[i]
                for size in range(min(longest, len(zh) - i), 0, -1):
                    if zh[i : i + size] in first:
                        tok = zh[i : i + size]
                        break
                w = first.get(tok)
                # từ của bài sau nhưng từng chữ đều đã học (vd 第一 = 第 + 一): tách từng chữ
                if w and w["lesson"] > n and len(tok) > 1 and all(c in first and first[c]["lesson"] <= n for c in tok):
                    tok, w = zh[i], first[zh[i]]
                if not w or w["lesson"] > n:
                    problems.append((n, tok))
                mark = (3 if w["extra"] else 2) if w and w["lesson"] == n else 0
                hl += [mark] * len(tok)
                i += len(tok)
            sents.append({"zh": zh, "vi": vi, "py": sentence(zh), "hl": hl})
        L["reading"] = {
            "title": R["title"],
            "vi_title": R["vi_title"],
            "title_py": sentence(R["title"]),
            "sentences": sents,
            "questions": R["questions"],
        }
    path.write_text(json.dumps(lessons, ensure_ascii=False, indent=0), encoding="utf-8")
    print("Đọc hiểu:", ", ".join(str(L["n"]) for L in lessons if "reading" in L) or "để trống", "· từ chưa học:", problems or "không có")


if __name__ == "__main__":
    main()
