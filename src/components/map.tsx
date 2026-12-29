/** Thành phần dùng chung cho 3 trang bản đồ học từ: icon, nút trên bản đồ, chữ có phiên âm. */
import type { ReactNode } from 'react'
import { MAP_ICONS } from './map-icons'
import { ShopIcon } from './Shop'
import { Ruby } from './ui'
import { useFuri } from './topics'

export function MapIcon({ icon, size = 26 }: { icon: string; size?: number }) {
  const body = MAP_ICONS[icon]
  if (!body) return <ShopIcon icon={icon} size={size} />
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: body }} />
}

/** Câu tiếng Việt hoặc tiếng Nhật có thể lẫn {漢字|かな}; theo nút tắt/mở hiragana chung. */
export function Furi({ text }: { text: string }) {
  const { furi, known } = useFuri()
  return <Ruby text={text} mode={furi} known={known} />
}

/** Chữ Việt xen chữ Nhật: phần Việt giữ font thường, chỉ cụm có furigana dùng font Nhật. */
export function Mixed({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\{[^{}]+\})/).map((p, i) => (p.startsWith('{') ? <Furi key={i} text={p} /> : p))}
    </>
  )
}

export type PinState = 'now' | 'done' | 'soon' | 'idle'
const PIN_BG: Record<PinState, string> = { now: 'border-ink bg-sun', done: 'border-ink bg-pink', idle: 'border-ink bg-paper', soon: 'border-dashed border-[#5C5751] bg-paper text-[#5C5751]' }

export function MapPin({
  x,
  y,
  icon,
  label,
  full,
  state,
  selected,
  halo,
  onClick,
}: {
  x: number // phần trăm
  y: number
  icon: string
  label: string
  full: string
  state: PinState
  selected: boolean
  halo: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={full}
      aria-pressed={selected}
      onClick={onClick}
      className="absolute flex w-16 -translate-x-1/2 -translate-y-[22px] flex-col items-center gap-0.5 lg:w-24 lg:-translate-y-7"
      style={{ left: `${x}%`, top: `${y}%` }}
    >
      <span className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition-colors lg:h-14 lg:w-14 ${PIN_BG[state]}`}>
        <MapIcon icon={icon} />
      </span>
      <span
        className="whitespace-nowrap text-xs font-extrabold leading-tight [paint-order:stroke_fill] md:text-2xs"
        style={{ WebkitTextStroke: `4px ${halo}` }}
      >
        {label}
      </span>
    </button>
  )
}

/** Dòng ghi nguồn hình bản đồ (bắt buộc theo giấy phép dữ liệu). */
export function MapCredit({ children }: { children: ReactNode }) {
  return <p className="m-0 px-2 text-2xs text-[#5C5751]">Hình bản đồ: {children}</p>
}
