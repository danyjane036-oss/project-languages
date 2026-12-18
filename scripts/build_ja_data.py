"""Chuyển file Google Sheets (tải về dạng .xlsx) thành dữ liệu JSON cho web.

Cách chạy (mỗi khi cập nhật file từ vựng/kanji trên Drive):

    python3 scripts/build_ja_data.py \
        --vocab "Từ vựng.xlsx" --kanji-n5 "KANJI N5.xlsx" --kanji-n4 "KANJI N4.xlsx" \
        --kanjidb kanji.json --hanviet hanvietData.js --out src/data/ja

- kanji.json: https://github.com/davidluzgouveia/kanji-data (dữ liệu gốc từ KANJIDIC2, EDRDG, CC BY-SA 4.0)
- hanvietData.js: gói npm hanviet-pinyin-words (MIT)
"""

import argparse
import json
import re
from pathlib import Path

import openpyxl

KANJI_RE = re.compile(r"[一-鿿々]")

# Một số chữ Nhật (shinjitai) khác dạng chữ phồn thể dùng trong bảng Hán Việt.
SHINJITAI = {
    "図": "圖", "気": "氣", "国": "國", "学": "學", "会": "會", "来": "來", "売": "賣", "読": "讀", "駅": "驛", "広": "廣",
    "転": "轉", "台": "臺", "医": "醫", "験": "驗", "説": "說", "発": "發", "黄": "黃", "歩": "步", "歴": "歷", "号": "號",
    "研": "硏", "経": "經", "絵": "繪", "楽": "樂", "薬": "藥", "当": "當", "写": "寫", "真": "眞", "区": "區", "乗": "乘",
    "円": "圓", "万": "萬", "鉄": "鐵", "画": "畫", "仏": "佛", "数": "數", "対": "對", "糸": "絲", "緑": "綠", "済": "濟",
    "変": "變", "辺": "邊", "県": "縣", "続": "續", "黒": "黑", "様": "樣", "着": "著", "教": "敎", "静": "靜", "寝": "寢",
    "昼": "晝", "麦": "麥", "触": "觸", "弁": "辯", "歯": "齒", "単": "單", "争": "爭", "戦": "戰", "浅": "淺", "検": "檢",
    "険": "險", "児": "兒", "声": "聲", "予": "豫", "遅": "遲", "青": "靑", "伝": "傳", "価": "價", "帰": "歸", "従": "從",
    "悪": "惡", "芸": "藝", "体": "體", "実": "實", "応": "應", "関": "關", "労": "勞", "参": "參", "収": "收", "団": "團",
    "囲": "圍", "処": "處", "将": "將", "壊": "壞", "拝": "拜", "残": "殘", "浜": "濱", "渋": "澁", "焼": "燒", "犠": "犧",
    "猟": "獵", "禅": "禪", "粋": "粹", "縄": "繩", "聴": "聽", "譲": "讓", "豊": "豐", "鉱": "鑛", "隠": "隱", "雑": "雜",
    "霊": "靈", "顔": "顏", "駆": "驅", "騒": "騷", "髪": "髮", "鶏": "鷄", "黙": "默", "斉": "齊", "歳": "歲", "沢": "澤",
    "択": "擇", "満": "滿", "猫": "貓",
}

# Âm Hán Việt cho các chữ "quốc tự" do người Nhật tạo ra (không có trong từ điển Hán Việt).
KOKUJI = {"働": "ĐỘNG", "込": "VÀO", "畑": "ĐIỀN", "峠": "ĐÈO"}


def load_hanviet(path: Path) -> dict:
    text = path.read_text(encoding="utf-8")
    text = text[text.index("{"): text.rindex("}") + 1]
    raw = json.loads(text)
    out = {}
    for ch, readings in raw.items():
        seen = []
        for lst in readings.values():
            for r in lst:
                if r not in seen:
                    seen.append(r)
        if seen:
            out[ch] = seen
    return out


