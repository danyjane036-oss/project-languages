#!/usr/bin/env python3
"""Tạo dữ liệu ngữ pháp + bài đọc + luyện tập tiếng Nhật (N5 bài 1–25, N4 chương 15–33).

Nguồn soạn: scripts/ja/grammar/*.json (tự soạn; thứ tự & phạm vi ngữ pháp theo giáo trình
DũngMori, câu ví dụ/bài đọc viết mới bằng từ vựng của bài đó và các bài trước).

Chạy (cần fugashi + từ điển UniDic-lite để tự thêm furigana):
    pip install fugashi unidic-lite
    python3 scripts/build_ja_grammar.py [--dic <thư mục dicdir của unidic-lite>] [--check]

--check: liệt kê từ (danh/động/tính từ) chưa có trong từ vựng của bài hiện tại hoặc các bài trước.

Furigana: viết {漢字|かんじ} trong file nguồn để ép cách đọc; phần còn lại tự sinh.
"""
import argparse
import json
import re
from pathlib import Path

import fugashi

HERE = Path(__file__).parent
ROOT = HERE.parent
SRC = HERE / "ja" / "grammar"
OUT = ROOT / "src" / "data" / "ja" / "grammar.json"

KANJI = re.compile(r"[一-鿿々〆ヵヶ]")
RUBY = re.compile(r"\{([^|{}]+)\|([^{}]+)\}")

# Sửa cách đọc mà UniDic hay chọn sai trong ngữ cảnh sơ cấp
READ_FIX = {
    "私": "わたし", "日本": "にほん", "今日": "きょう", "明日": "あした", "昨日": "きのう", "一人": "ひとり",
    "二人": "ふたり", "大人": "おとな", "上手": "じょうず", "下手": "へた", "一日": "いちにち", "一番": "いちばん",
    "今年": "ことし", "二十歳": "はたち", "お茶": "おちゃ", "何で": "なんで",
    "鶏肉": "とりにく", "弾け": "ひけ", "込む": "こむ", "言う": "いう",
}
# Đọc theo cụm (UniDic tách 何+時 …)
PHRASE_FIX = {"何時": "なんじ", "何人": "なんにん", "何歳": "なんさい", "何曜日": "なんようび", "何月": "なんがつ",
              "何日": "なんにち", "何回": "なんかい", "何階": "なんがい", "何本": "なんぼん", "何枚": "なんまい",
              "何台": "なんだい", "何分": "なんぷん", "一つ": "ひとつ", "二つ": "ふたつ", "三つ": "みっつ",
              "上手": "じょうず", "下手": "へた", "日本語": "にほんご", "日本人": "にほんじん", "二十歳": "はたち",
              "富士山": "ふじさん", "一回": "いっかい",
              "父さん": "とうさん", "母さん": "かあさん", "兄さん": "にいさん", "姉さん": "ねえさん", "有名人": "ゆうめいじん",
              "世界中": "せかいじゅう", "一週間": "いっしゅうかん", "誕生日": "たんじょうび", "洗濯物": "せんたくもの", "四つ": "よっつ", "二日": "ふつか", "この間": "このあいだ",
              **{f"{d}曜日": f"{k}ようび" for d, k in zip("月火水木金土日", ("げつ", "か", "すい", "もく", "きん", "ど", "にち"))}}
# Ngày trong tháng / số ngày đọc đặc biệt (viết bằng chữ số: 2日 → ふつか)
DAY_FIX = {"2": "ふつか", "3": "みっか", "4": "よっか", "5": "いつか", "6": "むいか", "7": "なのか", "8": "ようか",
           "9": "ここのか", "10": "とおか", "14": "じゅうよっか", "20": "はつか", "24": "にじゅうよっか"}
NUM = str.maketrans("０１２３４５６７８９", "0123456789")


def kata2hira(s: str) -> str:
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)


