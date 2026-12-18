/** Thành phần dùng chung cho các trang chủ đề tiếng Nhật (kính ngữ, tự/tha động từ, ngữ pháp tương đồng). */
import { useState, type ReactNode } from 'react'
import { Ruby } from './ui'
import { setSetting } from '../lib/db'
import { useKnownKanji, useSetting } from '../lib/hooks'
import { toggleStar, useStars, type QuizItem } from '../lib/topics'

export type Furi = 'all' | 'smart' | 'none'

export function useFuri() {
  const furi = useSetting<Furi>('ja.furigana', 'smart')
  const known = useKnownKanji()
  return { furi, known }
}

export function FuriSelect() {
  const { furi } = useFuri()
  return (
    <select
      aria-label="Furigana"
      value={furi}
      onChange={(e) => setSetting('ja.furigana', e.target.value)}
      className="rounded-full border-2 border-line bg-white px-3 py-2 text-sm font-bold"
    >
      <option value="smart">Furigana: ẩn chữ đã học</option>
      <option value="all">Luôn hiện furigana</option>
      <option value="none">Ẩn furigana</option>
    </select>
  )
}

/** Câu tiếng Nhật có furigana; phần trong «…» đổi màu chữ theo `cls`. */
export function MarkText({ text, cls = '' }: { text: string; cls?: string }) {
  const { furi, known } = useFuri()
  const parts = text.split(/[«»]/)
  return (
    <span className="font-jp">
      {parts.map((p, i) =>
        !p ? null : i % 2 ? (
          <b key={i} className={`font-extrabold ${cls}`}>
            <Ruby text={p} mode={furi} known={known} />
          </b>
        ) : (
          <Ruby key={i} text={p} mode={furi} known={known} />
        ),
      )}
    </span>
  )
}

/** Nút chuyển chế độ: khung bg-sand, nút đang chọn nền ink. */
export function Tabs<T extends string>({
  value,
  onChange,
  items,
  label,
}: {
  value: T
  onChange: (v: T) => void
  items: { id: T; name: string }[]
  label: string
}) {
  return (
    <div className="flex max-w-full self-start overflow-x-auto rounded-full bg-sand p-1" role="tablist" aria-label={label}>
      {items.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${value === t.id ? 'bg-ink text-white' : 'hover:bg-white/60'}`}
        >
          {t.name}
        </button>
      ))}
    </div>
  )
}

export function StarButton({ id, className = '' }: { id: string; className?: string }) {
  const stars = useStars()
  const on = stars.includes(id)
  return (
    <button
      onClick={() => toggleStar(id)}
      aria-pressed={on}
      aria-label={on ? 'Bỏ đánh sao' : 'Đánh sao để học lại'}
      title={on ? 'Bỏ đánh sao' : 'Đánh sao để học lại'}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${on ? 'bg-sun' : 'bg-sand hover:bg-line'} ${className}`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill={on ? '#111' : 'none'} stroke="#111" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
      </svg>
    </button>
  )
}

function shuffle<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

/** Trắc nghiệm tự chấm: chọn đáp án, hiện giải thích ngay. Đáp án được xáo mỗi lần mở. */
export function Quiz({ items, intro }: { items: QuizItem[]; intro?: ReactNode }) {
  const [order, setOrder] = useState(() => items.map((it) => shuffle(it.options.map((_, i) => i))))
  const [picked, setPicked] = useState<Record<number, number>>({})
  const done = Object.keys(picked).length
  const right = items.filter((it, i) => picked[i] === it.answer).length
  return (
    <div className="flex flex-col gap-4">
      {intro}
      {items.map((it, i) => {
        const p = picked[i]
        return (
          <div key={i} className="flex flex-col gap-2 border-b border-[#ECE6DF] pb-4 last:border-0">
            {it.ctx && <span className="text-xs font-bold text-muted">{it.ctx}</span>}
            <span className="text-lg leading-[2]">
              <span className="mr-2 text-xs font-extrabold text-muted">{i + 1}</span>
              <MarkText text={it.q} />
            </span>
            <div className="flex flex-wrap gap-2">
              {order[i].map((o) => {
                const chosen = p === o
                const show = p != null && (chosen || o === it.answer)
                return (
                  <button
                    key={o}
                    disabled={p != null}
                    onClick={() => setPicked({ ...picked, [i]: o })}
                    className={`rounded-full border-2 px-4 py-2 text-base font-bold ${
                      show ? (o === it.answer ? 'border-transparent bg-mint' : 'border-transparent bg-pink') : 'border-line bg-white hover:border-ink'
                    }`}
                  >
                    <MarkText text={it.options[o]} />
                  </button>
                )
              })}
            </div>
            {p != null && (
              <div className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${p === it.answer ? 'bg-mint/50' : 'bg-pink/50'}`}>
                <b>{p === it.answer ? 'Đúng.' : 'Chưa đúng.'}</b> {it.why}
              </div>
            )}
          </div>
        )
      })}
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-extrabold">
          {done === items.length ? (right === items.length ? `Đúng hết ${right}/${items.length} 🎉` : `Đúng ${right}/${items.length}`) : `Đã làm ${done}/${items.length}`}
        </span>
        {done > 0 && (
          <button
            onClick={() => {
              setPicked({})
              setOrder(items.map((it) => shuffle(it.options.map((_, i) => i))))
            }}
            className="rounded-full px-4 py-2 text-sm font-bold hover:bg-sand"
          >
            Làm lại
          </button>
        )}
      </div>
    </div>
  )
}