def hv_of(ch: str, hv: dict, overrides: dict) -> str:
    if ch in overrides:
        return overrides[ch]
    if ch in KOKUJI:
        return KOKUJI[ch]
    for cand in (ch, SHINJITAI.get(ch, ch)):
        if cand in hv:
            return hv[cand][0].upper()
    return ""


def clean(v) -> str:
    if v is None:
        return ""
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v).strip()


def rows_of(ws):
    for r in ws.iter_rows(values_only=True):
        if any(clean(c) for c in r):
            yield [clean(c) for c in r]


def parse_vocab(wb):
    """Các trang 'N5 1 - 5', 'N4 15 - 19'... -> danh sách từ có level và bài."""
    words = []
    topics = []
    for ws in wb.worksheets:
        title = ws.title.strip()
        m = re.match(r"(N\d)\s", title)
        rows = list(rows_of(ws))
        if not rows:
            continue
        if m:
            level = m.group(1)
            header = rows[0]
            for r in rows[1:]:
                r = r + [""] * (8 - len(r))
                lesson, kanji, kana, meaning, wtype, group = r[0], r[1], r[2], r[3], r[4], r[5]
                if not lesson or not (kanji or kana) or not meaning:
                    continue
                words.append({
                    "level": level,
                    "lesson": lesson,
                    "word": kanji or kana,
                    "reading": kana if kanji else "",
                    "meaning": meaning,
                    "type": wtype,
                    "group": group,
                })
        elif title in ("Rau củ, hoa quả", "Địa Điểm"):
            header = rows[0]
            col = {h: i for i, h in enumerate(header) if h}
            items = []
            for r in rows[1:]:
                r = r + [""] * (len(header) - len(r))
                kana = r[col.get("ひらがな", 0)]
                kanji = r[col.get("かかんじ", 1)]
                meaning = r[col.get("ベトナムご", 2)]
                if kanji in ("-", "\\-"):
                    kanji = ""
                if not (kana or kanji) or not meaning:
                    continue
                items.append({"word": kanji or kana, "reading": kana if kanji else "", "meaning": meaning})
            topics.append({"id": "rau-cu" if title.startswith("Rau") else "dia-diem", "name": title, "words": items})
        elif title == "Số Đếm":
            header = rows[0]
            items = []
            # Bảng trợ số đếm: cột F là số, G.. là các loại đếm.
            counters = header[6:]
            for r in rows[1:12]:
                r = r + [""] * (len(header) - len(r))
                num = r[5]
                for name, val in zip(counters, r[6:]):
                    if name and val and num:
                        items.append({"word": val.replace("...", ""), "reading": "", "meaning": f"{num} · {name}"})
            topics.append({"id": "so-dem", "name": "Số đếm", "words": items})
    return words, topics


