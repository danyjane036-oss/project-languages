import { useState } from 'react'
import { Link } from 'react-router'
import { DAY_NAMES, PlanEditor, SLOT_COLOR, weekRange } from './PlanEditor'
import { ArrowDot, Card, LANG_COLOR } from './ui'
import {
  addDays, dm, EN_REVIEW, MINUTES, minutesText, mondayOf, parseKey, setStart, SLOT_NAME, STATIONS, TET_WEEK, tick, weekday, weeksBetween,
  type Plan, type PlanItem, type Slot, type Station,
} from '../lib/plan'

const FULL_DAY = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật']
export const fullDate = (k: string) => `${FULL_DAY[weekday(k)]}, ${dm(k)}`

/* ───────── Việc hôm nay ───────── */

export interface Task {
  key: Slot | 'cards'
  name: string
  sub: string
  min: number
  href: string
  go: string
  color: string
  done: boolean
  item: PlanItem | null
}

/** dueJa, dueZh: số thẻ đến hạn. Cụm từ tiếng Anh ôn ngay trong giờ tiếng Anh. */
export function todayTasks(plan: Plan, dueJa: number, dueZh: number): Task[] {
  const log = plan.log.get(plan.today)
  const due = [dueJa && `${dueJa} thẻ Nhật`, dueZh && `${dueZh} thẻ Trung`].filter(Boolean).join(', ')
  const tasks: Task[] = [
    {
      key: 'cards',
      name: 'Ôn thẻ đến hạn',
      sub: due || 'Hôm nay không còn thẻ nào đến hạn',
      min: MINUTES.cards,
      href: dueJa || !dueZh ? '/vocab?deck=due' : '/vocab?deck=zdue',
      go: 'Ôn ngay',
      color: LANG_COLOR.mix,
      done: !due || !!log?.cards,
      item: null,
    },
  ]
  for (const { item, done } of plan.at.get(plan.today) ?? []) {
    const review = item.slot === 'en' && item.missing
    tasks.push({
      key: item.slot,
      name: review ? 'English · Ôn cụm từ' : item.name,
      sub: review ? `${item.sub} chưa có bài trên web` : item.sub,
      min: review ? MINUTES.enReview : item.min,
      href: review ? '/en/vocabulary' : item.href,
      go: 'Vào bài',
      color: SLOT_COLOR[item.slot],
      done: done || (!!review && log?.en === EN_REVIEW),
      item,
    })
  }
  return tasks
}

