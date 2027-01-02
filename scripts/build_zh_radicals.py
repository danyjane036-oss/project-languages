#!/usr/bin/env python3
"""Tạo src/data/zh/radicals.json (bộ thủ, Giai đoạn 0) từ scripts/zh/radicals.txt.

    python3 scripts/build_zh_radicals.py

Chữ ví dụ lấy từ hanzi.json. Bộ và thành phần của từng chữ nằm ở scripts/zh/radical-parts.json,
trích từ Make Me a Hanzi (dictionary.txt). Khi có chữ mới, tải file đó về rồi chạy với --parts:

    python3 scripts/build_zh_radicals.py --parts dictionary.txt
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
DATA = HERE.parent / "src" / "data" / "zh"
PARTS = HERE / "zh" / "radical-parts.json"
# Xếp bộ trong nguồn không giúp nhớ nghĩa (giản thể đổi hình, hoặc bộ chỉ là một phần nét)
SKIP = {"冫": "习", "户": "居", "人": "今以"}
LOOK = {"⺼": "月", "⺮": "竹", "飠": "饣"}


def parts_from(path, chars):
    rows = {}
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        d = json.loads(line)
        rows[d["character"]] = d

    def walk(c, seen):
        for p in rows.get(c, {}).get("decomposition", ""):
            if "⿰" <= p <= "⿻" or p in "？?" or p in seen:
                continue
            seen.append(p)
            walk(p, seen)
        return seen

    return {c: [rows[c]["radical"], "".join(walk(c, []))] for c in chars if c in rows}


def main():
    hanzi = json.loads((DATA / "hanzi.json").read_text(encoding="utf-8"))
    if "--parts" in sys.argv:
        parts = parts_from(sys.argv[sys.argv.index("--parts") + 1], hanzi)
        PARTS.write_text("{\n" + ",\n".join(f"{json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}" for k, v in parts.items()) + "\n}\n", encoding="utf-8")
    parts = json.loads(PARTS.read_text(encoding="utf-8"))

    lessons, pairs, in_pairs = [], [], False
    for line in (HERE / "zh" / "radicals.txt").read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("//"):
            continue
        if line.startswith("=="):
            in_pairs = True
            continue
        f = [x.strip() for x in line.lstrip("# ").split("|")]
        if in_pairs:
            assert len(f) == 7 and f[2] in hanzi and f[5] in hanzi, line
            pairs.append({"a": f[:3], "b": f[3:6], "tip": f[6]})
        elif line.startswith("#"):
            lessons.append({"n": len(lessons) + 1, "title": f[0], "short": f[1], "items": []})
        else:
            assert len(f) == 11, line
            glyph, full, hv, name, py, pos, mean, hint, ja, keys, first = f
            missing = [c for c in first if c not in hanzi]
            assert not missing or print("bỏ chữ chưa có:", glyph, missing) is None
            head = [c for c in first if c in hanzi]
            rest = [c for c, (r, _) in parts.items() if keys and r in keys and c not in head and c not in SKIP.get(r, "")]
            rest.sort(key=lambda c: hanzi[c]["lesson"])
            for c in head:
                if keys and parts[c][0] not in keys:
                    print("bộ khác nguồn:", glyph, c, parts[c])
            # chính chữ làm bộ thì không phải ví dụ hay, để cuối
            chars = [c for c in head + rest if c not in (glyph, full)] + [c for c in head + rest if c in (glyph, full)]
            lessons[-1]["items"].append({"id": hv.lower(), "r": glyph, "full": full, "hv": hv, "name": name, "py": py, "pos": pos, "mean": mean, "hint": hint, "ja": ja, "chars": "".join(chars)})

    items = [i for l in lessons for i in l["items"]]
    assert len({i["id"] for i in items}) == len(items)
    # chữ nào còn nhìn thấy bộ khác trong danh sách, để bài luyện không đưa bộ đó làm đáp án sai
    norm = lambda s: {LOOK.get(c, c) for c in s}
    shapes = {i["id"]: norm(i["r"] + i["full"]) for i in items}
    owner = {}
    for i in items:
        for c in i["chars"]:
            assert c not in owner, (c, owner.get(c), i["id"])
            owner[c] = i["id"]
    also = {}
    for c, o in owner.items():
        seen = norm(parts[c][0] + parts[c][1] + c)
        other = [i for i, s in shapes.items() if i != o and s & seen]
        if other:
            also[c] = other
    out = {"lessons": lessons, "pairs": pairs, "also": also}
    (DATA / "radicals.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(lessons), "bài,", len(items), "bộ,", len(owner), "chữ trên", len(hanzi))
    for i in items:
        print(i["r"], i["hv"], i["chars"])


if __name__ == "__main__":
    main()
