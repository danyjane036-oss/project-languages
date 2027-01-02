# 英花 · Eika — Quy định giao diện (front-end)

Tài liệu này mô tả giao diện hiện tại của web học ngôn ngữ cá nhân 英花 (Eika), để chỉnh sửa giao diện mà vẫn giữ đúng phong cách. Hãy đọc hết trước khi sửa.

## 1. Bối cảnh

- Web cá nhân, chỉ một người dùng. Người dùng là người Việt, học tiếng Nhật (N5 → N3), tiếng Anh (TOEIC) và tiếng Trung (HSK 1–2).
- **Ngôn ngữ giao diện:** tiếng Việt. Riêng tab tiếng Anh viết bằng tiếng Anh.
- **Không có máy chủ.** Mọi dữ liệu học lưu trong trình duyệt (IndexedDB qua Dexie, database tên `eika`). Không thêm đăng nhập, API hay AI chấm bài: người dùng tự chấm.
- **Phong cách:** bento. Các thẻ bo góc lớn xếp thành lưới trên nền be; màu pastel; chữ đậm, tròn.

## 2. Công nghệ

| Thành phần | Dùng |
|---|---|
| Build | Vite 8, TypeScript (`npx tsc -b` phải không báo lỗi) |
| UI | React 19, react-router (`createBrowserRouter`, file `src/App.tsx`) |
| CSS | Tailwind v4: token khai báo trong `@theme` ở `src/index.css`, **không có** `tailwind.config.js` |
| Dữ liệu | Dexie + `dexie-react-hooks` (`useLiveQuery`) |
| Khác | `hanzi-writer` (thứ tự nét chữ Hán), `wanakana` (gõ romaji → kana) |

Không thêm thư viện UI (MUI, shadcn, Chakra…) hay CSS-in-JS. Muốn thêm thư viện nào khác thì hỏi trước.

## 3. Màu sắc

Khai báo trong `src/index.css` → dùng thành class Tailwind (`bg-ink`, `text-muted`, `border-line`…).

| Token | Mã màu | Dùng cho |
|---|---|---|
| `ink` | `#111111` | Chữ chính, nút chính (nền đen chữ trắng), viền đang chọn |
| `cream` | `#F7F3EF` | (dự phòng) |
| `paper` | `#FBF8F5` | Nền thẻ `.card` |
| `sand` | `#F2EDE7` | Nền trang, nền ô phụ, hover nhẹ, nền thanh tiến độ |
| `line` | `#E6DFD7` | Viền ô chưa chọn, đường kẻ |
| `muted` | `#4A4642` | Chữ phụ, nhãn `.lbl` |
| `sun` | `#FFE59A` | Điểm nhấn vàng: mũi tên trong nút, nhãn "Đang học", tô từ mới |
| `pink` | `#FFB5C1` | Tiếng Nhật; nút "Quên/Sai"; ô kanji đã học |
| `mint` | `#B7E1D1` | Tiếng Trung; nút "Nhớ/Đúng" |
| `sky` | `#A9D3FF` | Tiếng Anh; nút "Dễ"; tô từ mới phần HSK 3.0 |

**Màu theo ngôn ngữ** (`LANG_COLOR` trong `src/components/ui.tsx`): `ja` hồng, `zh` mint, `en` xanh trời, `mix` vàng.

**Màu phụ đang dùng rải rác** (giữ nguyên, không thêm màu mới): `#5C5751` (chữ chân trang, furigana), `#3E3A36` (chữ đoạn văn), `#4A2830` (chữ trên nền hồng), `#ECE6DF` (đường kẻ danh sách), `#2a2a2a` (hover nút đen).

Quy tắc:
- Không dùng màu bão hòa mạnh (đỏ tươi, xanh dương đậm…), không gradient, không bóng đổ (`shadow`).
- Phân cấp bằng **nền** (paper trên sand) và **viền 2px** (`border-2`), không bằng bóng.
- Chữ trên nền pastel luôn là `ink` hoặc màu tối cùng tông; độ tương phản phải đủ đọc.

