#!/usr/bin/env python3
"""Thêm phần luyện đoạn (đọc hiểu, điền từ, nghe, viết đoạn) cho HSK 4 vào src/data/zh/lessons.json.

Chạy SAU build_zh_data.py và build_zh_reading.py:
    python3 scripts/build_zh_skills.py

Nguồn: scripts/zh/skills4.json (tự soạn), khoá là số bài toàn cục (HSK 4 · Bài 1 = 49).
Script báo từ chưa học tới bài đó và bài mẫu viết đoạn ngắn hơn 80 chữ.
"""
import json
import re
from pathlib import Path

from build_zh_data import sentence

HERE = Path(__file__).parent
PATH = HERE.parent / "src/data/zh/lessons.json"
HAN = re.compile(r"[一-鿿]")


def main():
    words = json.loads((HERE.parent / "src/data/zh/words.json").read_text(encoding="utf-8"))
    first: dict = {}
    for w in words:
        first.setdefault(w["hanzi"], w)
    skills = json.loads((HERE / "zh/skills4.json").read_text(encoding="utf-8"))
    lessons = json.loads(PATH.read_text(encoding="utf-8"))
    problems = []

    def marks(zh: str, n: int) -> list[int]:
        hl, i = [], 0
        while i < len(zh):
            if not HAN.match(zh[i]):
                hl.append(0)
                i += 1
                continue
            tok = next((zh[i : i + k] for k in range(5, 0, -1) if zh[i : i + k] in first and first[zh[i : i + k]]["lesson"] <= n), zh[i])
            w = first.get(tok)
            if not w or w["lesson"] > n:
                problems.append((n, zh[max(0, i - 2) : i + 3]))
            hl += [((3 if w["extra"] else 2) if w and w["lesson"] == n else 0)] * len(tok)
            i += len(tok)
        return hl

    def sent(zh: str, vi: str, n: int) -> dict:
        return {"zh": zh, "vi": vi, "py": sentence(zh), "hl": marks(zh, n)}

    def questions(qs: list, n: int) -> list:
        for q in qs:
            assert 0 <= q["answer"] < len(q["options"])
            marks(q["q"] + "，".join(q["options"]) + q["why"], n)
            q["py"] = sentence(q["q"])
        return qs

    for L in lessons:
        L.pop("skills", None)
        S = skills.get(str(L["n"]))
        if not S:
            continue
        n = L["n"]
        R, C, E = S["reading"], S["cloze"], S["essay"]
        marks(C["text"] + "".join(C["bank"]), n)
        assert all(a in C["bank"] for a in C["answers"]) and C["text"].count("（") == len(C["answers"])
        size = sum(len(HAN.findall(zh)) for zh, _ in E["sample"])
        if size < 80:
            raise SystemExit(f"Bài {n}: bài mẫu chỉ có {size} chữ")
        L["skills"] = {
            "reading": {
                "title": R["title"],
                "vi_title": R["vi_title"],
                "title_py": sentence(R["title"]),
                "sentences": [sent(zh, vi, n) for zh, vi in R["sentences"]],
                "questions": questions(R["questions"], n),
            },
            "cloze": C,
            "listening": [
                {"name": p["name"], "lines": [{"sp": sp, **sent(zh, vi, n)} for sp, zh, vi in p["lines"]], "questions": questions(p["questions"], n)}
                for p in S["listening"]
            ],
            "essay": {**E, "title_py": sentence(E["title"]), "sample": [sent(zh, vi, n) for zh, vi in E["sample"]]},
        }
    PATH.write_text(json.dumps(lessons, ensure_ascii=False, indent=0), encoding="utf-8")
    print("Luyện đoạn:", ", ".join(skills), "· từ chưa học:", problems or "không có")


if __name__ == "__main__":
    main()
