import { LANG_COLOR } from './ui'
import {
  addDays, dm, minutesText, MINUTES, mondayOf, POSITIONS, positionOf, PRESETS, resetPlan, setDays, setOff, setPosition, setStart,
  SLOT_NAME, SLOTS, TET_WEEK, type Days, type Plan, type Slot,
} from '../lib/plan'

export const DAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
export const SLOT_COLOR: Record<Slot, string> = { ja: LANG_COLOR.ja, r: LANG_COLOR.ja, zh: LANG_COLOR.zh, en: LANG_COLOR.en }

const POSITION_LABEL: Record<Slot, string> = { ja: 'Đang học bài', r: 'Đang ôn bài', zh: 'Đang học bài', en: 'Đang học tuần' }
const select = 'min-h-12 w-full min-w-0 text-ellipsis rounded-[18px] border-2 border-line bg-white px-3 text-base font-bold text-ink'
const pill = 'min-h-11 rounded-full border-2 border-line bg-white px-4.5 text-sm font-bold hover:border-ink'

const same = (a: Days, b: Days) => SLOTS.every((s) => a[s].join() === b[s].join())
export const weekRange = (monday: string) => `${dm(monday)} đến ${dm(addDays(monday, 6))}`

/** Chỉnh lộ trình: ngày học, bài đang học, tuần nghỉ. Mỗi thay đổi được lưu ngay. */
export function PlanEditor({ plan, ends, onClose }: { plan: Plan; ends: Record<Slot, string>; onClose: () => void }) {
  const { days, off, today } = plan
  const perDay = DAY_NAMES.map((_, d) => MINUTES.cards + SLOTS.reduce((a, s) => a + (days[s][d] ? MINUTES[s] : 0), 0))
  const [lo, hi] = [Math.min(...perDay), Math.max(...perDay)]
  const thisWeek = mondayOf(today)
  const restWeeks = off.filter((w) => w >= thisWeek)
  const freeWeeks = Array.from({ length: 30 }, (_, i) => addDays(thisWeek, i * 7)).filter((w) => !off.includes(w))

  return (
    <div className="flex flex-col gap-6 rounded-[22px] border-2 border-ink bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="m-0 text-lg font-extrabold">Chỉnh lộ trình</h3>
          <span className="text-sm text-muted">{lo === hi ? minutesText(hi) : `${minutesText(lo)} đến ${minutesText(hi)}`} mỗi ngày. Thay đổi được lưu ngay.</span>
        </div>
        <div role="group" aria-label="Mẫu có sẵn" className="flex gap-1 rounded-full bg-sand p-1">
          {(
            [
              ['light', 'Nhẹ'],
              ['normal', 'Vừa'],
            ] as const
          ).map(([k, name]) => {
            const on = same(days, PRESETS[k])
            return (
              <button key={k} type="button" aria-pressed={on} onClick={() => setDays(PRESETS[k])} className={`min-h-11 rounded-full px-5 text-sm font-bold ${on ? 'bg-ink text-white' : 'hover:bg-line'}`}>
                {name}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-x-7 gap-y-6 md:grid-cols-2">
        {SLOTS.map((s) => (
          <div key={s} className="flex min-w-0 flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-extrabold">
                <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full" style={{ background: SLOT_COLOR[s] }} />
                {SLOT_NAME[s]}
              </span>
              <span className="text-right text-sm font-bold text-muted">{ends[s]}</span>
            </div>
            <div role="group" aria-label={`Ngày học: ${SLOT_NAME[s]}`} className="flex gap-1">
              {DAY_NAMES.map((name, d) => {
                const on = !!days[s][d]
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${SLOT_NAME[s]}, ${name}`}
                    onClick={() => setDays({ ...days, [s]: days[s].map((v, i) => (i === d ? (on ? 0 : 1) : v)) })}
                    className={`h-12 min-w-0 flex-1 rounded-2xl border-2 text-xs font-extrabold ${on ? 'border-ink' : 'border-line bg-white hover:border-ink'}`}
                    style={on ? { background: SLOT_COLOR[s] } : undefined}
                  >
                    {name}
                  </button>
                )
              })}
            </div>
            <label className="flex flex-col gap-1.5 text-xs font-bold text-muted">
              {POSITION_LABEL[s]}
              <select value={positionOf(plan, s)} onChange={(e) => setPosition(s, e.target.value)} className={select}>
                {POSITIONS[s].map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2.5">
        <span className="font-extrabold">Tuần nghỉ</span>
        <div className="flex flex-wrap items-center gap-2">
          {restWeeks.map((w) => (
            <button
              key={w}
              type="button"
              aria-label={`Bỏ tuần nghỉ ${weekRange(w)}`}
              onClick={() => setOff(off.filter((x) => x !== w))}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-sun bg-sun px-4.5 text-sm font-bold hover:border-ink"
            >
              {weekRange(w)}
              {w === TET_WEEK && ' (Tết)'}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          ))}
          <select aria-label="Thêm tuần nghỉ" value="" onChange={(e) => e.target.value && setOff([...off, e.target.value])} className="min-h-11 rounded-full border-2 border-line bg-white px-3 text-base font-bold">
            <option value="">Thêm tuần nghỉ</option>
            {freeWeeks.map((w) => (
              <option key={w} value={w}>
                {weekRange(w)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={onClose} className="min-h-12 rounded-full bg-ink px-7 text-sm font-bold text-white hover:bg-[#2a2a2a]">
          Xong
        </button>
        <button type="button" onClick={() => resetPlan()} className={pill}>
          Về lịch gốc
        </button>
        {plan.start > today && (
          <button type="button" onClick={() => setStart(today)} className={pill}>
            Bắt đầu từ hôm nay
          </button>
        )}
      </div>
    </div>
  )
}