## 4. Chữ (font)

Font tải từ Google Fonts trong `index.html`:

| Biến | Font | Dùng cho |
|---|---|---|
| `font-sans` (mặc định) | Nunito 400/600/700/800 | Toàn bộ chữ Việt/Anh |
| `font-jp` | Zen Maru Gothic 500/700 | Mọi chữ tiếng Nhật (kanji, kana, câu ví dụ) |
| `font-zh` | Noto Sans SC 400/500/700 | Mọi chữ tiếng Trung |

**Thang cỡ chữ** (từ 2026-12-26). Khai báo trong `src/index.css`; muốn đổi cỡ toàn web thì sửa ở đó, không viết `text-[13px]` lẻ trong trang. Class thì giữ nguyên, cỡ tự đổi theo màn hình:

| Class | Điện thoại | Tablet, laptop (từ 768px) | Ngữ pháp tiếng Nhật trên tablet, laptop |
|---|---|---|---|
| `text-4xs` | 8 | 11 | 11 |
| `text-3xs` | 10 | 13 | 13 |
| `text-2xs` | 11 | 15 | 16 |
| `text-xs`, `.lbl` | 12 | 16 | 18 |
| `text-sm` | 14 | 18 | 21 |
| `text-base` | 16 | 20 | 23 |
| `text-lg` | 18 | 23 | 27 |
| `text-xl` | 20 | 25 | 30 |
| `text-2xl` | 24 | 29 | 34 |

Elena chỉ muốn chữ to trên tablet và desktop, điện thoại giữ cỡ gốc. Phần ngữ pháp trên màn to lớn hơn một bậc nhờ class `text-grammar` đặt ở khối bao ngoài (tab Ngữ pháp trong bài, thẻ Ngữ pháp tương đồng).

Cỡ chữ và độ đậm hay dùng:
- Tiêu đề trang: `text-3xl`–`text-[40px] font-extrabold`. Tiêu đề thẻ: `text-xl font-extrabold`. Tên mục nhỏ: `font-extrabold`.
- Nội dung: `text-sm`/`text-base`, `leading-relaxed`. Chữ phụ: `text-xs text-muted`, `text-2xs`.
- Nhãn mục: class `.lbl` (cỡ `text-xs`, đậm 800, chữ hoa, giãn chữ 0.08em, màu `muted`). Ví dụ: "LỘ TRÌNH N3", "ĐANG HỌC".
- Độ đậm chủ yếu là `font-bold` và `font-extrabold`. Hạn chế `font-normal` cho tiêu đề.
- Chữ Nhật/Trung trong ô lớn (thẻ kanji, flashcard): to, ví dụ `text-2xl` đến `text-6xl`.

## 5. Bố cục

- `Layout` (`src/components/Layout.tsx`): khung `max-w-[1280px]` canh giữa, đệm `p-4 sm:p-6`, khoảng cách giữa các khối `gap-5`.
  - Trên cùng: header là một `.card`, gồm logo 英花, chữ "EIKA · LANGUAGE ROOM" và menu dạng nút tròn.
  - Dưới cùng: footer nhắc người dùng sao lưu.
- Mỗi trang là một chuỗi `Card` hoặc lưới card:
  - Hàng ngang co giãn: `flex flex-wrap gap-5`, mỗi card đặt `flex-[999_1_560px]` hoặc `flex-[1_1_300px]` để tự xuống dòng.
  - Lưới tự chia cột: `grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4` (hoặc `auto-fill`).
- Đệm trong card: lớn `px-8 py-7` / `px-9 py-8`; vừa `px-7 py-6`; nhỏ `p-4`/`px-5 py-5`.
- Phải dùng tốt trên điện thoại (từ 360px). Không đặt chiều rộng cố định lớn hơn màn hình; dùng `flex-wrap` và `minmax`.

## 6. Bo góc

