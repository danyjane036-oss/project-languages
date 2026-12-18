import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { parseRuby, KANJI_RE } from '../lib/ja'
import { speak, plainText } from '../lib/speech'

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
      className="inline-flex items-center gap-3 rounded-full bg-ink py-3 pl-6 pr-3 text-[15px] font-bold text-white no-underline hover:bg-[#2a2a2a]"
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

export function SpeakButton({ text, lang = 'ja-JP' }: { text: string; lang?: 'ja-JP' | 'en-US' | 'zh-CN' }) {
  return (
    <button
      type="button"
      aria-label="Nghe phát âm"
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
 * highlight: tô một chuỗi. words: tô các từ mới (khớp trên chữ gốc, kể cả khi từ nằm qua nhiều cụm furigana).
 */
export function Ruby({
  text,
  mode = 'smart',
  known,
  highlight,
  words,
}: {
  text: string
  mode?: 'all' | 'smart' | 'none'
  known?: Set<string>
  highlight?: string
  words?: string[]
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
            if (marks.slice(start, pos).some(Boolean)) body = <mark className="rounded bg-sun/70 px-0.5 text-ink">{p.base}</mark>
          } else body = splitMarks(p.base, marks.slice(start, pos))
        } else if (highlight && p.base.includes(highlight)) body = <mark className="rounded bg-sun px-0.5">{p.base}</mark>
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

/** Đánh dấu từng ký tự thuộc một từ trong danh sách (ưu tiên từ dài). */
function markRanges(plain: string, words: string[]): boolean[] {
  const m = new Array<boolean>(plain.length).fill(false)
  for (const w of [...words].sort((a, b) => b.length - a.length)) {
    let i = plain.indexOf(w)
    while (i >= 0) {
      for (let k = i; k < i + w.length; k++) m[k] = true
      i = plain.indexOf(w, i + w.length)
    }
  }
  return m
}

function splitMarks(s: string, m: boolean[]): ReactNode {
  if (!m.some(Boolean)) return s
  const out: ReactNode[] = []
  let k = 0
  while (k < s.length) {
    let j = k
    while (j < s.length && m[j] === m[k]) j++
    const chunk = s.slice(k, j)
    out.push(m[k] ? <mark key={k} className="rounded bg-sun/70 px-0.5 text-ink">{chunk}</mark> : chunk)
    k = j
  }
  return out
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