class Furi:
    def __init__(self, dic: str | None):
        self.t = fugashi.Tagger(f"-d {dic} -r {dic}/mecabrc") if dic else fugashi.Tagger()

    def tokens(self, text: str):
        return list(self.t(text))

    def ruby_plain(self, text: str) -> str:
        """Thêm {kanji|kana} cho đoạn không có ruby viết tay."""
        out = []
        toks = self.tokens(text)
        i = 0
        while i < len(toks):
            # cụm 2 token cố định
            if i + 1 < len(toks):
                pair = toks[i].surface + toks[i + 1].surface
                if pair in PHRASE_FIX:
                    out.append(align(pair, PHRASE_FIX[pair]))
                    i += 2
                    continue
            w = toks[i]
            s = w.surface
            if re.fullmatch(r"[0-9０-９]+", s):  # UniDic tách từng chữ số: gom lại để biết cách đọc của từ đếm theo sau
                j = i
                while j < len(toks) and re.fullmatch(r"[0-9０-９]+", toks[j].surface):
                    j += 1
                raw = "".join(t.surface for t in toks[i:j])
                num = raw.translate(NUM)
                unit = toks[j].surface if j < len(toks) else ""
                if unit == "日" and num in DAY_FIX:
                    out.append(f"{{{raw}日|{DAY_FIX[num]}}}")
                    i = j + 1
                    continue
                if unit == "日":
                    out.append(f"{raw}{{日|にち}}")
                    i = j + 1
                    continue
                if unit == "分":  # 1, 3, 4, 6, 8, 10 phút → ぷん
                    out.append(f"{raw}{{分|{'ぷん' if num[-1] in '134680' else 'ふん'}}}")
                    i = j + 1
                    continue
                if unit == "階" and num[-1] == "3":
                    out.append(f"{raw}{{階|がい}}")
                    i = j + 1
                    continue
                out.append(raw)
                i = j
                continue
            if not KANJI.search(s):
                out.append(s)
                i += 1
                continue
            kana = READ_FIX.get(s) or PHRASE_FIX.get(s) or kata2hira(getattr(w.feature, "kana", None) or "")
            if s == "人" and i and re.fullmatch(r"[ァ-ヶー・]+", toks[i - 1].surface):
                kana = "じん"  # ベトナム人, アメリカ人
            nxt = toks[i + 1].surface if i + 1 < len(toks) else ""
            if s == "国" and not (i and re.fullmatch(r"[0-9０-９一二三四五六七八九十何数か]", toks[i - 1].surface)) and not KANJI.search(nxt):
                kana = "くに"  # 国で, 国へ (đứng một mình)
            if s == "何" and (nxt in ("を", "が", "か", "も", "に", "から", "は", "より", "へ") or nxt.startswith("（")):
                kana = "なに"  # 何を, 何が, 何か…; còn 何で, 何と, 何の, 何ですか, 何度 là なん
            if s == "形" and kana == "がた":
                kana = "けい"  # 普通形, 受身形
            if s.startswith("開") and kana.startswith("ひら") and not (i and toks[i - 1].surface == "を"):
                kana = "あ" + kana[2:]  # 窓が開く, ドアが開く (tự động từ あく)
            if not kana or kana == "*":
                out.append(s)
                i += 1
                continue
            out.append(align(s, kana))
            i += 1
        return "".join(out)

    def ruby(self, text: str) -> str:
        parts, last = [], 0
        for m in RUBY.finditer(text):
            parts.append(self.ruby_plain(text[last : m.start()]))
            parts.append(m.group(0))
            last = m.end()
        parts.append(self.ruby_plain(text[last:]))
        return "".join(parts)


def align(surface: str, kana: str) -> str:
    """食べ + たべ → {食|た}べ ; お茶 + おちゃ → お{茶|ちゃ}"""
    pre = 0
    while pre < len(surface) and pre < len(kana) and not KANJI.match(surface[pre]) and surface[pre] == kana[pre]:
        pre += 1
    suf = 0
    while (
        suf < len(surface) - pre
        and suf < len(kana) - pre
        and not KANJI.match(surface[-1 - suf])
        and kata2hira(surface[-1 - suf]) == kana[-1 - suf]
    ):
        suf += 1
    core = surface[pre : len(surface) - suf]
    core_k = kana[pre : len(kana) - suf]
    # chữ kana ở giữa (vd: 行き来): tách đơn giản theo kana giữa
    m = re.fullmatch(r"([一-鿿々]+)([ぁ-ん]+)([一-鿿々]+)", core)
    if m and m.group(2) in core_k:
        a, mid, b = m.groups()
        idx = core_k.find(mid, 1)
        if 0 < idx < len(core_k) - len(mid):
            core_ruby = f"{{{a}|{core_k[:idx]}}}{mid}{{{b}|{core_k[idx + len(mid):]}}}"
            return surface[:pre] + core_ruby + surface[len(surface) - suf :]
    if not core or not core_k:
        return surface
    return surface[:pre] + f"{{{core}|{core_k}}}" + surface[len(surface) - suf :]


# ───────── Kiểm tra từ vựng ─────────
BASIC = set(
    """する ある いる なる 為る 居る 有る 成る 言う 行く 来る 見る 人 方 事 物 時 所 中 前 後 上 下 今 何 誰 私 さん 君 ちゃん 様 達
    これ それ あれ どれ ここ そこ あそこ どこ こちら そちら あちら どちら この その あの どの こう そう ああ どう
    一 二 三 四 五 六 七 八 九 十 百 千 万 円 時 分 半 歳 年 月 日 週 回 個 つ 人 番 目 語 達 屋 用 中 ごろ 頃 くらい ぐらい
    よう 様 こと 事 もの の ん 為 ため 所 はず 筈 つもり 予定 くれる あげる もらう 下さる 頂く 差し上げる 呉れる 上げる 貰う
    いい 良い 良く よく 好い 無い ない です ます た だ""".split()
)


def lesson_order(key: str) -> tuple:
    lv, n = key.split(":")
    return ({"N5": 0, "N4": 1, "N3": 2}.get(lv, 9), int(n))


