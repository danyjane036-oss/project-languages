# 英花 · Eika

Web học ngôn ngữ cá nhân. Hiện có tiếng Nhật N5, N4: từ vựng và kanji (thẻ học ôn ngắt quãng, điền vào câu, tự đặt câu), ngữ pháp (chỉ lưu cấu trúc, cách dùng), bài đọc, podcast.

Giao diện theo quy định trong [docs/FRONTEND_GUIDE.md](docs/FRONTEND_GUIDE.md). Đọc file đó trước khi sửa giao diện.

```bash
npm install
npm run dev     # chạy thử ở máy
npm run build   # kiểm tra kiểu (tsc -b) và build ra dist/
```

- Dữ liệu học: `src/data/ja/n5.ts`, `n4.ts`. Không đổi `id`, vì tiến độ gắn với id.
- Dữ liệu người dùng lưu trong trình duyệt (IndexedDB qua Dexie, database `eika`). Sao lưu ở trang Cài đặt.
- Đăng lên Vercel (`vercel.json`), có Vercel Authentication nên chỉ chủ tài khoản mở được.
