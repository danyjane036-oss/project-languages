import { todayKey, type Lang } from '../lib/db'
import type { DayInfo } from '../lib/hooks'
import { LANG_COLOR } from './ui'

const LANG_NAME: Record<Lang, string> = { ja: 'tiếng Nhật', en: 'tiếng Anh', zh: 'tiếng Trung' }
const MONTHS = ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12']

/** Nhật ký học cả năm: mỗi ô là một ngày, tô màu theo ngôn ngữ đã học hôm đó. */
export function Heatmap({ year, days }: { year: number; days: Map<string, DayInfo> }) {
  const start = new Date(year, 0, 1)
  const offset = (start.getDay() + 6) % 7 // tuần bắt đầu từ thứ Hai
  const today = todayKey()
  const cells: { key: string; bg: string; label: string; ring: boolean }[] = []
  for (let i = 0; i < offset; i++) cells.push({ key: `pad${i}`, bg: 'transparent', label: '', ring: false })
  for (let d = new Date(start); d.getFullYear() === year; d.setDate(d.getDate() + 1)) {
    const k = todayKey(d)
    const info = days.get(k)
    const future = k > today
    let bg = future ? '#F4F0EB' : '#E8E1D9'
    let label = `${d.getDate()}/${d.getMonth() + 1}`
    if (info && info.langs.size) {
      const langs = [...info.langs]
      bg = langs.length > 1 ? LANG_COLOR.mix : LANG_COLOR[langs[0]]
      label += ' · ' + langs.map((l) => LANG_NAME[l]).join(' + ') + ` · ${info.points} điểm`
    } else if (!future) label += ' · nghỉ'
    cells.push({ key: k, bg, label, ring: k === today })
  }
  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex w-[1112px] flex-col gap-2">
        <div className="grid grid-cols-12 pl-0.5 text-xs font-bold text-muted">
          {MONTHS.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div className="grid grid-flow-col gap-1" style={{ gridTemplateRows: 'repeat(7, 17px)', gridAutoColumns: '17px' }}>
          {cells.map((c) => (
            <span
              key={c.key}
              title={c.label}
              className="rounded-[5px]"
              style={{ background: c.bg, outline: c.ring ? '2px solid #111' : 'none', outlineOffset: 1 }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export function HeatmapLegend() {
  const items: [string, string][] = [
    [LANG_COLOR.ja, '日本語'],
    [LANG_COLOR.en, 'English'],
    [LANG_COLOR.zh, '中文'],
    [LANG_COLOR.mix, 'Nhiều ngôn ngữ'],
    ['#E8E1D9', 'Nghỉ'],
  ]
  return (
    <div className="flex flex-wrap gap-3.5 text-[13px] font-bold">
      {items.map(([c, n]) => (
        <span key={n} className="flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded" style={{ background: c }} />
          {n}
        </span>
      ))}
    </div>
  )
}