def build_allowed(furi: Furi, vocab: list) -> dict:
    by = {}
    for w in vocab:
        n = int(re.sub(r"\D", "", w["lesson"]) or 0)
        key = f"{w['level']}:{n}"
        forms = set()
        for s in (w["word"], w["reading"]):
            s = re.sub(r"「[^」]*」|\[[^\]]*\]|［[^］]*］|[「」（）()～~〜\-－\s]", "", s.split("／")[0].split("/")[0].split("、")[0])
            if not s:
                continue
            forms.add(s)
            for t in furi.tokens(s):
                lem = t.feature.lemma or t.surface
                forms.add(lem.split("-")[0])
                forms.add(t.surface)
        by.setdefault(key, set()).update(forms)
    keys = sorted(by, key=lesson_order)
    acc, allowed = set(BASIC), {}
    for k in keys:
        acc |= by[k]
        allowed[k] = set(acc)
    return allowed


CONTENT_POS = {"名詞", "動詞", "形容詞", "形状詞", "副詞"}


def unknown_words(furi: Furi, text: str, allowed: set) -> list:
    text = RUBY.sub(lambda m: m.group(1), text)
    out = []
    for t in furi.tokens(text):
        f = t.feature
        if f.pos1 not in CONTENT_POS or f.pos2 in ("固有名詞", "数詞") or f.pos3 in ("人名", "地名"):
            continue
        lem = (f.lemma or t.surface).split("-")[0]
        if t.surface in allowed or lem in allowed or not KANJI.search(t.surface + lem) and t.surface in allowed:
            continue
        if re.fullmatch(r"[ァ-ヶー]+|[A-Za-z0-9À-ỹ]+", t.surface):  # từ ngoại lai / chữ Latin: bỏ qua
            continue
        out.append(t.surface)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dic")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    furi = Furi(a.dic)
    vocab = json.loads((ROOT / "src" / "data" / "ja" / "vocab.json").read_text(encoding="utf-8"))
    allowed = build_allowed(furi, vocab) if a.check else {}

    lessons = []
    report = {}
    for f in sorted(SRC.glob("*.json")):
        L = json.loads(f.read_text(encoding="utf-8"))
        key = L["key"]
        texts = []

        def R(s: str) -> str:
            texts.append(s)
            return furi.ruby(s)

        points = []
        for i, p in enumerate(L["points"]):
            points.append(
                {
                    "id": f"{key.replace(':', '-').lower()}-g{i + 1}",
                    "pattern": p["p"],
                    "meaning": p["m"],
                    "form": p.get("f", ""),
                    "explain": p.get("x", []),
                    "notes": p.get("n", []),
                    "dm": p.get("dm", ""),
                    "examples": [{"ja": R(ja), "vi": vi} for ja, vi in p.get("e", [])],
                    "make": [
                        {"vi": s["vi"], "use": s.get("w", []), "answers": [R(x) for x in s["a"]]} for s in p.get("s", [])
                    ],
                }
            )
        rd = L.get("reading")
        reading = None
        if rd:
            reading = {
                "title": R(rd["title"]),
                "paragraphs": [R(x) for x in rd["ja"]],
                "vi": rd["vi"],
                "questions": [{"q": R(q["q"]), "options": [R(o) for o in q["o"]], "answer": q["a"], "vi": q.get("vi", "")} for q in rd.get("q", [])],
            }
        drills = []
        for i, d in enumerate(L.get("drills", [])):
            did = f"{key.replace(':', '-').lower()}-d{i + 1}"
            if "order" in d:
                drills.append({"id": did, "type": "order", "tokens": d["order"], "answer": d["a"], "ruby": R(d["a"]), "vi": d.get("vi", "")})
            else:
                drills.append({"id": did, "type": "mc", "q": R(d["q"]), "options": [R(o) for o in d["o"]], "answer": d["a"], "why": d.get("why", ""), "vi": d.get("vi", "")})
        lessons.append({"key": key, "title": L.get("title", ""), "intro": L.get("intro", ""), "points": points, "reading": reading, "drills": drills})
        if a.check:
            unk = []
            for s in texts:
                unk += unknown_words(furi, s, allowed.get(key, set(BASIC)))
            if unk:
                report[key] = sorted(set(unk))

    lessons.sort(key=lambda l: lesson_order(l["key"]))
    OUT.write_text(json.dumps(lessons, ensure_ascii=False, indent=0), encoding="utf-8")
    from merge_ja_n3 import merge_grammar  # giữ phần N3 (soạn riêng ở scripts/ja/n3)
    merge_grammar()
    n_pts = sum(len(l["points"]) for l in lessons)
    print(f"bài {len(lessons)} · ngữ pháp {n_pts} · bài đọc {sum(1 for l in lessons if l['reading'])} · luyện tập {sum(len(l['drills']) for l in lessons)}")
    for k, v in report.items():
        print(f"  {k}: từ chưa học → {'、'.join(v)}")


if __name__ == "__main__":
    main()
