import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { BackLink, Card, PillLink } from '../../components/ui'
import { PlayButton } from '../../components/zh'
import { logActivity } from '../../lib/db'
import { setLessonFlag, useLessonFlags } from '../../lib/progress'
import { makeRadicalQ, RADICAL_LESSONS, RADICAL_PAIRS, RADICALS, radicalFlag, type Radical, type RadicalPair, type RadicalQ } from '../../lib/radicals'
import { hanzi } from '../../lib/zh'

/* ───────── Chữ Hán có phần bộ thủ tô đỏ ───────── */

interface Strokes {
  strokes: string[]
  radStrokes?: number[]
}
/** Chữ mà file nét chưa ghi nét nào thuộc bộ thủ. */
const MARKS: Record<string, number[]> = { 聚: [0, 1, 2, 3, 4, 5], 尽: [0, 1, 2], 够: [5, 6, 7, 8, 9, 10], 师: [3, 4, 5] }
const cache = new Map<string, Promise<Strokes | null>>()
function loadStrokes(ch: string) {
  let p = cache.get(ch)
  if (!p) {
    p = fetch(`/zh/strokes/${encodeURIComponent(ch)}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<Strokes>) : null))
      .catch(() => null)
    cache.set(ch, p)
  }
  return p
}

function RadicalChar({ ch, mark = true, className }: { ch: string; mark?: boolean; className: string }) {
  const [data, setData] = useState<{ ch: string; d: Strokes | null }>()
  useEffect(() => {
    let live = true
    void loadStrokes(ch).then((d) => live && setData({ ch, d }))
    return () => {
      live = false
    }
  }, [ch])
  const d = data?.ch === ch ? data.d : undefined
  if (d === undefined) return <span className={`block ${className}`} />
  if (!d)
    return (
      <span className={`flex items-center justify-center font-zh text-5xl font-bold ${className}`}>{ch}</span>
    )
  const marks = d.radStrokes ?? MARKS[ch] ?? []
  return (
    <svg viewBox="0 0 1024 1024" role="img" aria-label={ch} className={className}>
      <g transform="translate(0, 900) scale(1, -1)">
        {d.strokes.map((s, i) => (
          <path key={i} d={s} fill={mark && marks.includes(i) ? '#D9455F' : '#111'} />
        ))}
      </g>
    </svg>
  )
}

/* ───────── Trang một bài ───────── */

export default function ZhRadicals() {
  const { n } = useParams()
  const { hash } = useLocation()
  const flags = useLessonFlags()
  const lesson = RADICAL_LESSONS.find((l) => l.n === Number(n))
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' })
  }, [hash, n])
  if (!lesson)
    return (
      <Card className="flex flex-col items-start gap-4 px-8 py-10">
        <BackLink to="/zh/pinyin">Giai đoạn 0</BackLink>
        <h1 className="m-0 text-3xl font-extrabold">Không có bài này</h1>
      </Card>
    )
  const done = !!flags?.get(radicalFlag(lesson.n))?.grammarDone
  const next = RADICAL_LESSONS.find((l) => l.n === lesson.n + 1)
  const isLast = !next
  return (
    <>
      <Card className="flex flex-col gap-4 px-6 py-7 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackLink to="/zh/pinyin">Giai đoạn 0</BackLink>
          {next && (
            <Link to={`/zh/radicals/${next.n}`} className="text-sm font-bold no-underline">
              Bài {next.n}: {next.title} →
            </Link>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <span className="lbl">Bộ thủ · Bài {lesson.n}</span>
          <h1 className="m-0 text-3xl font-extrabold">{lesson.title}</h1>
          <span className="text-muted">{lesson.short}.</span>
        </div>
        {lesson.n === 1 && (
          <ul className="m-0 flex max-w-[820px] flex-col gap-2 pl-5 leading-relaxed">
            <li>
              Bộ thủ là phần cho biết chữ nói về <b>chuyện gì</b>. Thấy <span className="font-zh font-bold">氵</span> là đoán được chữ liên quan đến nước.
            </li>
            <li>Phần còn lại của chữ thường gợi cách đọc, nên học bộ thủ giúp nhớ cả nghĩa lẫn âm.</li>
            <li>Bạn đã quen kanji nên phần lớn bộ ở đây không mới. Bộ nào giản thể viết khác kanji thì có nhãn hồng.</li>
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          {lesson.items.map((r) => (
            <a key={r.id} href={`#${r.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-line bg-white px-4 py-1.5 text-sm font-bold no-underline hover:border-ink">
              <span className="font-zh text-lg">{r.r}</span> {r.hv}
            </a>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,480px),1fr))] items-start gap-5">
        {lesson.items.map((r) => (
          <RadicalCard key={r.id} r={r} />
        ))}
      </div>

      {isLast && <Pairs pairs={RADICAL_PAIRS} />}

      <Card className="flex flex-col gap-4 px-6 py-7 sm:px-8">
        <div className="flex flex-col">
          <span className="lbl">Luyện tập</span>
          {isLast && <span className="text-sm text-muted">Bài cuối hỏi lại cả {RADICALS.length} bộ.</span>}
        </div>
        <RadicalDrill key={lesson.n} items={isLast ? RADICALS : lesson.items} />
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={async () => {
            await setLessonFlag(radicalFlag(lesson.n), { grammarDone: !done })
            if (!done) await logActivity('zh', 'lesson', 1, 10)
          }}
          className={`rounded-full px-6 py-3 font-extrabold ${done ? 'bg-mint' : 'bg-ink text-white'}`}
        >
          {done ? '✓ Đã xong bài này' : 'Đánh dấu đã học xong (+10)'}
        </button>
        {next ? <PillLink to={`/zh/radicals/${next.n}`}>Bài tiếp</PillLink> : <PillLink to="/zh/lesson/1">Vào HSK 1</PillLink>}
      </div>
    </>
  )
}