| Thành phần | Bo góc |
|---|---|
| `.card` | `28px` (`--radius-card`) |
| Ô con trong card (bài học, tab chặng) | `rounded-[22px]` / `rounded-[20px]` / `rounded-[18px]` |
| Ô kanji, nút chấm điểm | `rounded-2xl` |
| Nút, nhãn, thanh tiến độ, chấm tròn | `rounded-full` |

Không dùng góc vuông hay bo nhỏ (`rounded`, `rounded-md`), trừ `<mark>` tô chữ.

## 7. Thành phần dùng chung (`src/components/ui.tsx`)

Dùng lại các thành phần này, đừng viết lại:

- `Card`: `<section class="card">`, khối nền paper bo 28px.
- `PillLink`: nút chính dạng link, nền đen chữ trắng, bo tròn, có `ArrowDot` ở cuối. Dùng cho hành động chính như "Vào bài".
- `ArrowDot`: chấm tròn vàng có mũi tên →, đặt cuối link/ô bấm được.
- `BackLink`: "← Tên trang", đặt đầu trang con.
- `Bar`: thanh tiến độ cao 10px, nền sand, phần đã đi tô màu ngôn ngữ.
- `SpeakButton`: nút loa tròn 36px nền sand, đọc bằng giọng trình duyệt (`speak` trong `src/lib/speech.ts`).
- `Ruby`: hiển thị câu tiếng Nhật có furigana. Chuỗi viết dạng `{漢字|かんじ}`. Chế độ `smart` ẩn furigana của chữ đã học.
- `Switch`: công tắc bật/tắt có nhãn. `ReadingToggle` (dùng qua `FuriToggle` trong `topics.tsx`, `PinyinToggle` trong `zh.tsx`): nút tắt/mở hiragana / pinyin cho cả web. Chỗ mới nào có cách đọc thì đặt nút này và ẩn cách đọc khi chế độ là `none`; đáp án (mặt sau flashcard, đáp án bài luyện chia động từ, trang từng chữ) vẫn hiện.
- `ToneColorToggle` (`zh.tsx`): nút tắt/mở màu chữ theo thanh điệu cho mọi trang tiếng Trung. `PinyinOptions` gồm cả nút Pinyin và nút này.
- `LANG_COLOR`: màu theo ngôn ngữ.

Thành phần riêng: `Mascot.tsx` (nhân vật 英花 và `LogoFace`, vẽ bằng SVG, **giữ nguyên hình dáng**), `Heatmap.tsx` (lịch hoạt động), `JaGrammar.tsx` (ngữ pháp + bài đọc + luyện tập), `zh.tsx` (pinyin, chữ Hán, `ZhSentence`), `PhotoSection.tsx` (ảnh bài viết tay), `map.tsx` (bản đồ học từ `/ja/map`: `MapPin` nút trên bản đồ, `MapIcon`, `Furi`/`Mixed` chữ có furigana theo nút tắt/mở, `MapCredit` dòng ghi nguồn hình, không được bỏ).

**Trang chủ** (`Home.tsx`): `Plan.tsx` có `TodayTasks` (việc hôm nay, có nút đánh dấu xong), `StartNote`, `PlanWeek` (lịch tuần), `PlanRoad` (đường đi: ngang từ 1080px, dọc ở màn nhỏ hơn); `PlanEditor.tsx` là phần "Chỉnh lộ trình". Cách xếp lịch ở `src/lib/plan.ts`: bài lấy thẳng từ dữ liệu nên thêm bài mới là bài tự vào lộ trình. Bài Elena tự thêm nằm ở `bai-tu-them/` (đọc bằng `src/lib/them.ts`, dòng viết sai được báo ở trang chủ, không làm hỏng web).

