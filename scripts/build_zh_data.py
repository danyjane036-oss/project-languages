#!/usr/bin/env python3
"""Tạo dữ liệu tiếng Trung (HSK 1–4) cho trang 英花.

Chia bài theo giáo trình 新HSK教程 (chuẩn HSK 3.0): HSK 1, 2: 15 bài; HSK 3: 18 bài; HSK 4: 10 bài của phần 1.
Từ không nằm trong danh sách từ mới của sách (cột bản = T) có extra = true, trên web gắn nhãn "thêm".
Từ đã có thẻ ôn từ trước mà nay đổi cấp thì giữ id cũ, xem word-ids.json.
Bài khoá (texts*.json) tự soạn, chỉ dùng từ đã học; từ mới của bài được tô màu.

Chạy:
    python3 scripts/build_zh_data.py --hsk-repo <complete-hsk-vocabulary> --hanviet hanvietData.js \
        --kanjidb kanji-data.json --strokes <thư mục hanzi-writer-data> \
        --audio <thư mục audio-cmn/24k-abr> --out src/data/zh --public public/zh

Nguồn:
- complete-hsk-vocabulary: drkameleon/complete-hsk-vocabulary (MIT) — complete.json + wordlists/exclusive/{old,newest}/{1,2,3}.json
- hanvietData.js: gói npm hanviet-pinyin-words (MIT)
- kanji-data.json: davidluzgouveia/kanji-data (MIT; dữ liệu KANJIDIC2 của EDRDG, CC BY-SA 4.0)
- hanzi-writer-data (Arphic Public License) — dữ liệu thứ tự nét
- hugolpz/audio-cmn (CC BY-SA) — ghi âm người thật
- scripts/zh/hsk{1,2,3}-vi.tsv, lessons*.json, texts*.json: nghĩa tiếng Việt, chia bài, ngữ pháp, bài khoá (tự soạn)
- pypinyin (MIT): phiên âm cho câu ví dụ
"""
import argparse
import importlib.util
import json
import re
import shutil
from pathlib import Path

from pypinyin import Style, pinyin

