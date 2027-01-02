#!/usr/bin/env python3
"""Soạn ngữ pháp N3 (CHƯA đưa lên web).

Chuẩn: Soumatome N3 (6 tuần × 6 ngày, 131 mẫu) -> key N3:1 … N3:36 (tuần 1 ngày 1 = N3:1).
Bổ sung: Shinkanzen Master N3 -> ghi chú "Shinkanzen: …" trong từng mẫu Soumatome tương ứng,
và 3 bài N3:37–39 gồm các mẫu Shinkanzen có mà Soumatome không dạy riêng.
Ví dụ và giải thích viết mới; nguồn tham khảo là 2 file tóm tắt trong Drive (Japanese/N3).

Nguồn soạn: scripts/ja/n3/grammar-src/week1..6.json, shinkanzen.json
Kết quả:    scripts/ja/n3/data/grammar.json (cùng định dạng src/data/ja/grammar.json)

Chạy (cần fugashi + unidic-lite):
    python3 scripts/build_ja_n3_grammar.py [--dic <dicdir>]
"""
import argparse
import json
from pathlib import Path

from build_ja_grammar import Furi

HERE = Path(__file__).parent
SRC = HERE / "ja" / "n3" / "grammar-src"
OUT = HERE / "ja" / "n3" / "data" / "grammar.json"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dic")
    ap.add_argument("--nhap", action="store_true", help="lấy cả bài đọc chưa duyệt, chỉ để xem thử trên máy")
    a = ap.parse_args()
    furi = Furi(a.dic)

    lessons = []
    # bài đọc: chỉ đưa lên web bài có "duyet": true
    readings = {k: r for k, r in json.loads((SRC.parent / "readings.json").read_text(encoding="utf-8")).items() if r["duyet"] or a.nhap}

    def reading(key):
        r = readings.get(key)
        if r:
            assert r.get("source", {}).keys() >= {"name", "url", "license"}, f"{key}: bài đọc phải có nguồn (source: name, url, license)"
        return r and {
            "source": r["source"],
            "title": furi.ruby(r["title"]), "paragraphs": [furi.ruby(p) for p in r["paragraphs"]], "vi": r["vi"],
            "questions": [{"q": furi.ruby(q["q"]), "options": [furi.ruby(o) for o in q["options"]], "answer": q["answer"], "vi": ""} for q in r["questions"]],
        }

    def build(L, key, title, label):
        pts = []
        for i, p in enumerate(L["points"]):
            pts.append({
                "id": f"{key.replace(':', '-').lower()}-g{i + 1}",
                "pattern": p["p"], "meaning": p["m"], "form": p.get("f", ""),
                "explain": p.get("x", []), "notes": p.get("n", []), "dm": label,
                "examples": [{"ja": furi.ruby(ja), "vi": vi} for ja, vi in p.get("e", [])],
                "make": [],
            })
        lessons.append({"key": key, "title": title, "intro": L.get("intro", ""), "points": pts, "reading": reading(key), "drills": []})

    for wk in range(1, 7):
        days = json.loads((SRC / f"week{wk}.json").read_text(encoding="utf-8"))
        assert len(days) == 6, f"tuần {wk} phải có 6 ngày"
        for d, L in enumerate(days, 1):
            build(L, f"N3:{(wk - 1) * 6 + d}", f"Tuần {wk} · Ngày {d}: {L['title']}", f"Soumatome N3 · Tuần {wk} Ngày {d}")
    for i, L in enumerate(json.loads((SRC / "shinkanzen.json").read_text(encoding="utf-8")), 1):
        build(L, f"N3:{36 + i}", L["title"], "Shinkanzen N3")

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(lessons, ensure_ascii=False, indent=0), encoding="utf-8")
    sou = sum(len(l["points"]) for l in lessons if int(l["key"].split(":")[1]) <= 36)
    shin = sum(len(l["points"]) for l in lessons) - sou
    notes = sum(1 for l in lessons for p in l["points"] if any(n.startswith("Shinkanzen") for n in p["notes"]))
    print(f"bài {len(lessons)} · Soumatome {sou} mẫu ({notes} mẫu có ghi chú Shinkanzen) · Shinkanzen thêm {shin} mẫu")


if __name__ == "__main__":
    main()