**Phần Elena tự ghi** (đồng bộ giữa các máy): `Corner.tsx` là hai thẻ "Link tài liệu" và "Ghi chú" ở trang mỗi ngoại ngữ (bảng `clips`), kèm `CornerJump` là nút nhảy xuống ở đầu trang. `Finds.tsx` là "Từ và câu bên ngoài" ở `/vocab` và `/en/vocabulary` (bảng `finds`, thẻ ôn có id `f:<id>`, bộ thẻ `mine` và `zmine`). Mỗi file có sẵn bộ chữ tiếng Việt và tiếng Anh. Thêm ngoại ngữ mới thì đặt `<Corner lang="…" />` vào trang của ngôn ngữ đó.

**Phòng tiếng Anh** (`/en`, `/en/week/:n`, `/en/vocabulary`, `/en/grammar`; toàn bộ chữ bằng tiếng Anh), thành phần ở `en.tsx`: `PhrasePractice` (thẻ ôn / điền chỗ trống / tự viết câu, phím cách và 1–4), `PhraseRow`, `SaveButton`, `ChoiceList` (chọn từ), `DraftArea` / `DraftLine` (ô viết tự lưu, đếm từ), `Checks` (danh sách tự kiểm tra), `Timer`, `Recorder` / `Playback` (ghi âm, mỗi mã giữ một bản mới nhất). Màu kỹ năng ở `SKILLS`: từ vựng `sun`, nói `sky`, viết `pink`. Nội dung ở `src/data/en/`: thêm tuần mới vào `LESSONS` và đặt `ready: true` trong `WEEKS`. Góc Grammar để trống cho tới khi người dùng gửi danh sách.

## 8. Mẫu tương tác

- **Nút chính:** `rounded-full bg-ink text-white font-bold`, đệm `py-3 px-5/6`, hover `bg-[#2a2a2a]`.
- **Nút phụ / nút trong menu:** `rounded-full px-4 py-2.5 text-sm font-bold`.
  - Đang chọn: `bg-ink text-white`. Chưa chọn: `hover:bg-sand`.
- **Nút chuyển chế độ** (ví dụ "Ngữ pháp · Bài đọc · Luyện tập"):
  - Một khung `rounded-full bg-sand` chứa các nút tròn; nút đang chọn nền `ink` chữ trắng.
  - Số đếm đặt cạnh tên, màu nhạt hơn.
- **Ô chọn lớn (tab chặng học, chọn cấp N5/N4/N3):** `rounded-[18–20px] border-2`.
  - Đang chọn: `border-ink bg-white` (hoặc `bg-ink text-white`). Chưa chọn: `border-transparent bg-sand` hoặc `border-line bg-white`, hover `border-ink`/`border-line`.
- **Tab** phải có `role="tab"`, `aria-selected`; nhóm tab có `role="tablist"` và `aria-label`.
- **Nút tự chấm** (flashcard, kanji, đặt câu): nút tròn lớn, nền theo kết quả, ghi tên và thời gian ôn tiếp theo.
  - Flashcard và kanji: Quên `#FFB5C1` · Khó `#F2EDE7` · Nhớ `#B7E1D1` · Dễ `#A9D3FF`.
  - Đặt câu: Đúng mint · Gần đúng sun · Sai pink.
  - Flashcard có phím tắt 1–4.
- **Ô kanji / chữ Hán:** `h-14 w-14 rounded-2xl border-2`, chữ to ở giữa, âm Hán Việt cỡ 10px bên dưới.
  - Đã học: nền `pink`, không viền. Chưa học: `bg-white border-line`, hover `border-ink`.
