"""Soạn dữ liệu từ vựng + kanji N3 (CHƯA đưa lên web).

Nguồn:
- File Google Sheets "Từ vựng + Kanji" trong Drive của Elena (thư mục Japanese/N3), tải về dạng .xlsx:
  * các trang "Mimikara 1 - 3" … "Mimikara 10 - 12": từ vựng N3 theo sách Mimikara Oboeru N3.
  * trang "Soumatome Kanji": kanji theo sách Soumatome N3 Kanji (cột = tuần 1–6, Part A–F = ngày 1–6).
- scripts/ja/n3/kanji-n3-list.json: danh sách 384 kanji N3 (âm Hán Việt + từ ví dụ), lấy từ file
  "[N3] Kanji" (Phá Đảo Tiếng Nhật) trong cùng thư mục, dùng để BỔ SUNG chữ/từ mà Soumatome không có.
- kanji.json (KANJIDIC2 qua davidluzgouveia/kanji-data) + hanvietData.js (hanviet-pinyin-words): như build_ja_data.py.

Chạy:
    python3 scripts/build_ja_n3.py --sheet "Từ vựng + Kanji.xlsx" --kanjidb kanji.json \
        --hanviet hanvietData.js --out scripts/ja/n3/data

Kết quả (cùng định dạng với src/data/ja/*.json của N5/N4, level "N3"):
    vocab.json, kanji.json, kanji-groups.json
Khi Elena đồng ý đưa N3 lên web thì gộp các file này vào src/data/ja (không đổi id cũ của N5/N4).
"""

import argparse
import json
import re
from pathlib import Path

import openpyxl

from build_ja_data import KANJI_RE, clean, hv_of, load_hanviet

HERE = Path(__file__).parent
ROOT = HERE.parent

# Loại từ trong sheet Mimikara -> ký hiệu đang dùng ở dữ liệu N5/N4 (type, group)
TYPE_MAP = {
    "N": ("N", ""), "V": ("V", None), "N / V": ("NV", "III"),
    "Aい": ("A", "い"), "Aな": ("A", "な"),
    "N / Aな": ("N/A", "な"), "Aな / N": ("N/A", "な"),
    "Adv": ("Adv", ""), "Adv / N": ("N/Adv", ""), "Conj": ("Conj", ""), "Adv / Conj": ("Conj", ""),
    "N / Aな / V": ("NV", "III"), "N / V / Aな": ("NV", "III"),
    "Adv / N / Aな": ("N/Adv", ""), "Adv / Aな": ("Adv", ""),
}
# Lỗi gõ trong sheet (giữ nguyên sheet gốc, chỉ sửa ở dữ liệu xuất ra)
HV_FIX = {"横": "HOÀNH", "戻": "LỆ", "払": "PHẤT", "礼": "LỄ", "辞": "TỪ", "温": "ÔN", "灯": "ĐĂNG", "齢": "LINH",
          "携": "HUỀ", "涙": "LỆ", "奥": "ÁO", "与": "DỮ", "頼": "LẠI", "抜": "BẠT", "盗": "ĐẠO",
          "挙": "CỬ", "狭": "HIỆP", "恵": "HUỆ", "恋": "LUYẾN", "挟": "HIỆP", "滞": "TRỆ", "寿": "THỌ", "悩": "NÃO",
          "湿": "THẤP", "欧": "ÂU", "捜": "SƯU"}
WORD_FIX = {("てきとな", "敵とな"): ("適当な", "てきとうな")}


def parse_mimikara(wb):
    words = []
    for ws in wb.worksheets:
        if not ws.title.strip().startswith("Mimikara"):
            continue
        for r in ws.iter_rows(min_row=2, values_only=True):
            r = [clean(c) for c in r[:6]] + [""] * 6
            lesson, kanji, kana, meaning, wtype, group = r[:6]
            if not lesson or not (kanji or kana) or not meaning:
                continue
            kanji, kana = WORD_FIX.get((kana, kanji), (kanji, kana))
            if "・" in kana and KANJI_RE.search(kana):
                kana = kana.split("・")[0]
            if not wtype and (kanji or kana).endswith("な"):
                wtype = "Aな"
            t, g = TYPE_MAP.get(wtype, (wtype or "N", ""))
            if g is None:
                g = group
            if t == "NV" and not group and wtype == "N / V":
                g = "III"
            words.append({"level": "N3", "lesson": lesson, "word": kanji or kana,
                          "reading": kana if kanji else "", "meaning": meaning, "type": t, "group": g})
    return words


