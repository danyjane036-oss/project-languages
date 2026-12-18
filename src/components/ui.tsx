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
 */
export function Ruby({
  text,
  mode = 'smart',
  known,
  highlight,
}: {
  text: string
  mode?: 'all' | 'smart' | 'none'
  known?: Set<string>
  highlight?: string
}) {
  return (
    <span className="font-jp">
      {parseRuby(text).map((p, i) => {
        const hl = highlight && p.base.includes(highlight)
        const body = hl ? <mark className="rounded bg-sun px-0.5">{p.base}</mark> : p.base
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
