# Dữ liệu N3 (bản nháp, CHƯA đưa lên web)

| Phần | Sách chuẩn | Bổ sung | Kết quả |
|---|---|---|---|
| Ngữ pháp | Soumatome N3 (6 tuần × 6 ngày, 131 mẫu) | Shinkanzen Master N3: 32 ghi chú trong mẫu Soumatome + 19 mẫu thêm (N3:41–43) | `data/grammar.json` |
| Kanji | Soumatome N3 Kanji (sheet "Từ vựng + Kanji" của Elena) → 256 chữ, nhóm `n3-sou-1…6` | 150 chữ N3 sách chưa có, nhóm `n3-them-1…5`; từ ví dụ từ file "[N3] Kanji" + từ vựng Mimikara | `data/kanji.json`, `data/kanji-groups.json` |
| Từ vựng | Mimikara N3 (sheet của Elena, bài 1–12) | — | `data/vocab.json` |

Vì sao Soumatome làm chuẩn: chia nhỏ theo ngày, mỗi ngày 3–4 mẫu, giải thích ngắn → dễ học đều.
Shinkanzen giải thích sâu, hay so sánh các mẫu dễ nhầm → dùng để bổ sung (và sau này cho trang Ngữ pháp tương đồng N3).

Cách tạo lại:

```
python3 scripts/build_ja_n3.py --sheet "Từ vựng + Kanji.xlsx" --kanjidb kanji.json --hanviet hanvietData.js
python3 scripts/build_ja_n3_grammar.py        # cần fugashi + unidic-lite
```

Khi Elena đồng ý đưa lên web: gộp `data/*.json` vào `src/data/ja/` (giữ nguyên id N5/N4),
sửa `lesson_order` trong build_ja_grammar.py nhận N3, chạy build_ja_pos.py, bỏ `disabled` của N3 ở JaOverview.
