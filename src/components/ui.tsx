import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { parseRuby, KANJI_RE, POS_TEXT, type Pos, type WordMark } from '../lib/ja'
import { speak, plainText } from '../lib/speech'
import { setSetting } from '../lib/db'
import { useSetting } from '../lib/hooks'

export function ArrowDot({ small = false }: { small?: boolean }) {
  const s = small ? 'h-6 w-6' : 'h-7 w-7'
  return (
    <span className={`${s} inline-flex items-center justify-center rounded-full bg-sun text-ink`}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </span>
  )
}

export function PillLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-3 rounded-full bg-ink py-3 pl-6 pr-3 text-sm font-bold text-white no-underline hover:bg-[#2a2a2a]"
    >
      {children} <ArrowDot />
    </Link>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{children}</section>
}

export function Bar({ pct, color = '#111' }: { pct: number; color?: string }) {
  return (
    <div className="h-2.5 rounded-full bg-sand">
      <div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.round(pct))}%`, background: color }} />
    </div>
  )
}

export function SpeakButton({ text, lang = 'ja-JP', label = 'Nghe phát âm' }: { text: string; lang?: 'ja-JP' | 'en-US' | 'zh-CN'; label?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation()
        speak(plainText(text), lang)
      }}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand hover:bg-line"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4Z" />
        <path d="M16 9a4 4 0 0 1 0 6" />
      </svg>
    </button>
  )
}

/**
 * Hiển thị câu có furigana {漢字|かな}.
 * mode "smart": chỉ hiện furigana cho chữ có kanji bạn chưa học.
 * highlight: tô màu chữ một chuỗi (highlightPos: loại từ). words: tô màu chữ các từ mới theo loại từ
 * (khớp trên chữ gốc, kể cả khi từ nằm qua nhiều cụm furigana).
 */
export function Ruby({
  text,
  mode = 'smart',
  known,
  highlight,
  highlightPos = 'n',
  words,
}: {
  text: string
  mode?: ReadingMode
  known?: Set<string>
  highlight?: string
  highlightPos?: Pos
  words?: WordMark[]
}) {
  const parts = parseRuby(text)
  const marks = words?.length ? markRanges(parts.map((p) => p.base).join(''), words) : null
  let pos = 0
  return (
    <span className="font-jp">
      {parts.map((p, i) => {
        const start = pos
        pos += p.base.length
        let body: ReactNode = p.base
        if (marks) {
          if (p.ruby) {
            const hit = marks.slice(start, pos).find((x) => x)
            if (hit) body = <b className={`font-extrabold ${POS_TEXT[hit]}`}>{p.base}</b>
          } else body = splitMarks(p.base, marks.slice(start, pos))
        } else if (highlight && p.base.includes(highlight)) body = <b className={`font-extrabold ${POS_TEXT[highlightPos]}`}>{p.base}</b>
        if (!p.ruby || mode === 'none') return <span key={i}>{body}</span>
        if (mode === 'smart' && known) {
          const ks = p.base.match(KANJI_RE) ?? []
          if (ks.length && ks.every((k) => known.has(k))) return <span key={i}>{body}</span>
        }
        return (
          <ruby key={i}>
            {body}
            <rt>{p.ruby}</rt>
          </ruby>
        )
      })}
    </span>
  )
}

/** Gắn loại từ cho từng ký tự thuộc một từ mới (ưu tiên từ dài). */
function markRanges(plain: string, words: WordMark[]): (Pos | null)[] {
  const m = new Array<Pos | null>(plain.length).fill(null)
  for (const w of [...words].sort((a, b) => b.form.length - a.form.length)) {
    let i = plain.indexOf(w.form)
    while (i >= 0) {
      // một chữ kanji đứng sát kanji khác là từ khác (上 của 上る không phải 上手)
      const inOther = w.form.length === 1 && /[一-鿿々]/.test(plain[i + 1] ?? '')
      const free = !inOther && m.slice(i, i + w.form.length).every((x) => !x)
      if (free) for (let k = i; k < i + w.form.length; k++) m[k] = w.pos
      i = plain.indexOf(w.form, i + w.form.length)
    }
  }
  return m
}

function splitMarks(s: string, m: (Pos | null)[]): ReactNode {
  if (!m.some(Boolean)) return s
  const out: ReactNode[] = []
  let k = 0
  while (k < s.length) {
    let j = k
    while (j < s.length && m[j] === m[k]) j++
    const chunk = s.slice(k, j)
    const p = m[k]
    out.push(p ? <b key={k} className={`font-extrabold ${POS_TEXT[p]}`}>{chunk}</b> : chunk)
    k = j
  }
  return out
}

/** Công tắc bật/tắt có nhãn. */
export function Switch({ on, onChange, title, children }: { on: boolean; onChange: (v: boolean) => void; title?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      title={title}
      onClick={() => onChange(!on)}
      className="flex min-h-10 w-fit items-center gap-2 rounded-full bg-sand py-1 pl-2 pr-3 text-sm font-bold"
    >
      <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${on ? 'bg-ink' : 'bg-[#D9D1C8]'}`}>
        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${on ? 'left-5' : 'left-1'}`} />
      </span>
      {children}
    </button>
  )
}

export type ReadingMode = 'all' | 'smart' | 'none'

/**
 * Nút tắt/mở phiên âm trên chữ (hiragana hoặc pinyin), kèm lựa chọn chỉ hiện ở chữ chưa học.
 * `settingKey` lưu chế độ; `${settingKey}On` nhớ chế độ đang dùng trước khi tắt để mở lại đúng như cũ.
 */
export function ReadingToggle({ name, settingKey, mode }: { name: string; settingKey: string; mode: ReadingMode }) {
  const last = useSetting<ReadingMode>(`${settingKey}On`, 'all')
  const on = mode !== 'none'
  const toggle = async (v: boolean) => {
    if (!v) await setSetting(`${settingKey}On`, mode)
    await setSetting(settingKey, v ? last : 'none')
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Switch on={on} onChange={toggle}>
        {name}
      </Switch>
      {on && (
        <button
          type="button"
          aria-pressed={mode === 'smart'}
          aria-label={`${name}: chỉ hiện ở chữ chưa học`}
          onClick={() => setSetting(settingKey, mode === 'smart' ? 'all' : 'smart')}
          className={`min-h-10 rounded-full border-2 px-3 py-1.5 text-sm font-bold ${mode === 'smart' ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
        >
          Chỉ chữ chưa học
        </button>
      )}
    </div>
  )
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 font-extrabold no-underline">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
      {children}
    </Link>
  )
}

export const LANG_COLOR = { ja: '#FFB5C1', en: '#A9D3FF', zh: '#B7E1D1', mix: '#FFE59A' } as const