def kanji_groups(wb, level, prior_main):
    """Mỗi trang (ví dụ '15-16') là một nhóm bài. Tìm các chữ kanji chính theo thứ tự xuất hiện."""
    groups = []
    for ws in wb.worksheets:
        rows = list(rows_of(ws))[1:]
        entries = []
        for r in rows:
            r = r + ["", "", ""]
            if r[0] and r[2]:
                entries.append({"word": r[0], "reading": r[1], "meaning": r[2]})
        mains = []
        current = None
        for i, e in enumerate(entries):
            ks = KANJI_RE.findall(e["word"])
            if not ks:
                continue
            if current and current in ks:
                e["kanji"] = current
                continue
            nxt = KANJI_RE.findall(entries[i + 1]["word"]) if i + 1 < len(entries) else []
            shared = [k for k in ks if k in nxt]
            pick = None
            for k in shared + ks:
                if k not in prior_main and k not in mains:
                    pick = k
                    break
            if pick is None:
                # chữ đã học ở nhóm trước: gắn từ vào chữ đó nếu có, không tạo chữ mới
                e["kanji"] = next((k for k in ks if k in prior_main or k in mains), ks[0])
                current = None
                continue
            mains.append(pick)
            current = pick
            e["kanji"] = pick
        prior_main.update(mains)
        groups.append({"id": f"{level.lower()}-{ws.title.strip()}", "level": level, "name": ws.title.strip(),
                       "kanji": mains, "words": entries})
    return groups


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--vocab", required=True)
    ap.add_argument("--kanji-n5", required=True)
    ap.add_argument("--kanji-n4", required=True)
    ap.add_argument("--kanjidb", required=True)
    ap.add_argument("--hanviet", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    overrides_path = Path(__file__).with_name("hanviet-overrides.json")
    ov = json.loads(overrides_path.read_text(encoding="utf-8")) if overrides_path.exists() else {}
    overrides = ov.get("chars", {})
    word_overrides = ov.get("words", {})
    hv = load_hanviet(Path(a.hanviet))
    kdb = json.loads(Path(a.kanjidb).read_text(encoding="utf-8"))

    words, topics = parse_vocab(openpyxl.load_workbook(a.vocab, data_only=True))
    seen_ids = {}
    for w in words:
        # id ổn định theo nội dung (không theo số dòng) để cập nhật file không làm mất tiến độ học
        base = f"{w['level'].lower()}-{w['lesson']}-{w['word']}"
        seen_ids[base] = seen_ids.get(base, 0) + 1
        w["id"] = base if seen_ids[base] == 1 else f"{base}-{seen_ids[base]}"
        w["hanviet"] = word_overrides.get(w["word"]) or " ".join(
            h for h in (hv_of(c, hv, overrides) for c in KANJI_RE.findall(w["word"])) if h)
    for t in topics:
        for w in t["words"]:
            w["id"] = f"{t['id']}-{w['word']}"
            w["hanviet"] = " ".join(h for h in (hv_of(c, hv, overrides) for c in KANJI_RE.findall(w["word"])) if h)

    prior = set()
    groups = kanji_groups(openpyxl.load_workbook(a.kanji_n5, data_only=True), "N5", prior)
    groups += kanji_groups(openpyxl.load_workbook(a.kanji_n4, data_only=True), "N4", prior)

    kanji = {}
    missing_hv = []
    for g in groups:
        for k in g["kanji"]:
            info = kdb.get(k, {})
            h = hv_of(k, hv, overrides)
            if not h:
                missing_hv.append(k)
            kanji[k] = {
                "char": k,
                "level": g["level"],
                "group": g["id"],
                "hanviet": h,
                "on": [r.replace(".", "") for r in info.get("readings_on", [])],
                "kun": info.get("readings_kun", []),
                "strokes": info.get("strokes"),
                "meaningsEn": info.get("meanings", [])[:4],
                "words": [{"word": e["word"], "reading": e["reading"], "meaning": e["meaning"]}
                          for e in g["words"] if e.get("kanji") == k],
            }

    (out / "vocab.json").write_text(json.dumps(words, ensure_ascii=False, indent=0), encoding="utf-8")
    (out / "topics.json").write_text(json.dumps(topics, ensure_ascii=False, indent=0), encoding="utf-8")
    (out / "kanji.json").write_text(json.dumps(kanji, ensure_ascii=False, indent=0), encoding="utf-8")
    (out / "kanji-groups.json").write_text(json.dumps(
        [{"id": g["id"], "level": g["level"], "name": g["name"], "kanji": g["kanji"]} for g in groups],
        ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"vocab {len(words)} · topics {[len(t['words']) for t in topics]} · kanji {len(kanji)} · groups {len(groups)}")
    if missing_hv:
        print("Thiếu Hán Việt:", "".join(missing_hv))
    if out.resolve() == (Path(__file__).resolve().parent.parent / "src" / "data" / "ja").resolve():
        from merge_ja_n3 import merge_vocab_kanji  # giữ phần N3 (soạn riêng ở scripts/ja/n3)
        merge_vocab_kanji()


if __name__ == "__main__":
    main()
