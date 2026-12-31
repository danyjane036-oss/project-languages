import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Card } from '../components/ui'
import { SyncCard } from '../components/SyncCard'
import { db, setSetting, todayKey } from '../lib/db'

const TABLES = ['cards', 'activity', 'writing', 'videos', 'lessons', 'edits', 'settings', 'purchases', 'clips', 'finds'] as const
/** Bảng có tệp đính kèm: ảnh bài viết tay và ghi âm tiếng Anh. */
const BLOB_TABLES = ['photos', 'recordings'] as const

function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.onerror = rej
    r.readAsDataURL(b)
  })
}

export default function SettingsPage() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const counts = useLiveQuery(async () => {
    const out: Record<string, number> = {}
    for (const t of [...TABLES, ...BLOB_TABLES] as const) out[t] = await db.table(t).count()
    return out
  }, [])
  const lastBackup = useLiveQuery(async () => (await db.settings.get('backup.last'))?.value as string | undefined, [])

  async function exportAll() {
    setMsg('Đang tạo file sao lưu…')
    const data: Record<string, unknown[]> = {}
    for (const t of TABLES) data[t] = await db.table(t).toArray()
    for (const t of BLOB_TABLES) {
      const rows: { blob: Blob }[] = await db.table(t).toArray()
      data[t] = await Promise.all(rows.map(async (p) => ({ ...p, blob: await blobToDataUrl(p.blob) })))
    }
    const json = JSON.stringify({ app: 'eika', version: 1, exportedAt: new Date().toISOString(), data })
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `eika-backup-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
    await setSetting('backup.last', new Date().toISOString())
    setMsg(`Đã tải file sao lưu (${(json.length / 1024 / 1024).toFixed(1)} MB).`)
  }

  async function importAll(file: File) {
    try {
      const j = JSON.parse(await file.text())
      if (j.app !== 'eika') throw new Error('File không phải bản sao lưu của 英花.')
      if (!confirm('Khôi phục sẽ THAY THẾ toàn bộ dữ liệu hiện có trên máy này. Tiếp tục?')) return
      // chuyển ảnh, ghi âm về Blob trước (không được gọi fetch bên trong transaction)
      const files: Record<string, unknown[]> = {}
      for (const t of BLOB_TABLES)
        files[t] = await Promise.all(
          (j.data[t] ?? []).map(async (p: { blob: string }) => ({ ...p, blob: await (await fetch(p.blob)).blob() })),
        )
      await db.transaction('rw', db.tables, async () => {
        for (const t of TABLES) {
          await db.table(t).clear()
          await db.table(t).bulkAdd(j.data[t] ?? [])
        }
        for (const t of BLOB_TABLES) {
          await db.table(t).clear()
          await db.table(t).bulkAdd(files[t])
        }
      })
      setMsg('Đã khôi phục dữ liệu.')
    } catch (e) {
      setMsg(`Lỗi: ${(e as Error).message}`)
    }
  }

  return (
    <>
      <SyncCard />
      <Card className="flex flex-col gap-5 px-8 py-7">
        <h1 className="m-0 text-3xl font-extrabold">Sao lưu &amp; khôi phục</h1>
        <p className="m-0 max-w-[680px] leading-relaxed text-muted">
          Toàn bộ tiến độ (thẻ ôn, điểm, nhật ký, ảnh bài viết tay, ghi âm, video) được lưu trong trình duyệt của máy này và, khi đã đăng nhập đồng bộ,
          cả trên mạng. Vẫn nên tải file sao lưu định kỳ (ví dụ mỗi tuần) và cất vào Google Drive để phòng khi cần.
        </p>
        <div className="flex flex-wrap gap-3 text-sm">
          {counts &&
            Object.entries({
              'thẻ ôn': counts.cards,
              'lượt học': counts.activity,
              'bài viết': counts.writing,
              'ảnh kanji': counts.photos,
              'ghi âm': counts.recordings,
              video: counts.videos,
              'link, ghi chú': counts.clips,
              'từ, câu bên ngoài': counts.finds,
            }).map(([k, n]) => (
              <span key={k} className="rounded-full bg-sand px-4 py-2 font-bold">
                {n} {k}
              </span>
            ))}
        </div>
        <span className="text-sm">
          Lần sao lưu gần nhất: <b>{lastBackup ? new Date(lastBackup).toLocaleString('vi-VN') : 'chưa có'}</b>
        </span>
        <div className="flex flex-wrap gap-3">
          <button onClick={exportAll} className="rounded-full bg-ink px-6 py-3 font-bold text-white">
            Tải file sao lưu
          </button>
          <button onClick={() => fileRef.current?.click()} className="rounded-full border-2 border-ink px-6 py-3 font-bold">
            Khôi phục từ file…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) importAll(f)
              e.target.value = ''
            }}
          />
        </div>
        {msg && <span className="font-bold">{msg}</span>}
      </Card>
      <Card className="flex flex-col gap-2 px-8 py-6 text-sm leading-relaxed text-muted">
        <span className="lbl">Nguồn dữ liệu</span>
        <span>Từ vựng và danh sách kanji: file cá nhân của bạn (N5, N4 theo giáo trình DungMori; N3 theo Soumatome, Mimikara, Kanji 700).</span>
        <span>
          Âm On/Kun, số nét, nghĩa tiếng Anh của kanji: KANJIDIC2 của EDRDG (CC BY-SA 4.0), qua bộ dữ liệu kanji-data (MIT).
        </span>
        <span>Âm Hán Việt: hanviet-pinyin-words (MIT), có chỉnh sửa thủ công. Âm Hán Việt tự động có thể sai với chữ nhiều cách đọc.</span>
        <span>Danh sách từ HSK 2.0 và HSK 3.0: complete-hsk-vocabulary (MIT). Chia bài theo giáo trình HSK mới (3.0). Nghĩa tiếng Việt, giải thích ngữ pháp, ví dụ và bài khoá: tự soạn.</span>
        <span>Ghi âm tiếng Trung: audio-cmn — giọng Chen Wang và Yue Tan (CC BY-SA).</span>
        <span>Thứ tự nét: hanzi-writer (MIT), dữ liệu hanzi-writer-data (Arphic Public License, dựa trên Make Me a Hanzi).</span>
      </Card>
    </>
  )
}