def parse_soumatome(ws):
    """Trả về [(tuần, ngày, [từ…])]: cột khối 5 ô = tuần, Part 1A…1F = ngày 1…6."""
    days = {}
    for r in ws.iter_rows(min_row=2, values_only=True):
        for b in range(6):
            part, kanji, kana, meaning = (clean(c) for c in r[b * 5:b * 5 + 4])
            if not part or not kanji:
                continue
            m = re.match(r"(\d)([A-F])", part)
            wk, day = int(m.group(1)), "ABCDEF".index(m.group(2)) + 1
            word = re.sub(r"\s*\(な\)", "", kanji).replace("\\~", "～").replace("~", "～")
            days.setdefault((wk, day), []).append({"word": word, "reading": kana.replace("~", "～"), "meaning": meaning})
    return [(wk, d, days[(wk, d)]) for wk, d in sorted(days)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sheet", required=True)
    ap.add_argument("--kanjidb", required=True)
    ap.add_argument("--hanviet", required=True)
    ap.add_argument("--out", default=str(HERE / "ja" / "n3" / "data"))
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    ov = json.loads((HERE / "hanviet-overrides.json").read_text(encoding="utf-8"))
    overrides, word_overrides = ov.get("chars", {}), ov.get("words", {})
    hv = load_hanviet(Path(a.hanviet))
    kdb = json.loads(Path(a.kanjidb).read_text(encoding="utf-8"))
    n3list = json.loads((HERE / "ja" / "n3" / "kanji-n3-list.json").read_text(encoding="utf-8"))
    n3 = {k["char"]: k for k in n3list}
    overrides.update({k: v for k, v in HV_FIX.items() if k not in overrides})
    for k in n3list:  # âm Hán Việt của danh sách N3 đáng tin hơn bảng tự động
        overrides.setdefault(k["char"], k["hanviet"])

    wb = openpyxl.load_workbook(a.sheet, data_only=True)

    # ---- Từ vựng (Mimikara) ----
    words = parse_mimikara(wb)
    # Bài trên web = 36 ngày Soumatome + 3 bài Shinkanzen; từ Mimikara chia đều theo thứ tự.
    # id giữ theo phần Mimikara (1A, 1B…) để không đổi khi chia lại.
    N_LESSONS = 39
    per = -(-len(words) // N_LESSONS)
    seen = {}
    for i, w in enumerate(words):
        part = w["lesson"]
        w["lesson"] = str(i // per + 1)
        w["part"] = part
        base = f"n3-{part}-{w['word']}"
        seen[base] = seen.get(base, 0) + 1
        w["id"] = base if seen[base] == 1 else f"{base}-{seen[base]}"
        w["hanviet"] = word_overrides.get(w["word"]) or " ".join(
            h for h in (hv_of(c, hv, overrides) for c in KANJI_RE.findall(w["word"])) if h)

    # ---- Kanji: Soumatome làm chuẩn, danh sách N3 bổ sung ----
    learned = set(json.loads((ROOT / "src" / "data" / "ja" / "kanji.json").read_text(encoding="utf-8")))
    groups, kanji = [], {}

    def add(ch, gid, day, extra_words):
        info = kdb.get(ch, {})
        h = hv_of(ch, hv, overrides)
        kanji[ch] = {
            "char": ch, "level": "N3", "group": gid, "day": day, "hanviet": h,
            "on": [r.replace(".", "") for r in info.get("readings_on", [])],
            "kun": info.get("readings_kun", []),
            "strokes": info.get("strokes"),
            "meaningsEn": info.get("meanings", [])[:4],
            "words": extra_words,
        }

    by_week = {}
    for wk, day, entries in parse_soumatome(wb["Soumatome Kanji "] if "Soumatome Kanji " in wb.sheetnames else wb["Soumatome Kanji"]):
        by_week.setdefault(wk, []).append((day, entries))
    for wk, days in sorted(by_week.items()):
        gid = f"n3-sou-{wk}"
        mains = []
        cur = None
        for day, entries in days:
            for e in entries:
                ks = KANJI_RE.findall(e["word"])
                if cur in ks:  # từ tiếp theo của cùng một chữ
                    kanji[cur]["words"].append(e)
                    continue
                # chữ chính của từ: chữ N3 chưa học, ưu tiên chữ xuất hiện ở từ liền trước/sau trong sách
                new = [k for k in ks if k not in learned]
                target = next((k for k in new if k in kanji), None) or (new[0] if new else None)
                if target is None:
                    cur = None
                    continue
                if target not in kanji:
                    add(target, gid, f"{wk}-{day}", [])
                    mains.append(target)
                kanji[target]["words"].append(e)
                cur = target
        learned.update(mains)
        groups.append({"id": gid, "level": "N3", "name": f"Soumatome tuần {wk}", "kanji": mains})

    def vocab_words(ch, n):
        return [{"word": w["word"], "reading": w["reading"], "meaning": w["meaning"], "extra": True}
                for w in words if ch in w["word"]][:n]

    # bổ sung từ ví dụ (danh sách N3 + từ vựng Mimikara) cho chữ Soumatome, tối đa 2 từ
    for ch, k in kanji.items():
        have = {w["word"] for w in k["words"]}
        more = [dict(w, extra=True) for w in n3.get(ch, {}).get("words", [])] + vocab_words(ch, 4)
        for w in more:
            if len([x for x in k["words"] if x.get("extra")]) >= 2:
                break
            if w["word"] not in have:
                k["words"].append(w)
                have.add(w["word"])

    # Kanji 700 (bản dịch Minato Dorimu, Elena gửi): chữ chưa có -> nhóm theo bài của sách
    k700 = json.loads((HERE / "ja" / "n3" / "kanji-700.json").read_text(encoding="utf-8"))
    hv700 = {r["word"]: r["hanviet"] for r in k700 if len(KANJI_RE.findall(r["word"])) == 1 and r["hanviet"]}
    by_lesson = {}
    for r in k700:
        for c in KANJI_RE.findall(r["word"]):
            if c != "々" and c not in kanji and c not in learned and c not in sum(by_lesson.values(), []):
                by_lesson.setdefault(r["lesson"], []).append(c)
    for les, chars in sorted(by_lesson.items()):
        gid = f"n3-k700-{les}"
        for c in chars:
            if c not in overrides and c in hv700:
                overrides[c] = hv700[c].split()[0]
            add(c, gid, "", [])
        groups.append({"id": gid, "level": "N3", "name": f"Kanji 700 · bài {les}", "kanji": chars})
    # gắn từ Kanji 700 vào mọi chữ N3 có trong từ (không đánh dấu bổ sung)
    for r in k700:
        w = {"word": r["word"], "reading": r["reading"], "meaning": r["meaning"]}
        for c in dict.fromkeys(KANJI_RE.findall(r["word"])):
            if c in kanji and r["word"] not in {x["word"] for x in kanji[c]["words"]}:
                kanji[c]["words"].append(w)

    # từ Kanji 700 chỉ gồm chữ N5/N4 (đã có trên web) mà trang chữ đó chưa có -> để riêng, gộp khi đưa N3 lên web
    old_k = json.loads((ROOT / "src" / "data" / "ja" / "kanji.json").read_text(encoding="utf-8"))
    old_have = {w["word"] for v in old_k.values() for w in v["words"]}
    old_words = {}
    for r in k700:
        cs = [c for c in dict.fromkeys(KANJI_RE.findall(r["word"])) if c != "々"]
        if cs and not any(c in kanji for c in cs) and r["word"] not in old_have:
            for c in cs:
                if c in old_k:
                    old_words.setdefault(c, []).append({"word": r["word"], "reading": r["reading"], "meaning": r["meaning"]})
    (out / "kanji-n5n4-them-tu.json").write_text(json.dumps(old_words, ensure_ascii=False, indent=0), encoding="utf-8")

    # chữ N3 (theo JLPT N3 của kanji-data) mà Soumatome và N5/N4 chưa dạy -> nhóm bổ sung,
    # chữ hay gặp trước, 30 chữ một nhóm. Chữ chỉ có trong danh sách Phá Đảo nhưng thuộc N2/N1 thì bỏ.
    own = json.loads((HERE / "ja" / "n3" / "kanji-extra-words.json").read_text(encoding="utf-8"))
    rest = [c for c, v in kdb.items() if v.get("jlpt_new") == 3 and c not in kanji and c not in learned]
    rest += [c for c in n3 if c not in rest and c not in kanji and c not in learned and kdb.get(c, {}).get("jlpt_new") == 3]
    rest.sort(key=lambda c: kdb.get(c, {}).get("freq") or 9999)
    for i in range(0, len(rest), 30):
        gid = f"n3-them-{i // 30 + 1}"
        chunk = rest[i:i + 30]
        for c in chunk:
            ws = [dict(w, extra=True) for w in n3.get(c, {}).get("words", [])]
            ws += [{"word": a, "reading": b, "meaning": m, "extra": True} for a, b, m in own.get(c, [])]
            have = {w["word"] for w in ws}
            ws += [w for w in vocab_words(c, 6) if w["word"] not in have][:max(0, 4 - len(ws))]
            add(c, gid, "", ws)
        groups.append({"id": gid, "level": "N3", "name": f"Bổ sung {i // 30 + 1}", "kanji": chunk})

    missing = [ch for ch, k in kanji.items() if not k["hanviet"]]
    (out / "vocab.json").write_text(json.dumps(words, ensure_ascii=False, indent=0), encoding="utf-8")
    (out / "kanji.json").write_text(json.dumps(kanji, ensure_ascii=False, indent=0), encoding="utf-8")
    (out / "kanji-groups.json").write_text(json.dumps(groups, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"vocab {len(words)} · kanji {len(kanji)} (Soumatome {sum(len(g['kanji']) for g in groups if 'sou' in g['id'])}) · groups {len(groups)}")
    if missing:
        print("Thiếu Hán Việt:", "".join(missing))


if __name__ == "__main__":
    main()
