# 英花 · Eika

Trang học ngôn ngữ cá nhân (tiếng Nhật, tiếng Anh, sau này tiếng Trung).

- Vite + React + TypeScript + Tailwind v4
- Dữ liệu học lưu trong trình duyệt (IndexedDB qua Dexie). Nhớ dùng mục **Sao lưu** để tải file sao lưu.

## Chạy

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## Tự thêm bài mới (cách dễ nhất)

Tạo file chữ trong thư mục [`bai-tu-them/`](bai-tu-them/README.md), không cần chạy gì thêm. Các mục bên dưới là cách cập nhật bộ dữ liệu chính, cần chạy script.

## Cập nhật dữ liệu từ vựng

Tải các file xlsx từ Drive rồi chạy:

```bash
python3 scripts/build_ja_data.py --vocab tuvung.xlsx --kanji-n5 kanji_n5.xlsx --kanji-n4 kanji_n4.xlsx \
  --kanjidb kanji.json --hanviet hanvietData.js --out src/data/ja
```

Id từ vựng dựa trên nội dung (cấp-bài-từ) nên tiến độ không mất khi nhập lại.

## Cập nhật dữ liệu tiếng Trung (HSK 1–4)

```bash
pip install pypinyin
python3 scripts/build_zh_data.py --hsk-repo <complete-hsk-vocabulary> --hanviet hanvietData.js --kanjidb kanji-data.json \
  --strokes <hanzi-writer-data> --audio <audio-cmn>/24k-abr --out src/data/zh --public public/zh
```

HSK 1–3 chia bài theo giáo trình HSK mới (新HSK教程, chuẩn 3.0): 15, 15 và 18 bài (số toàn cục 1–48). Điểm ngữ pháp khớp mục lục sách (40, 45 và 63 điểm), tên trong sách ở trường `book`; chỉ lấy thứ tự bài, từ mới và tên điểm ngữ pháp, còn ví dụ, bài khoá, bài tập là tự soạn. Trên web, bài khoá, câu ví dụ, bài luyện và đoạn đọc của HSK 1–3 đang để trống (`BLANK_LEVELS` trong `build_zh_data.py`). Từ không có trong danh sách từ mới của sách có cột bản = T (nhãn "thêm"). Từ đổi cấp giữ id cũ trong `scripts/zh/word-ids.json` để không mất thẻ ôn.

Nghĩa tiếng Việt và cách chia bài nằm trong `scripts/zh/hsk1-vi.tsv`, `scripts/zh/hsk2-vi.tsv`, `scripts/zh/hsk3-vi.tsv`; ngữ pháp + bài luyện trong `scripts/zh/lessons.json` (HSK 1), `scripts/zh/lessons2.json` (HSK 2, bài số 16–30), `scripts/zh/lessons3.json` (HSK 3, bài số 31–48); bài khoá trong `scripts/zh/texts1.json`, `texts2.json`, `texts3.json`. Script tự tô màu từ mới của bài trong bài khoá và báo từ chưa học (thêm `--check`).

HSK 4 (bài số 49–58) theo thứ tự bài, từ và điểm ngữ pháp phần 1 của giáo trình HSK 4 mới (3.0): `hsk4-vi.tsv`, `lessons4.json`, `texts4.json`; từ HSK 4 chưa vào bài nào để ở `hsk4-con-lai.tsv`. Phần Đọc hiểu, Nghe và Viết đoạn nằm trong `skills4.json`, thêm vào `lessons.json` bằng `python3 scripts/build_zh_skills.py` (chạy sau `build_zh_data.py` và `build_zh_reading.py`).