HERE = Path(__file__).parent
TONE_MARKS = {"a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "ü": "ǖǘǚǜ"}
# phồn thể chuẩn cho vài chữ mà dữ liệu chọn sai dạng
TRAD_FIX = {"和": "和", "岁": "歲", "听": "聽", "里": "裡", "家": "家", "几": "幾", "只": "只", "后": "後",
            "春": "春", "草": "草", "碗": "碗", "遍": "遍"}
# phồn thể -> chữ Nhật (bổ sung cho bảng SHINJITAI của script tiếng Nhật)
JA_EXTRA = {"兩": "両", "錢": "銭", "歲": "歳", "沒": "没", "雞": "鶏", "聽": "聴", "麵": "麺", "歡": "歓", "條": "条",
            "鐘": "鐘", "後": "後", "裡": "裏", "幾": "幾", "飯": "飯", "腦": "脳", "邊": "辺", "樣": "様", "東": "東",
            "總": "総", "輕": "軽", "舉": "挙", "鄰": "隣", "聰": "聡", "礦": "鉱", "查": "査", "冰": "氷", "假": "仮"}
HAN = re.compile(r"[一-鿿]")
ERHUA = {"这儿", "那儿", "哪儿", "点儿", "会儿", "玩儿", "条儿", "孩儿", "块儿", "边儿", "事儿", "空儿"}


# pypinyin đọc sai trong câu: (mẫu quanh chữ, vị trí chữ trong mẫu, âm sai, âm đúng)
PINYIN_FIX = [
    (re.compile(r"得(?![到分])"), 0, "dé", "de"),  # bổ ngữ: 说得好
    (re.compile(r"天假"), 1, "jiǎ", "jià"),  # 请两天假
    (re.compile(r"[这那哪几]种"), 1, "zhòng", "zhǒng"),
    (re.compile(r"[书典]还了"), 1, "hái", "huán"),  # 把书还了
    (re.compile(r"妻子"), 1, "zǐ", "zi"),
    (re.compile(r"行李"), 0, "háng", "xíng"),
    (re.compile(r"不得不"), 1, "de", "dé"),
    (re.compile(r"(?<![^，。？！我你他她就])得(?=[打加管赶])"), 0, "de", "děi"),  # 得打针
    (re.compile(r"也得(?=[早带把再回])"), 1, "de", "děi"),  # 说什么也得早起
    (re.compile(r"也得(?=[早带把再回])"), 1, "dé", "děi"),
    (re.compile(r"[慢心气兴]地(?=[，了说])"), 1, "dì", "de"),  # 高兴地说
    (re.compile(r"[受加]得了"), 2, "le", "liǎo"),  # 受得了
    (re.compile(r"睡不着"), 2, "zhe", "zháo"),
    (re.compile(r"[很太多]长(?=[时，])"), 1, "zhǎng", "cháng"),
    (re.compile(r"她种了"), 1, "zhǒng", "zhòng"),
    (re.compile(r"[这那一两几三]只(?![有要能是])"), 1, "zhǐ", "zhī"),  # lượng từ: 那只狗
    (re.compile(r"[乐兴儿个]地(?=[唱打给跑上])"), 1, "dì", "de"),
    (re.compile(r"[你我]得(?=[注多])"), 1, "de", "děi"),
    (re.compile(r"照片"), 1, "piān", "piàn"),
    (re.compile(r"空调"), 0, "kòng", "kōng"),
    (re.compile(r"空调"), 1, "diào", "tiáo"),
    (re.compile(r"小时觉"), 2, "jué", "jiào"),
    (re.compile(r"长头发"), 0, "zhǎng", "cháng"),
    (re.compile(r"都会"), 0, "dū", "dōu"),
    (re.compile(r"大夫"), 0, "dà", "dài"),
    (re.compile(r"大夫"), 1, "fū", "fu"),
]
# âm chính của chữ, khi từ đầu tiên chứa chữ đó lại đọc âm phụ hoặc thanh nhẹ
CHAR_NUM = {"发": "fa1", "地": "di4", "上": "shang4", "相": "xiang1", "觉": "jue2"}
# mục từ riêng cho âm thứ hai của chữ nhiều âm: không dùng bản ghi âm của từ (đọc theo âm kia)
POLY = {"1|只|zhi1", "2|过|guo4", "3|长|zhang3", "3|还|huan2", "3|得|dei3"}
# loại từ cho vài từ mà danh sách HSK bỏ trống (ký hiệu như trường pos của nguồn)
POS_EXTRA = {"聊天儿": ["v"], "银行卡": ["n"], "高铁": ["n"], "外卖": ["n"]}


def mark(syl: str) -> str:
    """ni3 -> nǐ ; nü3 -> nǚ ; r5 -> r"""
    m = re.fullmatch(r"([a-zü]+)([1-5])", syl, re.I)
    if not m:
        return syl
    s, t = m.group(1).replace("v", "ü"), int(m.group(2))
    if t == 5:
        return s
    low = s.lower()
    if "a" in low:
        i = low.index("a")
    elif "e" in low:
        i = low.index("e")
    elif "ou" in low:
        i = low.index("o")
    else:
        i = max(low.rfind(v) for v in "iouü")
    return s[:i] + TONE_MARKS[low[i]][t - 1] + s[i + 1 :]


def word_pinyin(num: str) -> str:
    """Ghép pinyin kiểu từ điển: 'zhong1 guo2' -> 'zhōngguó'; 'yi1 dian3 r5' -> 'yīdiǎnr'."""
    out = ""
    for i, s in enumerate(num.split()):
        m = mark(s)
        if i and s[0] in "aoe" and s != "r5":
            out += "'"
        out += m
    return out


def char_syllables(word: str, num: str) -> list[str]:
    """Pinyin số cho từng chữ trong từ. 儿 hoá: 'zher4' (这儿) hoặc 'r5' (一点儿)."""
    syl = num.split()
    out: list[str] = []
    i = 0
    j = 0
    while j < len(word):
        tok = syl[i] if i < len(syl) else ""
        nxt = word[j + 1] if j + 1 < len(word) else ""
        if nxt == "儿" and len(syl) < len(word) and re.fullmatch(r"[a-zü]+r[1-5]", tok) and not tok.startswith("er"):
            out += [re.sub(r"r([1-5])$", r"\1", tok), "er5"]
            i += 1
            j += 2
            continue
        out.append("er5" if word[j] == "儿" and tok == "r5" else tok)
        i += 1
        j += 1
    return out


def load_hanviet(path: Path) -> dict:
    txt = path.read_text(encoding="utf-8")
    return json.loads(txt[txt.index("{") : txt.rindex("}") + 1])


def hv_of(ch: str, trad: str, syl: str, hv: dict, overrides: dict) -> str:
    if ch + syl in overrides:  # chữ nhiều âm, vd 要yao1
        return overrides[ch + syl]
    if ch in overrides:
        return overrides[ch]
    key = syl.replace("ü", "v") if syl else ""
    for c in (ch, trad):
        d = hv.get(c)
        if not d:
            continue
        for k in (key, key[:-1] + "1", key[:-1] + "2", key[:-1] + "3", key[:-1] + "4"):
            if d.get(k):
                return d[k][0].upper()
        for v in d.values():
            if v:
                return v[0].upper()
    return ""


def load_shinjitai() -> dict:
    spec = importlib.util.spec_from_file_location("ja", HERE / "build_ja_data.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)  # type: ignore
    # SHINJITAI: chữ Nhật -> chữ phồn thể. Đảo lại.
    return {v: k for k, v in mod.SHINJITAI.items()}


def sentence(zh: str) -> list[list[str]]:
    """Trả về [[chữ, pinyin], ...] để hiện pinyin trên từng chữ."""
    py = pinyin(zh, style=Style.TONE, heteronym=False, errors=lambda s: list(s))
    out = []
    for i, (ch, p) in enumerate(zip(zh, py)):
        tone = p[0] if HAN.match(ch) else ""
        # 儿 hoá: 这儿, 一点儿, 好玩儿… đọc là "r", không phải "ér"
        if ch == "儿" and i and any(zh[max(0, i - len(w) + 1) : i + 1] == w for w in ERHUA):
            tone = "r"
        out.append([ch, tone])
    for pat, k, wrong, right in PINYIN_FIX:
        for m in pat.finditer(zh):
            if out[m.start() + k][1] == wrong:
                out[m.start() + k][1] = right
    return out


BLANK_LEVELS = {1, 2, 3}


def grammar_forms():
    """zh/grammar-forms.txt → {số bài: [{head, mean, forms}]}, theo thứ tự điểm ngữ pháp của bài."""
    out = {}
    for line in (HERE / "zh/grammar-forms.txt").read_text(encoding="utf-8").splitlines():
        if not line or line[0] == "#":
            continue
        n, head, mean, body = line.split("|")
        groups = []
        for part in body.split(" ;; ") if " ;; " in body else body.split(";;"):
            sign, rest = part[0], part[1:]
            label, tone = {"+": ("Cấu trúc", "mint"), "-": ("Phủ định", "pink"), "?": ("Câu hỏi", "sky"), "=": ("", "sun")}[sign]
            if sign == "=" or rest[0] == "=":
                label, rest = rest.lstrip("=").split(": ", 1)
            if groups and groups[-1]["label"] == label:
                groups[-1]["lines"].append(rest)
            else:
                groups.append({"label": label, "tone": tone, "lines": [rest]})
        out.setdefault(int(n), []).append({"head": head, "mean": mean, "forms": groups})
    return out


LEVELS = [
    # cấp, file nghĩa, file bài, file bài khoá, bài bắt đầu (số toàn cục), tiền tố id
    (1, "hsk1-vi.tsv", "lessons.json", "texts1.json", 0, "zh1-"),
    (2, "hsk2-vi.tsv", "lessons2.json", "texts2.json", 15, "zh2-"),
    (3, "hsk3-vi.tsv", "lessons3.json", "texts3.json", 30, "zh3-"),
    (4, "hsk4-vi.tsv", "lessons4.json", "texts4.json", 48, "zh4-"),
]
# từ có trong đại cương HSK 3.0 (bản 12/2025) mà complete-hsk-vocabulary còn thiếu, theo cấp
EXTRA = json.loads((HERE / "zh" / "hsk-extra.json").read_text(encoding="utf-8"))
WORD_IDS = json.loads((HERE / "zh" / "word-ids.json").read_text(encoding="utf-8"))
HAN_ONLY = re.compile(r"^[一-鿿]+$")


def segment(text: str, dic: set, rank) -> list[str]:
    """Tách từ: ít đoạn nhất; hoà thì ưu tiên từ đã học sớm hơn (rank nhỏ)."""
    n = len(text)
    best: list = [None] * (n + 1)
    best[n] = (0, 0, [])
    for i in range(n - 1, -1, -1):
        cands = []
        for L in range(1, min(6, n - i) + 1):
            w = text[i : i + L]
            if L > 1 and w not in dic:
                continue
            nxt = best[i + L]
            cands.append((nxt[0] + 1, nxt[1] + rank(w), [w] + nxt[2]))
        best[i] = min(cands, key=lambda c: (c[0], c[1]))
    return best[0][2]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--hsk-repo", required=True, help="thư mục complete-hsk-vocabulary")
    ap.add_argument("--hanviet", required=True)
    ap.add_argument("--kanjidb", required=True)
    ap.add_argument("--strokes", required=True)
    ap.add_argument("--audio", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--public", required=True)
    ap.add_argument("--check", action="store_true", help="liệt kê từ chưa học trong bài khoá")
    a = ap.parse_args()

    repo = Path(a.hsk_repo)
    excl = repo / "wordlists" / "exclusive"
    complete = {x["simplified"]: x for x in json.load(open(repo / "complete.json", encoding="utf-8"))}
    all_words = set(complete)
    hsk: dict = {}
    for lv, *_ in LEVELS:
        for kind in ("old", "newest"):
            for x in json.load(open(excl / kind / f"{lv}.json", encoding="utf-8")):
                hsk.setdefault(x["simplified"], x)
        for x in EXTRA.get(str(lv), []):
            hsk.setdefault(x["simplified"], x)
    # từ giáo trình thêm ngoài danh sách HSK 4, hoặc nghĩa mới của từ đã học (bản "S")
    sach = {x["simplified"]: x for x in EXTRA.get("sach", [])}
    hv = load_hanviet(Path(a.hanviet))
    overrides = json.loads((HERE / "zh" / "hanviet-overrides.json").read_text(encoding="utf-8"))
    jp_all = {k for k, v in json.load(open(a.kanjidb, encoding="utf-8")).items() if v.get("grade") or v.get("jlpt_new")}
    jp_from_trad = load_shinjitai()
    strokes_dir = Path(a.strokes)
    audio = Path(a.audio)
    out = Path(a.out)
    pub = Path(a.public)
    out.mkdir(parents=True, exist_ok=True)
    for sub in ("strokes", "audio/syl", "audio/words"):
        (pub / sub).mkdir(parents=True, exist_ok=True)

    words, chars, lessons = [], {}, []
    norm = lambda s: re.sub(r"\s+", "", s.lower().replace("ü", "u:").replace("v", "u:"))
    for lv, tsv, lfile, tfile, off, prefix in LEVELS:
        rows = [
            l.rstrip("\n").split("\t")
            for l in (HERE / "zh" / tsv).read_text(encoding="utf-8").splitlines()
            if l and not l.startswith("#")
        ]
        for w, num, vi, lesson, ver in rows:
            src = (sach.get(w) if lv == 4 else None) or hsk.get(w) or sach.get(w) or complete.get(w)
            if not src:
                raise SystemExit(f"Không có trong danh sách HSK: {w}")
            # chọn dạng có pinyin khớp (bỏ qua các dạng là họ, nghĩa cổ…)
            form = next(
                (f for f in src["forms"] if norm(f["transcriptions"]["numeric"]) == norm(num)),
                None,
            ) or next((f for f in src["forms"] if f["transcriptions"]["numeric"][:1].islower()), src["forms"][0])
            trad = form["traditional"] if len(form["traditional"]) == len(w) else w
            syls = char_syllables(w, num)
            gl = int(lesson) + off
            # chữ nhiều âm: bản ghi âm có thể là âm khác, nên ghép từ âm tiết
            has_audio = (audio / "hsk" / f"cmn-{w}.mp3").exists() and not (lv == 4 and w in "种倒重转") and f"{lv}|{w}|{num}" not in POLY
            if has_audio:
                shutil.copy(audio / "hsk" / f"cmn-{w}.mp3", pub / "audio" / "words" / f"{w}.mp3")
            hv_word = []
            for i, ch in enumerate(w):
                t = TRAD_FIX.get(ch, trad[i])
                syl = syls[i] if i < len(syls) else ""
                h = hv_of(ch, t, syl, hv, overrides)
                hv_word.append(h)
                if ch not in chars:
                    csyl = CHAR_NUM.get(ch, syl)
                    ja = next((c for c in (ch, jp_from_trad.get(t, ""), JA_EXTRA.get(t, ""), t) if c and c in jp_all), "")
                    chars[ch] = {
                        "char": ch,
                        "trad": t if t != ch else "",
                        "pinyin": mark(csyl) if csyl else "",
                        "num": csyl,
                        "hanviet": hv_of(ch, t, csyl, hv, overrides),
                        "ja": ja,
                        "jaSame": ja == ch,
                        "words": [],
                        "lesson": gl,
                        "level": lv,
                        "extra": True,
                    }
                if w not in chars[ch]["words"]:
                    chars[ch]["words"].append(w)
                if ver != "T" and chars[ch]["lesson"] == gl:
                    chars[ch]["extra"] = False  # chữ Hán có trong ít nhất một từ mới của bài trong sách
            words.append(
                {
                    "id": WORD_IDS.get(f"{lv}|{w}|{num}", f"{prefix}{w}"),
                    "hanzi": w,
                    "trad": trad if trad != w else "",
                    "pinyin": word_pinyin(num),
                    "num": num,
                    "vi": vi,
                    "en": form["meanings"][:2],
                    "pos": src.get("pos") or POS_EXTRA.get(w, []),
                    "classifiers": form.get("classifiers", []),
                    "hanviet": " ".join(h for h in hv_word if h),
                    "lesson": gl,
                    "level": lv,
                    "audio": has_audio,
                    "extra": ver == "T",
                    "order": len(words),
                }
            )

        # bài học
        forms = grammar_forms()
        texts = json.loads((HERE / "zh" / tfile).read_text(encoding="utf-8"))
        for L in json.loads((HERE / "zh" / lfile).read_text(encoding="utf-8")):
            L["level"] = lv
            L["local"] = L["n"] - off
            fs = forms.get(L["n"], [])
            assert len(fs) == len(L["grammar"]), f"bài {L['n']}: grammar-forms.txt có {len(fs)} điểm, bài có {len(L['grammar'])}"
            for g, f in zip(L["grammar"], fs):
                g.update(f)
            for g in L["grammar"]:
                g["examples"] = [{"zh": zh, "vi": vi, "py": sentence(zh)} for zh, vi in g["examples"]]
            for i, e in enumerate(L["exercises"]):
                e["id"] = f"nhsk{lv}-{L['local']}-{i + 1}"
                if e["type"] == "order":
                    e["py"] = sentence(e["answer"])
                if e["type"] == "zv":
                    e["py"] = sentence(e["prompt"])
                if e["type"] == "vz":
                    e["py"] = sentence(e["answers"][0])
            L["text"] = texts.get(str(L["n"]))
            lessons.append(L)

    # từ đã học theo bài (để tách từ + kiểm tra bài khoá)
    first = {}
    for w in words:
        first.setdefault(w["hanzi"], w)
    dic = all_words | set(first) | NAMES
    rank = lambda w: first[w]["lesson"] if w in first else (50 if w in NAMES or len(w) == 1 else 99)
    problems = []
    for L in lessons:
        n = L["n"]
        for g in L["grammar"]:
            pass
        T = L["text"]
        if not T:
            continue
        T["title_py"] = sentence(T["title"])
        for part in T["parts"]:
            new_lines = []
            for sp, zh, vi in part["lines"]:
                hl = []
                for tok in segment(zh, dic, rank) if True else []:
                    pieces = []
                    w = first.get(tok)
                    mark_ = 0
                    if w and w["lesson"] == n:
                        mark_ = 3 if w["extra"] else 2
                    elif HAN_ONLY.match(tok) and tok not in NAMES and (not w or w["lesson"] > n):
                        if not (len(tok) > 1 and all(c in first and first[c]["lesson"] <= n for c in tok)):
                            problems.append((n, tok))
                    hl += [mark_] * len(tok)
                new_lines.append({"sp": sp, "zh": zh, "vi": vi, "py": sentence(zh), "hl": hl})
            part["lines"] = new_lines

    # HSK 1–3: Elena muốn để trống phần tự soạn. Nguồn vẫn ở lessons*.json, texts*.json;
    # muốn hiện lại thì bỏ cấp đó khỏi BLANK_LEVELS (dùng chung với build_zh_reading.py).
    for L in lessons:
        if L["level"] in BLANK_LEVELS:
            L["text"] = None
            L["exercises"] = []
            for g in L["grammar"]:
                g["examples"] = []

    # dữ liệu nét chữ + số nét
    for ch, c in chars.items():
        f = strokes_dir / f"{ch}.json"
        if f.exists():
            shutil.copy(f, pub / "strokes" / f"{ch}.json")
            c["strokes"] = len(json.loads(f.read_text(encoding="utf-8"))["strokes"])
        else:
            c["strokes"] = None
        if ch in hsk and len(ch) == 1:
            c["radical"] = hsk[ch].get("radical", "")

    # âm tiết: chép toàn bộ (dùng cho bảng pinyin + luyện thanh)
    syl_list = []
    for f in sorted((audio / "syllabs").glob("cmn-*.mp3")):
        name = f.stem[4:]
        if name.startswith("_"):
            continue  # âm đặc biệt (hm, hng…)
        shutil.copy(f, pub / "audio" / "syl" / f"{name}.mp3")
        syl_list.append(name)

    for L in lessons:
        L["words"] = [w["id"] for w in sorted(words, key=lambda w: w["extra"]) if w["lesson"] == L["n"]]
        L["chars"] = [c for c, v in sorted(chars.items(), key=lambda kv: kv[1]["extra"]) if v["lesson"] == L["n"]]

    (out / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=0), encoding="utf-8")
    (out / "hanzi.json").write_text(json.dumps(chars, ensure_ascii=False, indent=0), encoding="utf-8")
    (out / "lessons.json").write_text(json.dumps(lessons, ensure_ascii=False, indent=0), encoding="utf-8")
    (out / "syllables.json").write_text(json.dumps(syl_list, ensure_ascii=False), encoding="utf-8")
    for lv, *_ in LEVELS:
        ws = [w for w in words if w["level"] == lv]
        ext = sum(w["extra"] for w in ws)
        print(f"HSK {lv}: từ {len(ws)} (trong sách: {len(ws) - ext}, thêm: {ext}) · chữ mới {sum(c['level'] == lv for c in chars.values())}"
              f" · bài {sum(L['level'] == lv for L in lessons)} · bài khoá {sum(bool(L['text']) and L['level'] == lv for L in lessons)}")
    print(f"âm tiết {len(syl_list)} · thiếu ghi âm từ: {''.join(w['hanzi'] for w in words if not w['audio'])}")
    print(f"thiếu nét: {[c for c, v in chars.items() if v['strokes'] is None]} · thiếu Hán Việt: {[c for c, v in chars.items() if not v['hanviet']]}")
    if a.check or problems:
        seen = {}
        for n, t in problems:
            seen.setdefault(n, []).append(t)
        for n in sorted(seen):
            print(f"  bài {n}: từ chưa học trong bài khoá → {' '.join(dict.fromkeys(seen[n]))}")


NAMES = {"李月", "王方", "大卫", "王", "李", "张", "小雪", "西安", "南京", "北大", "大兴", "英国", "小语", "李文"}


if __name__ == "__main__":
    main()
