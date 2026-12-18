import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Card } from './ui'
import { db, logActivity, type Lang, type Photo } from '../lib/db'

/** Thu nhỏ ảnh trước khi lưu để không đầy bộ nhớ trình duyệt. */
async function shrink(file: File, max = 1600): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
    if (scale === 1 && file.size < 1_500_000) return file
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale)
    canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    return await new Promise((res) => canvas.toBlob((b) => res(b ?? file), 'image/jpeg', 0.85))
  } catch {
    return file
  }
}

function PhotoThumb({ p, onOpen }: { p: Photo; onOpen: (url: string) => void }) {
  const url = useMemo(() => URL.createObjectURL(p.blob), [p.blob])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return (
    <div className="group relative">
      <button onClick={() => onOpen(url)} className="block overflow-hidden rounded-2xl border-2 border-line">
        <img src={url} alt={`Bài viết ngày ${new Date(p.createdAt).toLocaleDateString('vi-VN')}`} className="h-36 w-36 object-cover" />
      </button>
      <button
        onClick={() => confirm('Xoá ảnh này?') && db.photos.delete(p.id!)}
        className="absolute right-1.5 top-1.5 hidden h-7 w-7 items-center justify-center rounded-full bg-ink text-xs text-white group-hover:flex"
        aria-label="Xoá ảnh"
      >
        ✕
      </button>
    </div>
  )
}

/**
 * Ảnh bài viết tay của một chữ, nhóm theo ngày.
 * photoKey: chữ kanji (tiếng Nhật) hoặc "zh:<chữ>" (tiếng Trung).
 */
export function PhotoSection({ photoKey, lang }: { photoKey: string; lang: Lang }) {
  const photos = useLiveQuery(() => db.photos.where('kanji').equals(photoKey).reverse().sortBy('createdAt'), [photoKey])
  const fileRef = useRef<HTMLInputElement>(null)
  const [viewer, setViewer] = useState<string | null>(null)

  const byDay = new Map<string, Photo[]>()
  for (const p of photos ?? []) {
    const d = new Date(p.createdAt).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })
    byDay.set(d, [...(byDay.get(d) ?? []), p])
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return
    for (const f of Array.from(files)) {
      await db.photos.add({ kanji: photoKey, blob: await shrink(f), createdAt: Date.now() })
    }
    await logActivity(lang, 'photo', files.length, 5)
  }

  return (
    <>
      <Card className="flex flex-col gap-5 px-8 py-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="lbl">Ảnh bài viết tay</span>
            <span className="text-sm text-muted">Mỗi lần viết xong, chụp và tải lên (+5 điểm). Ảnh được lưu theo ngày.</span>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              const t = e.target
              upload(t.files).then(() => (t.value = ''))
            }}
          />
          <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-3 rounded-full bg-ink py-3 pl-6 pr-4 text-[15px] font-bold text-white">
            Tải ảnh lên <span className="text-lg">＋</span>
          </button>
        </div>
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            upload(e.dataTransfer.files)
          }}
          className="flex flex-col gap-5 rounded-[22px] border-2 border-dashed border-line p-5"
        >
          {byDay.size === 0 && <span className="text-center text-sm text-muted">Chưa có ảnh. Kéo thả ảnh vào đây hoặc bấm “Tải ảnh lên”.</span>}
          {[...byDay].map(([day, ps]) => (
            <div key={day} className="flex flex-col gap-2">
              <span className="text-sm font-extrabold">{day}</span>
              <div className="flex flex-wrap gap-3">
                {ps.map((p) => (
                  <PhotoThumb key={p.id} p={p} onOpen={setViewer} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
      {viewer && (
        <div role="dialog" aria-label="Xem ảnh" onClick={() => setViewer(null)} className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-8">
          <img src={viewer} alt="" className="max-h-full max-w-full rounded-2xl" />
        </div>
      )}
    </>
  )
}