const SHOWN = 6

function RadicalCard({ r }: { r: Radical }) {
  const [all, setAll] = useState(false)
  const chars = [...r.chars]
  const rest = chars.slice(SHOWN)
  return (
    <section id={r.id} className="card flex scroll-mt-4 flex-col gap-4 px-5 py-6 sm:px-7">
      <div className="flex items-start gap-4">
        <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[22px] bg-mint font-zh text-6xl font-bold">{r.r}</span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="m-0 text-xl font-extrabold">
            {r.hv} · {r.mean}
          </h2>
          <span className="flex flex-wrap items-center gap-2 text-sm">
            <PlayButton text={r.name} label={`Nghe tên bộ ${r.hv} (giọng máy)`} />
            <span className="font-zh font-bold">{r.name}</span>
            <span className="text-muted">{r.py}</span>
          </span>
          <span className="text-sm text-muted">Vị trí: {r.pos}</span>
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            {r.full && r.full !== r.ja && (
              <span className="rounded-full bg-sand px-3 py-1">
                Dạng khác: <span className="font-zh">{r.full}</span>
              </span>
            )}
            {r.ja && (
              <span className="rounded-full bg-pink px-3 py-1">
                Kanji viết <span className="font-jp">{r.ja}</span>
              </span>
            )}
          </div>
        </div>
      </div>
      <p className="m-0 rounded-2xl bg-sand px-4 py-3 leading-relaxed">{r.hint}</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {chars.slice(0, SHOWN).map((c) => (
          <Link key={c} to={`/zh/hanzi/${encodeURIComponent(c)}`} className="flex flex-col items-center rounded-2xl border-2 border-line bg-white px-1 py-2 text-center no-underline hover:border-ink">
            <RadicalChar ch={c} className="h-14 w-14" />
            <span className="text-sm font-bold">{hanzi[c]?.pinyin}</span>
            <span className="text-2xs font-bold text-muted">{hanzi[c]?.hanviet}</span>
          </Link>
        ))}
      </div>
      {rest.length > 0 &&
        (all ? (
          <div className="flex flex-wrap gap-2">
            {rest.map((c) => (
              <Link key={c} to={`/zh/hanzi/${encodeURIComponent(c)}`} aria-label={`${c} ${hanzi[c]?.pinyin}`} className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-line bg-white font-zh text-2xl font-bold no-underline hover:border-ink">
                {c}
              </Link>
            ))}
          </div>
        ) : (
          <button onClick={() => setAll(true)} className="min-h-11 self-start rounded-full border-2 border-line bg-white px-4 py-2 text-sm font-bold hover:border-ink">
            Xem cả {chars.length} chữ HSK 1–4
          </button>
        ))}
    </section>
  )
}