Bộ thủ (Giai đoạn 0, cùng phần phát âm): soạn ở `scripts/zh/radicals.txt`, chạy `python3 scripts/build_zh_radicals.py` để ra `src/data/zh/radicals.json`. Bộ và thành phần của từng chữ lấy từ [Make Me a Hanzi](https://github.com/skishore/makemeahanzi), lưu ở `scripts/zh/radical-parts.json`.

## Cập nhật ngữ pháp tiếng Nhật (N5, N4)

Mỗi bài là một file trong `scripts/ja/grammar/` (`N5-01.json` … `N5-25.json`, `N4-15.json` … `N4-33.json`): mẫu ngữ pháp, giải thích, ví dụ, câu tự đặt, bài đọc và luyện tập. Sửa xong thì build lại:

```bash
pip install fugashi unidic-lite
python3 scripts/build_ja_grammar.py           # tự thêm furigana, ghi src/data/ja/grammar.json
python3 scripts/build_ja_grammar.py --check   # liệt kê từ chưa học tới bài đó (dựa trên từ vựng của mình)
python3 scripts/build_ja_pos.py               # cần fugashi + unidic-lite; ghi src/data/ja/pos.json (loại từ để tô màu chữ)
python3 scripts/build_ja_topics.py            # kính ngữ, tự/tha động từ, ngữ pháp tương đồng: scripts/ja/topics/*.json → src/data/ja/
```

## Bản đồ học từ (`/ja/map`)

Nội dung mỗi thành phố là một file `scripts/ja/map/<thành phố>.txt` (khu, chủ đề, từ vựng, mẫu câu, nhập vai; cú pháp ghi ở đầu script):

```bash
node scripts/build_ja_map.mjs                  # → src/data/ja/map.json
node scripts/build_ja_map_shapes.mjs /tmp/geo  # chỉ khi thêm thành phố; cách tải gói hình ở đầu script → map-shapes.json
```

Thêm thành phố: soạn file `.txt`, thêm tên vào hai script, đặt vị trí nút trong `CITY_VIEW` (`src/lib/map.ts`). Thành phố có trong `STOPS` mà chưa có nội dung thì chưa vào được.

## Nguồn dữ liệu

- Hình bản đồ Nhật Bản và Tokyo: [jpn-atlas](https://github.com/biskwikman/jpn-atlas) (BSD-3), dữ liệu 地球地図日本, 国土地理院. Quận của Kyoto, Osaka, Sapporo: 国土数値情報（行政区域）, 国土交通省 (CC BY 4.0), qua `@makechart/japanmapadv`, đã đơn giản hóa.
- Icon trên bản đồ: [Hugeicons](https://hugeicons.com) (MIT).
- Âm On/Kun, số nét, nghĩa tiếng Anh: [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) của EDRDG (CC BY-SA 4.0), qua [kanji-data](https://github.com/davidluzgouveia/kanji-data) (MIT).
- Âm Hán Việt: [hanviet-pinyin-words](https://www.npmjs.com/package/hanviet-pinyin-words) (MIT), có chỉnh sửa thủ công trong `scripts/hanviet-overrides.json`.
- Danh sách từ HSK 2.0 và 3.0 (loại từ, nghĩa tiếng Anh): [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary) (MIT), nghĩa tiếng Anh từ CC-CEDICT.
- Ghi âm người thật (âm tiết + từ): [audio-cmn](https://github.com/hugolpz/audio-cmn) — giọng Chen Wang và Yue Tan, CC BY-SA.
- Thứ tự nét: [hanzi-writer](https://github.com/chanind/hanzi-writer) (MIT) và hanzi-writer-data (Arphic Public License, dựa trên Make Me a Hanzi).
- Phiên âm câu ví dụ: [pypinyin](https://github.com/mozillazg/python-pinyin) (MIT).
- Ngữ pháp tiếng Nhật: thứ tự mẫu câu N4 theo giáo trình DũngMori (N4 chương 15–33); N5 theo thứ tự bài của bộ từ vựng (giống Minna no Nihongo). Giải thích, ví dụ, bài đọc và bài tập đều tự soạn, chỉ dùng từ vựng của bài đó và các bài trước. Furigana sinh bằng [fugashi](https://github.com/polm/fugashi) + UniDic-lite.
- Bài khoá tiếng Trung: tự soạn theo chủ đề và ngữ pháp từng bài của giáo trình HSK chuẩn, không chép nguyên văn sách.

## Cách học tiếng Nhật (N5, N4)

- Kanji và Từ vựng: mỗi tab có hai chế độ **Học** (danh sách + flashcard) và **Đặt câu** (tự viết câu có từ đó, xem câu mẫu, tự chấm Đúng · Gần đúng · Sai). Câu lưu trong bảng `writing` với `exerciseId` dạng `use:v:<id từ>` / `use:k:<chữ>`, thẻ ôn `w:use:…`. Trang của từng chữ kanji cũng có phần Đặt câu.
- Ngữ pháp: chỉ hiện mẫu, cách dùng, cấu trúc và một ví dụ (giải thích chi tiết ẩn sau nút), vì phần ghi chép làm bằng tay. Bỏ phần luyện tập ngữ pháp.
- Bài đọc và Nghe (podcast/video) giữ nguyên.
