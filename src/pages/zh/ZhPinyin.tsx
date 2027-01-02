import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { BackLink, Bar, Card, LANG_COLOR, PillLink } from '../../components/ui'
import { Blob } from '../../components/Mascot'
import { db, logActivity } from '../../lib/db'
import { FINALS, INITIALS, PINYIN_LESSONS, fileSyl, spell, type PinyinLesson } from '../../lib/pinyin-lessons'
import { TONE_COLOR, TONE_NAME, hasSyllable, mark, playSyllable } from '../../lib/zh'
import { setLessonFlag, useLessonFlags } from '../../lib/progress'
import { RADICAL_LESSONS, RADICALS, radicalFlag, radicalPath } from '../../lib/radicals'

const TONES = [1, 2, 3, 4] as const

/** Nút một âm tiết: bấm để nghe theo thanh đang chọn. */
function SylButton({ base, tone, label, sub }: { base: string; tone: number; label?: string; sub?: string }) {
  const syl = `${fileSyl(base)}${tone}`
  const ok = hasSyllable(syl)
  return (
    <button
      disabled={!ok}
      onClick={() => playSyllable(syl)}
      className="flex min-w-[92px] flex-col items-center gap-0.5 rounded-[18px] border-2 border-line bg-white px-3 py-2.5 hover:border-ink disabled:opacity-40"
    >
      <span className="text-xl font-extrabold" style={{ color: TONE_COLOR[tone] }}>
        {label ?? mark(syl)}
      </span>
      {label && <span className="text-xs font-bold" style={{ color: TONE_COLOR[tone] }}>{mark(syl)}</span>}
      {sub && <span className="text-2xs text-muted">{sub}</span>}
    </button>
  )
}

function ToneTabs({ tone, setTone }: { tone: number; setTone: (t: number) => void }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-full bg-sand p-1">
      {TONES.map((t) => (
        <button
          key={t}
          onClick={() => setTone(t)}
          className={`rounded-full px-3 py-1.5 text-sm font-extrabold ${tone === t ? 'bg-white shadow-sm' : ''}`}
          style={{ color: TONE_COLOR[t] }}
        >
          {mark(`a${t}`)} · thanh {t}
        </button>
      ))}
    </div>
  )
}

export default function ZhPinyin() {
  const { n } = useParams()
  if (n) {
    const lesson = PINYIN_LESSONS.find((l) => l.n === Number(n))
    if (lesson) return <PinyinLessonView lesson={lesson} />
  }
  return <PinyinHome />
}

/** Trang chính của Giai đoạn 0: các bài phát âm, rồi các bài bộ thủ. */
function PinyinHome() {
  const flags = useLessonFlags()
  const sound = PINYIN_LESSONS.map((l) => ({ to: `/zh/pinyin/${l.n}`, n: l.n, title: l.title, short: l.short, done: !!flags?.get(`zhp:${l.n}`)?.grammarDone }))
  const radical = RADICAL_LESSONS.map((l) => ({
    to: `/zh/radicals/${l.n}`,
    n: l.n,
    title: l.title,
    short: l.items.map((r) => r.r).join(' '),
    done: !!flags?.get(radicalFlag(l.n))?.grammarDone,
  }))
  const all = [...sound, ...radical]
  const done = all.filter((l) => l.done).length
  return (
    <>
      <Card className="flex flex-wrap items-center gap-6 px-6 py-7 sm:px-8">
        <Blob color={LANG_COLOR.zh} size={72} />
        <div className="flex flex-[1_1_260px] flex-col gap-1">
          <BackLink to="/zh">中文</BackLink>
          <h1 className="m-0 text-3xl font-extrabold">Giai đoạn 0 · Phát âm và bộ thủ</h1>
          <span className="text-muted">
            {sound.length} bài phát âm với ghi âm giọng người bản xứ, và {radical.length} bài về {RADICALS.length} bộ thủ hay gặp trong chữ HSK 1–4.
          </span>
        </div>
        <div className="flex w-[220px] flex-col gap-1.5">
          <span className="text-sm font-extrabold">
            {done}/{all.length} bài đã xong
          </span>
          <Bar pct={(done / all.length) * 100} color={LANG_COLOR.zh} />
        </div>
      </Card>
      <LessonGrid title="Phát âm" items={sound} />
      <div className="flex flex-wrap gap-3">
        <PillLink to="/zh/practice">Luyện nghe thanh điệu &amp; âm</PillLink>
      </div>
      <PinyinChart />
      <LessonGrid title="Bộ thủ" items={radical} zh />
      <Card className="flex flex-col gap-4 px-5 py-6 sm:px-7">
        <div className="flex flex-col">
          <span className="lbl">Bảng {RADICALS.length} bộ thủ</span>
          <span className="text-sm text-muted">Bấm vào một bộ để xem cách nhớ và chữ ví dụ.</span>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
          {RADICALS.map((r) => (
            <Link key={r.id} to={radicalPath(r)} className="flex flex-col items-center gap-0.5 rounded-2xl border-2 border-line bg-white px-2 py-2.5 text-center no-underline hover:border-ink">
              <span className="font-zh text-2xl font-bold">{r.r}</span>
              <span className="text-xs font-extrabold">{r.hv}</span>
              <span className="text-2xs text-muted">{r.mean}</span>
            </Link>
          ))}
        </div>
      </Card>
    </>
  )
}