export function TodayTasks({ plan, tasks }: { plan: Plan; tasks: Task[] }) {
  const next = tasks.find((t) => !t.done)
  return (
    <ol className="m-0 flex flex-auto list-none flex-col gap-2.5 p-0">
      {tasks.map((t) => {
        const cur = t === next
        const auto = t.key === 'cards' && t.done && !plan.log.get(plan.today)?.cards
        return (
          <li
            key={t.key}
            className={`flex flex-auto flex-wrap items-center gap-x-3 gap-y-3 rounded-[22px] border-2 px-3.5 py-3.5 sm:px-4 md:max-h-[130px] md:flex-nowrap ${
              cur ? 'border-ink' : 'border-transparent'
            } ${t.done ? 'bg-sand' : 'bg-white'}`}
          >
            <button
              type="button"
              disabled={auto}
              aria-pressed={t.done}
              aria-label={`Đánh dấu xong: ${t.name}`}
              onClick={() => tick(plan.today, t.key, t.item, !t.done)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
            >
              <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink ${t.done ? 'bg-ink text-white' : 'bg-white text-transparent'}`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7" />
                </svg>
              </span>
            </button>
            <span aria-hidden="true" className="h-11 w-3.5 shrink-0 rounded-full" style={{ background: t.color }} />
            <Link to={t.href} className="flex min-w-0 flex-1 flex-col gap-0.5 no-underline">
              <span className="text-lg font-extrabold leading-snug">{t.name}</span>
              <span className="text-sm text-muted">
                {t.sub}
                <span className="font-bold sm:hidden"> · {t.min} phút</span>
              </span>
            </Link>
            <span className="hidden whitespace-nowrap text-sm font-bold text-muted sm:inline">{t.min} phút</span>
            {cur && (
              <Link
                to={t.href}
                className="inline-flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-full bg-ink py-2.5 pl-5 pr-2.5 text-sm font-bold text-white no-underline hover:bg-[#2a2a2a] md:w-auto"
              >
                {t.go} <ArrowDot />
              </Link>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** Trước ngày bắt đầu: nói rõ lộ trình chạy từ hôm nào, và cho bắt đầu sớm. */
export function StartNote({ plan }: { plan: Plan }) {
  if (plan.start <= plan.today) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-sun px-5 py-4">
      <span className="font-bold">Lộ trình bắt đầu {fullDate(plan.start).replace(',', '').replace('Thứ', 'thứ')}.</span>
      <button type="button" onClick={() => setStart(plan.today)} className="min-h-11 rounded-full border-2 border-ink px-4.5 text-sm font-bold">
        Bắt đầu từ hôm nay
      </button>
    </div>
  )
}

/* ───────── Lịch tuần ───────── */

const arrow = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand hover:bg-line disabled:opacity-35'

function Arrow({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

const editButton = 'min-h-11 rounded-full border-2 border-ink bg-white px-4.5 text-sm font-bold'

export function PlanWeek({ plan, ends, editing, setEditing }: { plan: Plan; ends: Record<Slot, string>; editing: boolean; setEditing: (v: boolean) => void }) {
  const { today, at, off } = plan
  const first = mondayOf(plan.start)
  const thisWeek = mondayOf(today)
  const [shift, setShift] = useState(0)
  const monday = addDays(thisWeek, shift * 7)
  const number = weeksBetween(first, monday) + 1
  const lastDay = [...plan.finish.values()].reduce((a, b) => (a > b ? a : b), today)
  const rest = off.includes(monday)

  return (
    <Card className="flex flex-col gap-4.5 px-5 py-6 sm:px-8 sm:py-7">
      {editing && <PlanEditor plan={plan} ends={ends} onClose={() => setEditing(false)} />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
          <h2 className="m-0 text-xl font-extrabold">{number >= 1 ? `Tuần ${number}` : shift === 0 ? 'Tuần này' : 'Trước lộ trình'}</h2>
          <span className="text-sm font-bold text-muted">{weekRange(monday)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className={editButton}>
              Chỉnh lộ trình
            </button>
          )}
          {shift !== 0 && (
            <button type="button" onClick={() => setShift(0)} className="min-h-11 rounded-full border-2 border-line bg-white px-4.5 text-sm font-bold hover:border-ink">
              Tuần này
            </button>
          )}
          <button type="button" aria-label="Tuần trước" disabled={monday <= first && shift <= 0} onClick={() => setShift(shift - 1)} className={arrow}>
            <Arrow d="M19 12H5M11 6l-6 6 6 6" />
          </button>
          <button type="button" aria-label="Tuần sau" disabled={monday > lastDay} onClick={() => setShift(shift + 1)} className={arrow}>
            <Arrow d="M5 12h14M13 6l6 6-6 6" />
          </button>
        </div>
      </div>
      {rest && <p className="m-0 text-sm text-muted">{monday === TET_WEEK ? 'Tuần Tết' : 'Tuần nghỉ'} không có bài mới. Lộ trình học tiếp từ tuần sau.</p>}
      <ol className="m-0 grid list-none gap-2 p-0 min-[1080px]:grid-cols-7">
        {DAY_NAMES.map((name, d) => {
          const key = addDays(monday, d)
          const entries = at.get(key) ?? []
          const past = key < today
          const before = key < plan.start
          const rows: { color: string; name: string; sub: string; done?: boolean }[] = entries.map(({ item, done }) => ({
            color: SLOT_COLOR[item.slot],
            name: item.slot === 'en' ? item.name.replace('English · ', '') : item.name,
            sub: item.slot === 'en' ? (item.missing ? 'Chưa có bài' : '') : item.sub,
            done,
          }))
          if (!rows.length) rows.push(past ? { color: '#E6DFD7', name: before ? 'Chưa bắt đầu' : rest ? 'Nghỉ' : 'Chưa xong bài nào', sub: '' } : { color: LANG_COLOR.mix, name: 'Ôn thẻ', sub: before || rest ? '' : 'Học bù nếu còn bài dở' })
          const isToday = key === today
          return (
            <li
              key={key}
              aria-current={isToday ? 'date' : undefined}
              className={`flex min-w-0 gap-3.5 rounded-[20px] border-2 px-3 py-3.5 min-[1080px]:flex-col ${isToday ? 'border-ink bg-white' : 'border-transparent bg-sand'}`}
            >
              <div className="flex w-11 shrink-0 flex-col min-[1080px]:w-auto min-[1080px]:flex-row min-[1080px]:items-baseline min-[1080px]:justify-between">
                <span className="text-lg font-extrabold leading-tight">{name}</span>
                <span className="whitespace-nowrap text-xs font-bold text-muted">{dm(key)}</span>
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                {rows.map((r) => (
                  <span key={r.name} className="flex min-w-0 items-start gap-2">
                    <span aria-hidden="true" className={`mt-1.5 h-3 w-3 shrink-0 rounded-full border ${r.done ? 'border-ink !bg-ink' : 'border-muted'}`} style={{ background: r.color }} />
                    <span className="flex min-w-0 flex-col text-xs">
                      <span className="font-extrabold">
                        {r.name}
                        {r.done && <span className="sr-only"> (đã xong)</span>}
                      </span>
                      {r.sub && <span className="text-muted">{r.sub}</span>}
                    </span>
                  </span>
                ))}
              </div>
            </li>
          )
        })}
      </ol>
      <p className="m-0 text-sm text-muted">Lỡ một buổi cũng không sao: bài đó tự dời sang buổi kế tiếp.</p>
    </Card>
  )
}

/* ───────── Đường đi ───────── */

interface Stop extends Station {
  date: string // Chủ nhật của tuần học xong
  passed: boolean
  week: number // tính từ tuần đầu, 1 = hết tuần đầu
}

const LINES: Slot[] = ['ja', 'r', 'en', 'zh']

/** Các mốc còn phía trước (tối đa 3 mỗi đường) và mốc đã qua có ghi ngày. */
export function planStops(plan: Plan): Stop[] {
  const first = mondayOf(plan.start < plan.today ? plan.start : plan.today)
  return LINES.flatMap((slot) => {
    const all = STATIONS.filter((s) => s.slot === slot).flatMap((s): Stop[] => {
      const on = plan.finish.get(s.last)
      if (!on) return []
      const monday = mondayOf(on)
      const passed = !(plan.at.get(on) ?? []).some((e) => e.item.id === s.last && !e.done)
      return [{ ...s, date: addDays(monday, 6), passed, week: weeksBetween(first, monday) + 1 }]
    })
    const ahead = all.filter((s) => !s.passed).slice(0, 3)
    return [...all.filter((s) => s.passed), ...ahead]
  })
}

/** "Xong N3 11/4" cho mỗi mục, hoặc "Tạm dừng" khi không có ngày học nào. */
export function planEnds(plan: Plan, stops: Stop[]): Record<Slot, string> {
  const of = (slot: Slot) => {
    const last = stops.filter((s) => s.slot === slot).pop()
    if (!plan.days[slot].some(Boolean)) return 'Tạm dừng'
    return last ? (last.passed ? 'Đã xong' : `${last.name} ${dm(last.date)}`) : 'Đã hết bài'
  }
  return { ja: of('ja'), r: of('r'), zh: of('zh'), en: of('en') }
}

export function PlanRoad({ plan, stops, onEdit }: { plan: Plan; stops: Stop[]; onEdit: () => void }) {
  const [picked, setPicked] = useState<string | null>(null)
  const first = mondayOf(plan.start < plan.today ? plan.start : plan.today)
  const nowWeek = weeksBetween(first, mondayOf(plan.today)) + (weekday(plan.today) + 0.5) / 7
  const total = Math.max(nowWeek + 4, ...stops.map((s) => s.week))
  const x = (w: number) => `${(w / total) * 100}%`
  const startWeek = weeksBetween(first, mondayOf(plan.start)) + weekday(plan.start) / 7
  const sel = stops.find((s) => s.id === picked) ?? stops.find((s) => !s.passed) ?? stops[0]
  const offs = plan.off.map((w) => ({ key: w, week: weeksBetween(first, w), name: w === TET_WEEK ? 'Tết' : 'Nghỉ' })).filter((o) => o.week >= 0 && o.week < total)
  const lines = LINES.map((slot) => {
    const mine = stops.filter((s) => s.slot === slot)
    return { slot, mine, end: Math.max(0, ...mine.map((s) => s.week)) }
  })

  const months: { name: string; at: string }[] = []
  const gap = total > 45 ? 3 : total > 27 ? 2 : 1
  const d0 = parseKey(first)
  for (let m = 1; m < 40; m += gap) {
    const d = new Date(d0.getFullYear(), d0.getMonth() + m, 1)
    const w = (d.getTime() - d0.getTime()) / 604_800_000
    if (w > total - 1) break
    months.push({ name: `Tháng ${d.getMonth() + 1}`, at: x(w) })
  }

  // đường dọc trên điện thoại và tablet
  const rows = [
    ...stops.map((s) => ({ key: s.id, week: s.week, stop: s, off: undefined })),
    ...offs.map((o) => ({ key: o.key, week: o.week + 1, stop: undefined, off: o })),
  ].sort((a, b) => a.week - b.week || (a.off ? 1 : 0) - (b.off ? 1 : 0))
  const lastRow = (slot: Slot) => rows.reduce((a, r, i) => (r.stop?.slot === slot ? i : a), -1)

  const dot = (s: Stop) => `border-4 border-ink rounded-full ${s.passed ? 'bg-ink' : s.id === sel?.id ? 'bg-sun' : 'bg-white'}`

  return (
    <Card className="flex flex-col gap-6 px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-3.5">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 text-xl font-extrabold">Đường đi của bạn</h2>
          <span className="text-sm text-muted">Bấm vào từng mốc để xem bạn sẽ học được gì.</span>
        </div>
        <button type="button" onClick={onEdit} className={editButton}>
          Chỉnh lộ trình
        </button>
      </div>

      {/* máy tính: đường ngang theo tuần */}
      <div className="relative hidden pt-9 min-[1080px]:block">
        <div aria-hidden="true" className="absolute bottom-0 left-[136px] right-[22px] top-0">
          {offs.map((o) => (
            <span key={o.key} className="absolute bottom-0 top-0 flex justify-center rounded-[18px] bg-sun pt-1 text-xs font-extrabold" style={{ left: x(o.week), width: x(1) }}>
              {o.name}
            </span>
          ))}
          <span className="absolute top-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-paper px-1 text-xs font-extrabold" style={{ left: x(nowWeek) }}>
            Hôm nay
          </span>
          <span className="absolute bottom-8 top-8 border-l-2 border-dashed border-ink" style={{ left: x(nowWeek) }} />
        </div>
        {lines.map((l) => (
          <div key={l.slot} className="flex items-start">
            <span className="w-[136px] shrink-0 pt-2 text-sm font-extrabold">{SLOT_NAME[l.slot]}</span>
            <div className="relative mr-[22px] h-[104px] flex-1">
              <span
                aria-hidden="true"
                className="absolute top-[15px] h-3.5 rounded-full"
                style={{ left: x(startWeek), width: x(Math.max(0, l.end - startWeek)), background: SLOT_COLOR[l.slot] }}
              />
              {nowWeek > startWeek && l.end > 0 && (
                <span aria-hidden="true" className="absolute top-[15px] h-3.5 rounded-full bg-ink" style={{ left: x(startWeek), width: x(Math.min(nowWeek, l.end) - startWeek) }} />
              )}
              {l.mine.map((s) => {
                const f = s.week / total
                const side = f > 0.92 ? 'items-end -translate-x-[calc(100%-22px)]' : f < 0.08 ? 'items-start -translate-x-[22px]' : 'items-center -translate-x-1/2'
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={s.id === sel?.id}
                    onClick={() => setPicked(s.id)}
                    className={`absolute top-0 flex flex-col gap-1.5 whitespace-nowrap ${side}`}
                    style={{ left: x(s.week) }}
                  >
                    <span className={`m-2 h-7 w-7 ${dot(s)}`} />
                    <span className={`rounded-2xl px-3 py-1 text-xs font-extrabold leading-snug ${s.id === sel?.id ? 'bg-ink text-white' : ''}`}>
                      <span className="block">{s.name}</span>
                      <span className="block">{dm(s.date)}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
        <div aria-hidden="true" className="relative ml-[136px] mr-[22px] h-7 border-t-2 border-line">
          {months.map((m) => (
            <span key={m.at} className="absolute top-1 whitespace-nowrap text-xs font-bold text-muted" style={{ left: m.at }}>
              {m.name}
            </span>
          ))}
        </div>
      </div>

      {/* điện thoại, tablet: đường dọc */}
      <ol className="m-0 list-none p-0 min-[1080px]:hidden">
        {rows.map((r, i) => (
          <li key={r.key} className="flex min-h-16 gap-3.5">
            <span aria-hidden="true" className="relative w-[84px] shrink-0 self-stretch">
              {LINES.map((slot, k) => {
                const e = lastRow(slot)
                return (
                  <span key={slot}>
                    {i <= e && <span className="absolute top-0 w-2.5" style={{ left: 8 + k * 22, height: i < e ? '100%' : 30, background: SLOT_COLOR[slot] }} />}
                    {r.stop?.slot === slot && <span className={`absolute top-[18px] h-[26px] w-[26px] ${dot(r.stop)}`} style={{ left: k * 22 }} />}
                  </span>
                )
              })}
            </span>
            {r.stop ? (
              <button
                type="button"
                aria-pressed={r.stop.id === sel?.id}
                onClick={() => setPicked(r.stop!.id)}
                className={`my-1.5 flex min-h-[52px] min-w-0 flex-1 items-center justify-between gap-2.5 rounded-[18px] px-3.5 py-1.5 text-left ${r.stop.id === sel?.id ? 'bg-ink text-white' : ''}`}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="font-extrabold leading-snug">{r.stop.name}</span>
                  <span className="text-xs">{SLOT_NAME[r.stop.slot]}</span>
                </span>
                <span className="text-sm font-extrabold">{dm(r.stop.date)}</span>
              </button>
            ) : (
              <span className="my-2 flex min-h-11 flex-1 items-center justify-between gap-2 rounded-[18px] bg-sun px-3.5 text-sm font-extrabold">
                <span>{r.off!.name === 'Tết' ? 'Nghỉ Tết' : 'Tuần nghỉ'}</span>
                <span>{weekRange(r.off!.key)}</span>
              </span>
            )}
          </li>
        ))}
      </ol>

      {sel && (
        <div className="flex flex-wrap gap-x-7 gap-y-3 rounded-[22px] border-2 border-line bg-white px-5 py-4.5">
          <div className="flex flex-[1_1_240px] flex-col gap-1">
            <span className="flex items-center gap-2 text-xs font-extrabold text-muted">
              <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full" style={{ background: SLOT_COLOR[sel.slot] }} />
              {SLOT_NAME[sel.slot]} · {sel.passed ? 'xong tuần' : 'dự kiến'} {dm(sel.date)}
            </span>
            <span className="text-lg font-extrabold">{sel.name}</span>
            <span className="text-sm text-muted">{sel.what}</span>
          </div>
          <p className="m-0 flex-[2_1_300px] self-center leading-relaxed">{sel.can}</p>
        </div>
      )}
    </Card>
  )
}

export const leftText = (tasks: Task[]) => minutesText(tasks.filter((t) => !t.done).reduce((a, t) => a + t.min, 0))
