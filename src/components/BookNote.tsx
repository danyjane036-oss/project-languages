import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting, setSetting } from '../lib/db'
import { cleanUrl } from '../lib/corner'
import { ErrorText, Field, OutIcon, Pill } from './corner-parts'
import raw from '../data/zh/books.json'

const BOOKS = raw.books as Record<string, string>
const PAGES = raw.pages as Record<string, number[]>

/** Phần Elena tự điền, đồng bộ qua bảng settings. Theo cuốn: link, trang 1 của sách nằm ở trang mấy trong file. Theo bài: số trang. */
interface BookEdit {
  url?: string
  first?: number
}
const bookKey = (level: number) => `zh.book.${level}`
const pagesKey = (n: number) => `zh.bookPages.${n}`
const usePagesEdit = (n: number) => useLiveQuery(() => getSetting(pagesKey(n), ''), [n])

/** Trang in trong sách của từng điểm ngữ pháp. Đã tự sửa số trang của bài thì không hiện số có sẵn. */
export function usePointPages(n: number): number[] {
  const edited = usePagesEdit(n)
  return edited === '' ? (PAGES[n] ?? []) : []
}

const save = (key: string, value: unknown, empty: boolean) => (empty ? db.settings.delete(key) : setSetting(key, value))

/** Đầu mục Ngữ pháp HSK 1–3: link file sách trên Drive và số trang. */
export function BookNote({ n, level }: { n: number; level: number }) {
  const edit = useLiveQuery(() => getSetting<BookEdit>(bookKey(level), {}), [level])
  const own = usePagesEdit(n)
  const [open, setOpen] = useState(false)
  if (!BOOKS[level] || !edit || own === undefined) return null
  const url = edit.url ?? BOOKS[level]
  const preset = [...new Set(PAGES[n] ?? [])].join(', ')
  const pages = own || preset
  const first = edit.first
  return (
    <div className="my-3 flex flex-col gap-3 rounded-2xl bg-sand px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-2xs font-extrabold tracking-[.08em] text-muted">SÁCH HSK {level}</span>
          <span className="font-extrabold">{pages ? `Ngữ pháp bài này ở trang ${pages}` : PAGES[n]?.length === 0 ? 'Bài này không có điểm ngữ pháp' : 'Chưa có số trang ngữ pháp'}</span>
          {pages && (
            <span className="text-sm text-muted">{first ? `Trong file PDF là trang ${pages.replace(/\d+/g, (p) => String(Number(p) + first - 1))}` : 'Số trang in ở góc trang sách'}</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-ink bg-ink px-4 py-2 text-sm font-bold text-white hover:bg-[#2a2a2a]">
            Mở sách <OutIcon />
          </a>
          {!open && <Pill onClick={() => setOpen(true)}>Sửa</Pill>}
        </div>
      </div>
      {open && <EditForm n={n} level={level} edit={edit} own={own} preset={preset} onClose={() => setOpen(false)} />}
    </div>
  )
}

function EditForm({ n, level, edit, own, preset, onClose }: { n: number; level: number; edit: BookEdit; own: string; preset: string; onClose: () => void }) {
  const [url, setUrl] = useState(edit.url ?? BOOKS[level])
  const [pages, setPages] = useState(own || preset)
  const [first, setFirst] = useState(edit.first ? String(edit.first) : '')
  const [error, setError] = useState('')
  const submit = async () => {
    const link = url.trim() ? cleanUrl(url) : BOOKS[level]
    if (!link) return setError('Link này chưa đúng. Hãy dán cả địa chỉ, ví dụ https://drive.google.com/…')
    if (first.trim() && !/^[1-9]\d{0,3}$/.test(first.trim())) return setError('Trang trong file PDF phải là một số, ví dụ 17.')
    const book: BookEdit = {}
    if (link !== BOOKS[level]) book.url = link
    if (first.trim()) book.first = Number(first)
    const own = pages.trim()
    await save(bookKey(level), book, !book.url && !book.first)
    await save(pagesKey(n), own, !own || own === preset)
    onClose()
  }
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <Field label={`Link sách HSK ${level} (dùng cho mọi bài HSK ${level})`} value={url} onChange={setUrl} placeholder="Để trống thì dùng link có sẵn" url />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Trang ngữ pháp của bài này" value={pages} onChange={setPages} placeholder="Ví dụ: 19, 20, 23" />
        <Field label={`Trang 1 của sách là trang mấy trong file PDF? (điền một lần cho cả HSK ${level})`} value={first} onChange={setFirst} placeholder="Ví dụ: 17" />
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <div className="flex flex-wrap gap-2">
        <Pill submit tone="dark">
          Lưu
        </Pill>
        <Pill onClick={onClose}>Hủy</Pill>
      </div>
    </form>
  )
}