function LessonGrid({ title, items, zh }: { title: string; items: { to: string; n: number; title: string; short: string; done: boolean }[]; zh?: boolean }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="m-0 px-2 text-xl font-extrabold">{title}</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-4">
        {items.map((l) => (
          <Link key={l.to} to={l.to} className={`card flex flex-col gap-2 px-6 py-5 no-underline ${l.done ? '!bg-mint' : ''}`}>
            <span className="text-xs font-extrabold text-muted">BÀI {l.n}</span>
            <span className="text-lg font-extrabold">{l.title}</span>
            <span className={zh ? 'font-zh text-lg font-bold' : 'text-sm text-muted'}>{l.short}</span>
            <span className="mt-auto pt-1 text-xs font-extrabold">{l.done ? '✓ Đã xong' : 'Chưa học'}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

function PinyinChart() {
  const [tone, setTone] = useState(1)
  const [open, setOpen] = useState(false)
  return (
    <Card className="flex flex-col gap-4 px-7 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="lbl">Bảng pinyin đầy đủ</span>
          <span className="text-sm text-muted">Bấm vào ô để nghe. Chọn thanh ở bên phải. Ô trống là tổ hợp không có trong tiếng Phổ thông.</span>
        </div>
        <div className="flex items-center gap-2">
          <ToneTabs tone={tone} setTone={setTone} />
          <button onClick={() => setOpen((o) => !o)} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-white">
            {open ? 'Thu gọn' : 'Mở bảng'}
          </button>
        </div>
      </div>
      {open && (
        <div className="max-h-[640px] overflow-auto rounded-2xl border-2 border-line">
          <table className="border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-sand">
              <tr>
                <th className="sticky left-0 bg-sand px-2 py-1.5" />
                {FINALS.map((f) => (
                  <th key={f} className="px-2 py-1.5 font-extrabold">
                    {f}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {INITIALS.map((ini) => (
                <tr key={ini || '∅'} className="border-t border-line">
                  <th className="sticky left-0 bg-sand px-3 py-1 font-extrabold">{ini || '∅'}</th>
                  {FINALS.map((f) => {
                    const w = spell(ini, f)
                    const syl = `${fileSyl(w)}${tone}`
                    const has = hasSyllable(syl) || hasSyllable(`${fileSyl(w)}1`) || hasSyllable(`${fileSyl(w)}2`) || hasSyllable(`${fileSyl(w)}3`) || hasSyllable(`${fileSyl(w)}4`)
                    return (
                      <td key={f} className="px-0.5 py-0.5 text-center">
                        {has && (
                          <button
                            disabled={!hasSyllable(syl)}
                            onClick={() => playSyllable(syl)}
                            className="w-full rounded-lg px-1.5 py-1 font-bold hover:bg-sun disabled:opacity-30"
                            style={{ color: TONE_COLOR[tone] }}
                          >
                            {mark(`${w}${tone}`)}
                          </button>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function PinyinLessonView({ lesson }: { lesson: PinyinLesson }) {
  const [tone, setTone] = useState(1)
  const flags = useLessonFlags()
  const done = !!flags?.get(`zhp:${lesson.n}`)?.grammarDone
  const next = PINYIN_LESSONS.find((l) => l.n === lesson.n + 1)
  return (
    <>
      <Card className="flex flex-col gap-4 px-8 py-7">
        <div className="flex items-center justify-between">
          <BackLink to="/zh/pinyin">Giai đoạn 0</BackLink>
          {next && (
            <Link to={`/zh/pinyin/${next.n}`} className="text-sm font-bold no-underline">
              Bài {next.n}: {next.title} →
            </Link>
          )}
        </div>
        <h1 className="m-0 text-3xl font-extrabold">
          Bài {lesson.n} · {lesson.title}
        </h1>
        <ul className="m-0 flex max-w-[820px] flex-col gap-2 pl-5 leading-relaxed">
          {lesson.intro.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Card>
      <Card className="flex flex-col gap-5 px-8 py-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="lbl">Nghe mẫu</span>
          <ToneTabs tone={tone} setTone={setTone} />
        </div>
        {lesson.n === 1 && (
          <div className="flex flex-wrap gap-3">
            {TONES.map((t) => (
              <SylButton key={t} base="ma" tone={t} sub={TONE_NAME[t]} />
            ))}
          </div>
        )}
        {lesson.groups.map((g) => (
          <div key={g.title} className="flex flex-col gap-2">
            <span className="font-extrabold">{g.title}</span>
            {g.note && <span className="text-sm text-muted">{g.note}</span>}
            <div className="flex flex-wrap gap-2">
              {g.items.map(([label, base, desc]) => (
                <SylButton key={label} base={base} tone={tone} label={label} sub={desc} />
              ))}
            </div>
          </div>
        ))}
      </Card>
      <Card className="flex flex-col gap-4 px-8 py-7">
        <span className="lbl">Luyện nghe</span>
        <ListenDrill key={lesson.n} lesson={lesson} />
      </Card>
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={async () => {
            await setLessonFlag(`zhp:${lesson.n}`, { grammarDone: !done })
            if (!done) await logActivity('zh', 'lesson', 1, 10)
          }}
          className={`rounded-full px-6 py-3 font-extrabold ${done ? 'bg-mint' : 'bg-ink text-white'}`}
        >
          {done ? '✓ Đã xong bài này' : 'Đánh dấu đã học xong (+10)'}
        </button>
        {next ? <PillLink to={`/zh/pinyin/${next.n}`}>Bài tiếp</PillLink> : <PillLink to="/zh/radicals/1">Sang bộ thủ</PillLink>}
      </div>
    </>
  )
}

/* ───────── Bài luyện nghe ───────── */

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

interface Q {
  answer: string // âm tiết có số
  options: string[]
  ask: 'tone' | 'syl'
}

function makeQ(drill: PinyinLesson['drill']): Q | null {
  for (let tries = 0; tries < 50; tries++) {
    if (drill.kind === 'tone' && drill.bases) {
      const base = fileSyl(pick(drill.bases))
      const t = 1 + Math.floor(Math.random() * 4)
      if (!hasSyllable(base + t)) continue
      return { answer: base + t, options: [1, 2, 3, 4].map((x) => base + x), ask: 'tone' }
    }
    if (drill.groups) {
      const g = pick(drill.groups).map(fileSyl)
      const t = 1 + Math.floor(Math.random() * 4)
      if (!g.every((s) => hasSyllable(s + t))) continue
      const ans = pick(g) + t
      return { answer: ans, options: g.map((s) => s + t), ask: 'syl' }
    }
  }
  return null
}

export function ListenDrill({ lesson, mixed }: { lesson?: PinyinLesson; mixed?: PinyinLesson['drill'][] }) {
  const pool = useMemo(() => (mixed ?? (lesson ? [lesson.drill] : [])), [lesson, mixed])
  const [q, setQ] = useState<Q | null>(() => makeQ(pick(pool)))
  const [picked, setPicked] = useState<string | null>(null)
  const [score, setScore] = useState({ ok: 0, total: 0 })
  const best = useLiveQuery(async () => (await db.settings.get('zh.drillBest'))?.value as number | undefined, [])

  if (!q) return <span className="text-muted">Không tạo được câu hỏi.</span>
  const next = () => {
    const nq = makeQ(pick(pool))
    setQ(nq)
    setPicked(null)
    if (nq) setTimeout(() => playSyllable(nq.answer), 150)
  }
  const choose = async (o: string) => {
    if (picked) return
    setPicked(o)
    const ok = o === q.answer
    const s = { ok: score.ok + (ok ? 1 : 0), total: score.total + 1 }
    setScore(s)
    if (s.total % 10 === 0) {
      await logActivity('zh', 'listening', 10, s.ok >= 8 ? 5 : 2)
      if (!best || s.ok > best) await db.settings.put({ key: 'zh.drillBest', value: s.ok })
    }
  }

  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="flex gap-4 text-sm font-extrabold">
        <span>
          Đúng {score.ok}/{score.total}
        </span>
        <span className="text-muted">(cứ 10 câu được cộng điểm)</span>
      </div>
      <button
        onClick={() => playSyllable(q.answer)}
        className="flex h-24 w-24 items-center justify-center rounded-full bg-mint text-4xl"
        aria-label="Nghe lại"
      >
        🔊
      </button>
      <span className="text-sm font-bold text-muted">{q.ask === 'tone' ? 'Bạn nghe thấy thanh mấy?' : 'Bạn nghe thấy âm nào?'}</span>
      <div className="flex flex-wrap justify-center gap-2">
        {q.options.map((o) => {
          const state = picked ? (o === q.answer ? 'border-[#3FA37E] bg-[#E6F6EF]' : o === picked ? 'border-[#E05A6F] bg-[#FDECEF]' : 'border-line opacity-60') : 'border-line hover:border-ink'
          return (
            <button key={o} onClick={() => choose(o)} className={`min-w-[110px] rounded-[18px] border-2 bg-white px-4 py-3 text-xl font-extrabold ${state}`}>
              <span style={{ color: TONE_COLOR[Number(o.slice(-1))] }}>{mark(o)}</span>
            </button>
          )
        })}
      </div>
      {picked && (
        <div className="flex items-center gap-3">
          {picked !== q.answer && (
            <button onClick={() => playSyllable(picked)} className="rounded-full bg-sand px-4 py-2 text-sm font-bold">
              Nghe âm bạn chọn ({mark(picked)})
            </button>
          )}
          <button onClick={next} className="rounded-full bg-ink px-5 py-2.5 font-bold text-white">
            Câu tiếp →
          </button>
        </div>
      )}
    </div>
  )
}

export function ZhPractice() {
  const [which, setWhich] = useState<'tone' | 'syl' | 'all'>('all')
  const pool = useMemo(() => {
    const ds = PINYIN_LESSONS.map((l) => l.drill)
    return which === 'all' ? ds : ds.filter((d) => (which === 'tone' ? d.kind === 'tone' : d.kind === 'choose'))
  }, [which])
  return (
    <>
      <Card className="flex flex-wrap items-center justify-between gap-4 px-8 py-6">
        <div className="flex flex-col gap-1">
          <BackLink to="/zh/pinyin">Phát âm</BackLink>
          <h1 className="m-0 text-3xl font-extrabold">Luyện nghe phát âm</h1>
        </div>
        <div className="flex rounded-full bg-sand p-1">
          {(
            [
              ['all', 'Trộn tất cả'],
              ['tone', 'Chỉ thanh điệu'],
              ['syl', 'Chỉ phân biệt âm'],
            ] as const
          ).map(([k, n]) => (
            <button key={k} onClick={() => setWhich(k)} className={`rounded-full px-4 py-2 text-sm font-bold ${which === k ? 'bg-ink text-white' : ''}`}>
              {n}
            </button>
          ))}
        </div>
      </Card>
      <Card className="px-8 py-8">
        <ListenDrill key={which} mixed={pool} />
      </Card>
    </>
  )
}
