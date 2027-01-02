import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Mascot } from '../components/Mascot'
import { ArrowDot, Bar, Card, LANG_COLOR } from '../components/ui'
import { Heatmap, HeatmapLegend } from '../components/Heatmap'
import { fullDate, leftText, planEnds, PlanRoad, planStops, PlanWeek, StartNote, TodayTasks, todayTasks } from '../components/Plan'
import { useDueCount, useStats } from '../lib/hooks'
import { useLessonFlags } from '../lib/progress'
import { DAYS } from '../data/en/weeks'
import { currentWeek, daysDone } from '../lib/en'
import { usePlan } from '../lib/plan'
import { themIssues } from '../lib/them'

const ROOMS = [
  { to: '/ja', name: '日本語', font: 'font-jp', color: LANG_COLOR.ja },
  { to: '/en', name: 'English', font: '', color: LANG_COLOR.en },
  { to: '/zh', name: '中文', font: 'font-zh', color: LANG_COLOR.zh },
]

export default function Home() {
  const stats = useStats()
  const due = useDueCount()
  const plan = usePlan()
  const flags = useLessonFlags()
  const [editing, setEditing] = useState(false)
  const weekRef = useRef<HTMLDivElement>(null)

  const year = new Date().getFullYear()
  const yearDays = stats ? [...stats.days.keys()].filter((k) => k.startsWith(String(year))) : []
  const daysOf = (l: 'ja' | 'en' | 'zh') => yearDays.filter((k) => stats!.days.get(k)!.langs.has(l)).length

  const dueOf = (l: 'ja' | 'en' | 'zh') => due?.filter((c) => c.lang === l).length ?? 0
  const tasks = plan && due ? todayTasks(plan, dueOf('ja'), dueOf('zh')) : undefined
  const done = tasks?.filter((t) => t.done).length ?? 0
  const allDone = !!tasks && done === tasks.length
  const stops = plan && planStops(plan)
  const ends = plan && stops && planEnds(plan, stops)
  const enWeek = currentWeek(flags)
  const roomNote = {
    '/ja': `${dueOf('ja')} thẻ cần ôn`,
    '/en': `Tuần ${enWeek}: ${daysDone(flags, enWeek).length}/${DAYS.length} ngày, ${dueOf('en')} cụm từ cần ôn`,
    '/zh': `${dueOf('zh')} thẻ cần ôn`,
  } as Record<string, string>

  const openEditor = () => {
    setEditing(true)
    weekRef.current?.scrollIntoView({ block: 'start' })
  }

  return (
    <>
      {themIssues.length > 0 && (
        <section aria-label="Bài tự thêm cần sửa" className="card flex flex-col gap-2 !bg-pink px-5 py-5 sm:px-8">
          <span className="text-lg font-extrabold">Bài tự thêm có {themIssues.length} chỗ cần sửa</span>
          <ul className="m-0 flex flex-col gap-1 pl-5 text-sm">
            {themIssues.slice(0, 8).map((x) => (
              <li key={`${x.file}-${x.line}-${x.text}`}>
                <b>
                  {x.file}
                  {x.line > 0 && `, dòng ${x.line}`}
                </b>
                : {x.text}.
              </li>
            ))}
          </ul>
          {themIssues.length > 8 && <span className="text-sm">Còn {themIssues.length - 8} chỗ nữa.</span>}
        </section>
      )}
      <div className="flex flex-wrap gap-5">
        <Card className="flex min-w-0 flex-[999_1_620px] flex-col gap-5.5 px-5 py-6 sm:px-8 sm:py-7">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-2">
              <span className="lbl">{plan && fullDate(plan.today)}</span>
              <h1 className="m-0 text-balance text-3xl font-extrabold leading-[1.15] md:text-[42px]">Hôm nay mình học gì nhỉ?</h1>
              <p className="m-0 text-[#3E3A36]">
                {!tasks ? '…' : allDone ? 'Bạn học xong hôm nay rồi. Nghỉ thôi!' : <>Còn <b>{leftText(tasks)}</b> nữa là xong hôm nay.</>}
              </p>
            </div>
            <div className="flex h-24 w-24 shrink-0 justify-center overflow-hidden rounded-full bg-sun pt-2.5 md:h-[150px] md:w-[150px] md:pt-4">
              <Mascot className="h-auto w-[78%] self-start" />
            </div>
          </div>
          {plan && <StartNote plan={plan} />}
          {plan && tasks && <TodayTasks plan={plan} tasks={tasks} />}
        </Card>

        <div className="grid flex-[1_1_300px] grid-cols-2 gap-5 min-[1080px]:grid-cols-1">
          <Card className="flex flex-col justify-center gap-3 px-4.5 py-5 sm:px-7">
            <span className="lbl">Mục tiêu hôm nay</span>
            <span className="text-3xl font-extrabold leading-none md:text-[42px]">
              {done}/{tasks?.length ?? 0} việc
            </span>
            <Bar pct={tasks ? (done / tasks.length) * 100 : 0} />
            <span className="text-sm text-muted">+{stats?.today ?? 0} điểm hoa hôm nay</span>
          </Card>
          <Card className="flex flex-col justify-center gap-3 px-4.5 py-5 sm:px-7">
            <span className="lbl">Chuỗi ngày học</span>
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-3xl font-extrabold leading-none md:text-[42px]">{stats?.streak ?? 0}</span>
              <span className="font-bold">ngày liên tiếp</span>
            </span>
            <span className="text-sm text-muted">Kỷ lục: {stats?.best ?? 0} ngày</span>
          </Card>
          <Link to="/account" className="card col-span-2 flex flex-col justify-center gap-3 !bg-sun px-4.5 py-5 no-underline transition-transform hover:-translate-y-0.5 sm:px-7 min-[1080px]:col-span-1">
            <span className="lbl !text-[#3A352C]">Điểm hoa 花</span>
            <span className="text-3xl font-extrabold leading-none md:text-[42px]">{(stats?.total ?? 0).toLocaleString('vi-VN')}</span>
            <span className="h-2.5 rounded-full bg-[#FFF6D6]">
              <span className="block h-full rounded-full bg-ink" style={{ width: `${stats?.levelPct ?? 0}%` }} />
            </span>
            <span className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
              Cấp {stats?.level ?? 1} · {stats?.levelName}
              <span>Vào cửa hàng →</span>
            </span>
          </Link>
        </div>
      </div>

      <div ref={weekRef} className="scroll-mt-4">
        {plan && ends && <PlanWeek plan={plan} ends={ends} editing={editing} setEditing={setEditing} />}
      </div>
      {plan && stops && <PlanRoad plan={plan} stops={stops} onEdit={openEditor} />}

      <nav aria-label="Phòng học" className="grid gap-3 md:grid-cols-3">
        {ROOMS.map((r) => (
          <Link key={r.to} to={r.to} className="flex min-w-0 items-center gap-3.5 rounded-[22px] px-5 py-4.5 no-underline transition-transform hover:-translate-y-0.5" style={{ background: r.color }}>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={`text-lg font-extrabold ${r.font}`}>{r.name}</span>
              <span className="text-sm text-[#3E3A36]">{roomNote[r.to]}</span>
            </span>
            <ArrowDot small />
          </Link>
        ))}
      </nav>

      <Card className="flex flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="lbl">Nhật ký học năm {year}</span>
            <span className="text-xl font-extrabold">
              {yearDays.length} ngày có học · {daysOf('ja')} ngày tiếng Nhật · {daysOf('en')} ngày tiếng Anh · {daysOf('zh')} ngày tiếng Trung
            </span>
          </div>
          <HeatmapLegend />
        </div>
        <Heatmap year={year} days={stats?.days ?? new Map()} />
        <span className="text-xs leading-relaxed text-muted">
          Cách tính điểm: +1 mỗi thẻ ôn, +5 mỗi ảnh bài viết tay, +3 mỗi câu luyện viết, +10 mỗi video nghe xong, +10 mỗi ngày học tiếng Anh xong.
        </span>
      </Card>
    </>
  )
}