- **Cấu trúc ngữ pháp có từ 2 cách chia** (`src/lib/grammar-groups.ts`): mỗi nhóm một khung riêng, màu cố định theo nhóm. Nhóm I mint, II sky, III sun; V pink, Aい mint, Aな sun, N sky. Các nhóm chia giống nhau thì gộp một khung.
- **Ngữ pháp tiếng Trung** (`ZhGrammar.tsx`) trình bày như tiếng Nhật: số thứ tự, tiêu đề chữ Hán → nghĩa, khung cấu trúc, ô Cách dùng, ô Ví dụ. Màu khung: cấu trúc mint, phủ định pink, câu hỏi sky, dạng khác sun. Soạn khung ở `scripts/zh/grammar-forms.txt`.
- **Sách HSK 1–3** (`BookNote.tsx`) ở đầu mục Ngữ pháp: nút mở file sách trên Drive, số trang, nút Sửa để Elena tự điền (lưu ở bảng settings, đồng bộ). Link và số trang có sẵn ở `src/data/zh/books.json`.
- **Bộ thủ** (`ZhRadicals.tsx`, `/zh/radicals/:n`) nằm chung Giai đoạn 0 với phát âm (`ZhPinyin.tsx`). Trong chữ ví dụ, nét thuộc bộ thủ tô `#D9455F` như trang từng chữ. Soạn ở `scripts/zh/radicals.txt`.
- **Tô từ mới** trong bài khóa tiếng Trung: HSK 2.0 `bg-sun/70`, phần chỉ có ở HSK 3.0 `bg-sky/70`. Luôn kèm chú thích màu.
- **Ô bấm được dạng thẻ (link):** `card` + `hover:-translate-y-0.5 transition-transform`, có `ArrowDot small` bên phải.
- **Focus khi dùng bàn phím:** viền đen 3px (`:focus-visible` trong `index.css`). Không được tắt.

## 9. Quy ước nội dung

- **Câu chữ giao diện:** tiếng Việt, ngắn, thân thiện, xưng "bạn". Ví dụ: "Vào bài", "Học bài này", "Ôn thẻ đến hạn", "Xem bản dịch".
- **Tên bài:**
  - Tiếng Nhật: "N3 · Bài 1".
  - Tiếng Trung: dùng hàm `lessonName(n)`, ra dạng "HSK 2 · Bài 3".
- **Lộ trình mỗi bài tiếng Nhật** có 4 chặng, theo thứ tự và màu: Kanji (hồng) → Từ vựng (vàng) → Ngữ pháp + Đọc (mint) → Luyện viết (xanh trời).
- **Tiếng Nhật:** luôn bọc trong `font-jp`. Có furigana, kèm lựa chọn hiện tất cả / chỉ chữ chưa học / ẩn hết.
- **Tiếng Trung:** luôn bọc trong `font-zh`. Có pinyin, kèm lựa chọn hiện pinyin. Nhãn "3.0" đánh dấu phần chỉ có ở HSK 3.0; người dùng có thể ẩn phần này bằng cài đặt `zh.show3`.
- **Âm Hán Việt:** viết HOA (ví dụ "TRÚ").
- **Không** dùng emoji trang trí, trừ 🎉 khi làm đúng hết bài luyện tập.

## 10. Không được thay đổi (nếu không có yêu cầu riêng)

- Dữ liệu trong `src/data/**` và các script trong `scripts/**`.
- Logic lưu trữ và ôn tập trong `src/lib/db.ts`, `srs.ts`, `progress.ts`. Đặc biệt **không đổi id** của từ, kanji, bài, vì đổi id sẽ làm mất tiến độ học.
- Các đường dẫn (route) trong `src/App.tsx`.
- `src/lib/speech.ts`: nút đọc có hành vi bấm lần hai là đọc lại từ đầu.
- Nhân vật 英花 trong `Mascot.tsx`.

## 11. Kiểm tra trước khi giao

1. `npx tsc -b` không lỗi; `npm run build` chạy xong.
2. `npm run dev` rồi mở các trang:
   - `/`
   - `/ja` (bấm thử N5, N4, N3), `/ja/lesson/N3/1` (đủ 4 tab), `/ja/kanji/駐`
   - `/vocab`
   - `/zh`, `/zh/lesson/18`
   - `/settings`
3. Mỗi trang xem ở bề rộng điện thoại (375px) và máy tính (1280px), console trình duyệt không có lỗi.
4. Dùng thử bằng bàn phím (Tab, Enter): thấy rõ viền focus, mọi nút đều bấm được.
