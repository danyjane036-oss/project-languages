/** Mảnh giao diện dùng chung cho Corner.tsx (link, ghi chú) và Finds.tsx (từ, câu bên ngoài). */
import type { ReactNode } from 'react'

const svg = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
export const PlusIcon = () => (
  <svg {...svg}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)
export const OutIcon = () => (
  <svg {...svg}>
    <path d="M8 16 17 7M9 7h8v8" />
  </svg>
)
export const DownIcon = () => (
  <svg {...svg} width={16} height={16}>
    <path d="M12 5v14M6 13l6 6 6-6" />
  </svg>
)

const TONE = { dark: 'border-ink bg-ink text-white hover:bg-[#2a2a2a]', plain: 'border-line bg-white hover:border-ink', pink: 'border-pink bg-pink hover:border-ink' }
export function Pill({ children, tone = 'plain', submit, onClick, className = '' }: { children: ReactNode; tone?: keyof typeof TONE; submit?: boolean; onClick?: () => void; className?: string }) {
  return (
    <button
      type={submit ? 'submit' : 'button'}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold ${TONE[tone]} ${className}`}
    >
      {children}
    </button>
  )
}

export function MoreButton({ open, label, onClick }: { open: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} aria-expanded={open} onClick={onClick} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-sand">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="5" cy="12" r="2.2" />
        <circle cx="12" cy="12" r="2.2" />
        <circle cx="19" cy="12" r="2.2" />
      </svg>
    </button>
  )
}

export function Undo({ text, action, onClick }: { text: string; action: string; onClick: () => void }) {
  return (
    <div role="status" className="flex items-center justify-between gap-3 rounded-[18px] bg-sand py-2 pl-5 pr-2 text-sm font-bold">
      {text}
      <Pill onClick={onClick}>{action}</Pill>
    </div>
  )
}

const INPUT = 'w-full rounded-[18px] border-2 border-line bg-white px-4 py-3 text-base font-semibold text-ink outline-none placeholder:text-[#6B655F] focus:border-ink'
export function Field({
  label,
  value,
  onChange,
  placeholder,
  rows,
  className = '',
  autoFocus,
  lang,
  url,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  rows?: number
  className?: string
  autoFocus?: boolean
  lang?: string
  /** Bàn phím điện thoại dạng gõ địa chỉ web, không tự viết hoa. */
  url?: boolean
}) {
  const common = { value, placeholder, autoFocus, lang, className: `${INPUT} ${className}` }
  return (
    <label className="flex min-w-0 flex-col gap-1.5 text-xs font-extrabold text-muted">
      {label}
      {rows ? (
        <textarea rows={rows} {...common} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input type="text" {...common} {...(url ? { inputMode: 'url' as const, autoCapitalize: 'off', autoCorrect: 'off', spellCheck: false } : {})} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  )
}

export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="m-0 text-sm font-bold text-pos-v">
      {children}
    </p>
  )
}
