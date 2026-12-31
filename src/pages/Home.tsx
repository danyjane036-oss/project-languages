import { Link } from 'react-router'
import { Mascot, Blob } from '../components/Mascot'
import { ArrowDot, Bar, Card, LANG_COLOR, PillLink } from '../components/ui'
import { Heatmap, HeatmapLegend } from '../components/Heatmap'
import { useCardMap, useDueCount, useSetting, useZhCurrentLesson, useStats } from '../lib/hooks'
import { PINYIN_LESSONS } from '../lib/pinyin-lessons'
import { lessonName, lessonView, zhFlagKey, zhLesson } from '../lib/zh'
import { zhProgress } from './zh/ZhOverview'
import { lessonProgress, useCurrentLesson, useLessonFlags } from '../lib/progress'
import { DAYS, WEEKS } from '../data/en/weeks'
import { currentWeek, daysDone } from '../lib/en'
import { todayKey } from '../lib/db'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const DAILY_GOAL = 30

export default function Home() {
  const stats = useStats()
  const due = useDueCount()
  const lesson = useCurrentLesson()
  const cards = useCardMap()
  const flags = useLessonFlags()
  const year = new Date().getFullYear()
  const zhCur = useZhCurrentLesson()
  const zhPinyinDone = PINYIN_LESSONS.filter((l) => flags?.get(`zhp:${l.n}`)?.grammarDone).length
  const zhExtra = useSetting<boolean>('zh.showExtra', true)
  const zhRaw = zhLesson(zhCur)
  const zhL = zhRaw && lessonView(zhRaw, zhExtra)
  const zhP = zhL && cards ? zhProgress(zhL, cards, flags?.get(zhFlagKey(zhCur))) : undefined
  const zhPct =
    zhPinyinDone < PINYIN_LESSONS.length
      ? (zhPinyinDone / PINYIN_LESSONS.length) * 100
      : zhP
        ? ((zhP.chars + zhP.words + zhP.grammar + zhP.writing) / 4) * 100
        : 0

  const enWeek = WEEKS[currentWeek(flags) - 1]
  const enDone = daysDone(flags, enWeek.n).length

  const dueJa = due?.filter((c) => c.lang === 'ja').length ?? 0
  const prog = lesson && cards ? lessonProgress(lesson, cards, flags?.get(`ja:${lesson.key}`)) : undefined
  const lessonPct = prog ? ((prog.kanji + prog.vocab + prog.grammar) / 3) * 100 : 0

  // tuần hiện tại (T2 → CN)
  const now = new Date()
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  const week = WEEKDAYS.map((n, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)
    const k = todayKey(d)
    const info = stats?.days.get(k)
    const langs = info ? [...info.langs] : []
    return {
      n,
      bg: langs.length > 1 ? LANG_COLOR.mix : langs.length ? LANG_COLOR[langs[0]] : '#F4F0EB',
      today: k === todayKey(),
    }
  })
  const yearDays = stats ? [...stats.days.keys()].filter((k) => k.startsWith(String(year))) : []
  const jaDays = yearDays.filter((k) => stats!.days.get(k)!.langs.has('ja')).length
  const enDays = yearDays.filter((k) => stats!.days.get(k)!.langs.has('en')).length

  return (
    <>
      <div className="flex flex-wrap gap-5">
        <Card className="relative flex min-w-0 flex-[999_1_560px] flex-wrap items-center gap-6 overflow-hidden px-8 py-10 sm:px-12">
          <div className="relative z-10 flex flex-[1_1_340px] flex-col gap-4">
            <span className="font-jp text-lg font-bold text-[#5C5751]">こんにちは、英花！</span>
            <h1 className="m-0 text-[44px] font-extrabold leading-[1.15] sm:text-[52px]">
              Hôm nay
              <br />
              mình học gì nhỉ?
            </h1>
            <p className="m-0 max-w-[440px] text-base leading-relaxed text-[#3E3A36]">
              {dueJa > 0 ? (
                <>
                  Bạn có <b>{dueJa} thẻ</b> cần ôn.{' '}
                </>
              ) : (
                <>Hôm nay chưa có thẻ nào đến hạn ôn. </>
              )}
              {lesson && (
                <>
                  Bài đang học: <b>{lesson.level} · Bài {lesson.number}</b>.
                </>
              )}{' '}
              Học thêm một chút để giữ chuỗi ngày nhé.
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <PillLink to={lesson ? `/ja/lesson/${lesson.level}/${lesson.number}` : '/ja'}>Tiếp tục học</PillLink>
              <Link to="/vocab?deck=due" className="rounded-full border-2 border-ink px-5 py-3 text-sm font-bold no-underline">
                Ôn thẻ ({dueJa})
              </Link>
            </div>
          </div>
          <div className="relative flex min-h-[300px] flex-[1_1_280px] justify-center">
            <svg width="330" height="300" viewBox="0 0 330 300" aria-hidden="true" className="absolute -bottom-8 -right-2">
              <path d="M60 170C40 90 130 40 210 60s120 90 100 170-130 80-190 60S80 250 60 170Z" fill="#FFE59A" />
            </svg>
            <Mascot className="relative" />
          </div>
        </Card>

        <div className="flex flex-[1_1_300px] flex-col gap-5">
          <Card className="flex flex-col gap-3.5 px-7 py-6">
            <span className="lbl">Chuỗi ngày học</span>
            <div className="flex items-baseline gap-2">
              <span className="text-[56px] font-extrabold leading-none">{stats?.streak ?? 0}</span>
              <span className="font-bold">ngày liên tiếp</span>
            </div>
            <div className="flex gap-2">
              {week.map((d) => (
                <div key={d.n} className="flex flex-1 flex-col items-center gap-1.5">
                  <span
                    className="h-[30px] w-[30px] rounded-full"
                    style={{ background: d.bg, border: d.today ? '2px dashed #111' : '2px solid transparent' }}
                  />
                  <span className="text-xs font-bold text-muted">{d.n}</span>
                </div>
              ))}
            </div>
            <span className="text-xs text-muted">Kỷ lục: {stats?.best ?? 0} ngày</span>
          </Card>
          <Card className="flex flex-col gap-3 !bg-sun px-7 py-6">
            <div className="flex items-center justify-between">
              <span className="lbl !text-[#3A352C]">Điểm hoa 花</span>
              <span className="text-xs font-bold">
                Cấp {stats?.level ?? 1} · {stats?.levelName}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[44px] font-extrabold leading-none">{(stats?.total ?? 0).toLocaleString('vi-VN')}</span>
              <span className="font-bold">điểm</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#FFF6D6]">
              <div className="h-full rounded-full bg-ink" style={{ width: `${stats?.levelPct ?? 0}%` }} />
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 text-2xs font-semibold">
              <span>+{stats?.today ?? 0} điểm hôm nay</span>
              <span>Còn {stats?.toNext ?? 200} điểm lên cấp</span>
            </div>
          </Card>
        </div>
      </div>

      <Card className="flex flex-col gap-5 px-8 py-7">
        <span className="lbl">Bài đang học</span>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
          <Link
            to={lesson ? `/ja/lesson/${lesson.level}/${lesson.number}` : '/ja'}
            className="flex items-start gap-4 rounded-[22px] border-[1.5px] border-line bg-white p-5 no-underline"
          >
            <Blob color={LANG_COLOR.ja} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-xs font-extrabold text-muted">日本語 · {lesson?.level}</span>
              <span className="text-lg font-extrabold">Bài {lesson?.number}</span>
              <span className="text-xs text-muted">{prog ? `${prog.done}/3 chặng hoàn thành` : '…'}</span>
              <div className="mt-1.5 flex items-center gap-2.5">
                <div className="flex-1">
                  <Bar pct={lessonPct} />
                </div>
                <span className="text-xs font-extrabold">{Math.round(lessonPct)}%</span>
              </div>
            </div>
          </Link>
          <Link to="/en" className="flex items-start gap-4 rounded-[22px] border-[1.5px] border-line bg-white p-5 no-underline">
            <Blob color={LANG_COLOR.en} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-xs font-extrabold text-muted">English · Week {enWeek.n}</span>
              <span className="text-lg font-extrabold">{enWeek.topic}</span>
              <span className="text-xs text-muted">
                {enDone}/{DAYS.length} ngày hoàn thành
              </span>
              <div className="mt-1.5 flex items-center gap-2.5">
                <div className="flex-1">
                  <Bar pct={(enDone / DAYS.length) * 100} color={LANG_COLOR.en} />
                </div>
                <span className="text-xs font-extrabold">{Math.round((enDone / DAYS.length) * 100)}%</span>
              </div>
            </div>
          </Link>
          <Link
            to={zhPinyinDone < PINYIN_LESSONS.length ? '/zh/pinyin' : `/zh/lesson/${zhCur}`}
            className="flex items-start gap-4 rounded-[22px] border-[1.5px] border-line bg-white p-5 no-underline"
          >
            <Blob color={LANG_COLOR.zh} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-xs font-extrabold text-muted">中文 · HSK {zhLesson(zhCur)?.level ?? 1}</span>
              <span className="text-lg font-extrabold">
                {zhPinyinDone < PINYIN_LESSONS.length ? `Phát âm · ${zhPinyinDone}/${PINYIN_LESSONS.length} bài` : lessonName(zhCur)}
              </span>
              <span className="text-xs text-muted">
                {zhPinyinDone < PINYIN_LESSONS.length ? 'Pinyin và thanh điệu trước' : zhLesson(zhCur)?.title}
              </span>
              <div className="mt-1.5 flex items-center gap-2.5">
                <div className="flex-1">
                  <Bar pct={zhPct} color={LANG_COLOR.zh} />
                </div>
                <span className="text-xs font-extrabold">{Math.round(zhPct)}%</span>
              </div>
            </div>
          </Link>
        </div>
      </Card>

      <Card className="flex flex-col gap-4 px-8 py-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="lbl">Nhật ký học năm {year}</span>
            <span className="text-xl font-extrabold">
              {yearDays.length} ngày có học · {jaDays} ngày tiếng Nhật · {enDays} ngày tiếng Anh
            </span>
          </div>
          <HeatmapLegend />
        </div>
        <Heatmap year={year} days={stats?.days ?? new Map()} />
      </Card>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
        <Card className="flex flex-col gap-2 px-7 py-6">
          <span className="lbl">Ôn tập hôm nay</span>
          {(
            [
              ['日本語', 'ja', 'từ vựng + kanji'],
              ['English', 'en', 'cụm từ đời sống'],
              ['中文', 'zh', 'từ vựng + chữ Hán'],
            ] as const
          ).map(([name, l, sub]) => (
            <div key={l} className="flex items-center gap-3.5 border-b border-[#ECE6DF] py-3">
              <span className="h-3 w-3 rounded-full" style={{ background: LANG_COLOR[l] }} />
              <span className="flex-1 font-bold">{name}</span>
              <span className="text-xs text-muted">{sub}</span>
              <span className="min-w-8 text-right text-lg font-extrabold">{due?.filter((c) => c.lang === l).length ?? 0}</span>
            </div>
          ))}
          <Link to="/vocab" className="mt-2 inline-flex items-center gap-2 self-start font-bold no-underline">
            Ôn ngay <ArrowDot small />
          </Link>
        </Card>
        <Card className="flex flex-col gap-3 px-7 py-6">
          <span className="lbl">Mục tiêu hôm nay</span>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-extrabold">{stats?.today ?? 0}</span>
            <span className="font-bold text-muted">/ {DAILY_GOAL} điểm</span>
          </div>
          <Bar pct={((stats?.today ?? 0) / DAILY_GOAL) * 100} color={LANG_COLOR.ja} />
          <span className="text-xs leading-relaxed text-muted">
            Cách tính điểm: +1 mỗi thẻ ôn, +5 mỗi ảnh bài viết tay, +3 mỗi câu luyện viết, +10 mỗi video nghe xong, +10 mỗi ngày học tiếng Anh xong.
          </span>
        </Card>
        <Link to="/account" className="card flex flex-col gap-3 !bg-mint px-7 py-6 no-underline transition-transform hover:-translate-y-0.5">
          <span className="lbl !text-[#24423A]">Phần thưởng</span>
          <span className="text-xl font-extrabold leading-snug">Dùng điểm hoa mua món ăn và vật phẩm của 4 nước</span>
          <span className="inline-flex items-center gap-2 text-sm font-bold text-[#24423A]">
            Vào cửa hàng <ArrowDot small />
          </span>
        </Link>
      </div>
    </>
  )
}
