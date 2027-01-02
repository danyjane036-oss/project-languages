# Dữ liệu N3 (đã đưa lên web 2026-12-18)

| Phần | Sách chuẩn | Bổ sung | Kết quả |
|---|---|---|---|
| Ngữ pháp | Soumatome N3 (6 tuần × 6 ngày, 131 mẫu) | Shinkanzen Master N3: 32 ghi chú trong mẫu Soumatome + 23 mẫu thêm (N3:37–39) | `data/grammar.json` |
| Kanji | Soumatome N3 Kanji (sheet "Từ vựng + Kanji" của Elena) → 256 chữ, nhóm `n3-sou-1…6` | Kanji 700 (Minato Dorimu, `kanji-700.json`, Elena gửi): 470 chữ chưa có, nhóm `n3-k700-<bài>`, từ của sách gộp vào mọi chữ N3; 4 chữ N3 khác ở `n3-them-1`. Từ Kanji 700 chỉ dùng chữ N5/N4: `data/kanji-n5n4-them-tu.json` (gộp vào chữ N5/N4 khi đưa lên web) | `data/kanji.json`, `data/kanji-groups.json` |
| Từ vựng | Mimikara N3 (sheet của Elena, bài 1–12) | — | `data/vocab.json` |

Vì sao Soumatome làm chuẩn: chia nhỏ theo ngày, mỗi ngày 3–4 mẫu, giải thích ngắn → dễ học đều.
Shinkanzen giải thích sâu, hay so sánh các mẫu dễ nhầm → dùng để bổ sung (và sau này cho trang Ngữ pháp tương đồng N3).

Cách tạo lại:

```
python3 scripts/build_ja_n3.py --sheet "Từ vựng + Kanji.xlsx" --kanjidb kanji.json --hanviet hanvietData.js
python3 scripts/build_ja_n3_grammar.py        # cần fugashi + unidic-lite
```

Trên web: 39 bài N3 = 36 ngày Soumatome (ngữ pháp + kanji của ngày đó) + 3 bài Shinkanzen (N3:37–39);
880 từ Mimikara chia đều theo thứ tự (id giữ theo phần Mimikara: n3-1A-…). Nhóm Kanji 700 học ở trang /ja (N3).
Sau khi sửa dữ liệu N3: chạy 2 lệnh trên rồi `python3 scripts/merge_ja_n3.py` và `python3 scripts/build_ja_pos.py`.
build_ja_data.py và build_ja_grammar.py tự gộp lại N3 khi dựng lại N5/N4.

## Bài đọc N3

`readings.json`: bài đọc theo khoá bài (`N3:6` = ngày cuối tuần 1), LẤY TỪ NGUỒN có giấy phép cho chép lại, không tự viết; mỗi bài phải có `source` {name, url, license}. Chỉ bài có `"duyet": true` mới lên web.
`paragraphs` rỗng = bài chỉ đặt link: web hiện tên bài, nút mở bản gốc và câu hỏi. Cả 6 bài KCよむよむ đang để như vậy, vì Trung tâm Kansai muốn được liên hệ trước khi bài đã chỉnh (thêm bản dịch, câu hỏi) được đăng lên web. Không chép chữ của bài vào kho khi chưa được đồng ý.
Xem thử bài chưa duyệt trên máy: `python3 scripts/build_ja_n3_grammar.py --nhap`, rồi `python3 scripts/build_ja_grammar.py`; xem xong chạy lại không có `--nhap`.