function Pairs({ pairs }: { pairs: RadicalPair[] }) {
  const side = ([r, mean, ch]: string[]) => (
    <span className="flex flex-1 items-center gap-2 rounded-2xl bg-sand px-3 py-2">
      <span className="font-zh text-3xl font-bold">{r}</span>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-extrabold">{mean}</span>
        <span className="font-zh text-lg font-bold">{ch}</span>
      </span>
    </span>
  )
  return (
    <Card className="flex flex-col gap-4 px-5 py-6 sm:px-8">
      <span className="lbl">Các cặp dễ nhầm</span>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,400px),1fr))] gap-3">
        {pairs.map((p) => (
          <div key={p.a[0] + p.b[0]} className="flex flex-col gap-2 rounded-[22px] border-2 border-line bg-white p-3">
            <div className="flex gap-2">
              {side(p.a)}
              {side(p.b)}
            </div>
            <span className="px-1 text-sm">{p.tip}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

/* ───────── Bài luyện ───────── */

function RadicalDrill({ items }: { items: Radical[] }) {
  const [q, setQ] = useState<RadicalQ>(() => makeRadicalQ(items))
  const [picked, setPicked] = useState<string | null>(null)
  const [score, setScore] = useState({ ok: 0, total: 0 })
  const choose = async (r: Radical) => {
    if (picked) return
    setPicked(r.id)
    const s = { ok: score.ok + (r.id === q.answer.id ? 1 : 0), total: score.total + 1 }
    setScore(s)
    if (s.total % 10 === 0) await logActivity('zh', 'review', 10, 5)
  }
  const a = q.answer
  return (
    <div className="flex flex-col items-center gap-4 py-2">
      <div className="flex flex-wrap justify-center gap-x-4 text-sm font-extrabold">
        <span>
          Đúng {score.ok}/{score.total}
        </span>
        <span className="text-muted">(cứ 10 câu được cộng điểm)</span>
      </div>
      <div className="flex h-32 w-32 items-center justify-center rounded-[22px] bg-mint">
        {q.char ? <RadicalChar ch={q.char} mark={!!picked} className="h-24 w-24" /> : <span className="font-zh text-6xl font-bold">{a.r}</span>}
      </div>
      <span className="text-sm font-bold text-muted">{q.kind === 'char' ? 'Chữ này có bộ nào?' : 'Bộ này chỉ điều gì?'}</span>
      <div className="grid w-full max-w-[560px] grid-cols-2 gap-2">
        {q.options.map((o) => {
          const state = picked ? (o.id === a.id ? 'border-[#3FA37E] bg-[#E6F6EF]' : o.id === picked ? 'border-[#E05A6F] bg-[#FDECEF]' : 'border-line bg-white opacity-60') : 'border-line bg-white hover:border-ink'
          return (
            <button key={o.id} onClick={() => void choose(o)} className={`flex min-h-16 flex-col items-center justify-center rounded-[18px] border-2 px-3 py-2 ${state}`}>
              {q.kind === 'char' ? (
                <>
                  <span className="font-zh text-2xl font-bold">{o.r}</span>
                  <span className="text-xs font-bold">{o.hv}</span>
                </>
              ) : (
                <span className="font-extrabold">{o.mean}</span>
              )}
            </button>
          )
        })}
      </div>
      {picked && (
        <div className="flex flex-col items-center gap-3 text-center">
          <span role="status" className="font-bold">
            {q.char && (
              <>
                <span className="font-zh">{q.char}</span> ({hanzi[q.char]?.hanviet}) có{' '}
              </>
            )}
            bộ {a.hv} <span className="font-zh">{a.r}</span>: {a.mean}
          </span>
          <button
            onClick={() => {
              setQ(makeRadicalQ(items, q))
              setPicked(null)
            }}
            className="rounded-full bg-ink px-5 py-2.5 font-bold text-white"
          >
            Câu tiếp →
          </button>
        </div>
      )}
    </div>
  )
}
