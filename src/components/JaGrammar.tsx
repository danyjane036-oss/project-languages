import { useMemo, useState } from 'react'
import { Card, Ruby, SpeakButton } from './ui'
import { db, logActivity, setSetting, type WritingAttempt } from '../lib/db'
import { useKnownKanji, useSetting } from '../lib/hooks'
import { grammarOf, type Drill, type GrammarPoint } from '../lib/grammar'
import { review } from '../lib/srs'
import { READING_LINKS } from '../lib/links'

type Furi = 'all' | 'smart' | 'none'
type Sub = 'points' | 'reading' | 'drills'

/** Tab "Ngữ pháp + Đọc hiểu" của một bài tiếng Nhật. */
export function JaGrammarTab({ lessonKey, done, onToggle }: { lessonKey: string; done: boolean; onToggle: (v: boolean) => void }) {
  const L = grammarOf(lessonKey)
  const [sub, setSub] = useState<Sub>('points')
  const furi = useSetting<Furi>('ja.furigana', 'smart')
  const known = useKnownKanji()

  if (!L)
    return (
      <Card className="flex flex-col gap-3 px-8 py-7">
        <span className="lbl">Ngữ pháp</span>
        <p className="m-0 text-muted">Bài này chưa có phần ngữ pháp soạn sẵn.</p>
        <DoneToggle done={done} onToggle={onToggle} />
      </Card>
    )

  const SUBS: { id: Sub; name: string; n: number }[] = [
    { id: 'points', name: 'Ngữ pháp', n: L.points.length },
    { id: 'reading', name: 'Bài đọc', n: L.reading ? 1 : 0 },
    { id: 'drills', name: 'Luyện tập', n: L.drills.length },
  ]

  return (
    <>
      <Card className="flex flex-wrap items-center justify-between gap-4 px-8 py-5">
        <div className="flex flex-col gap-0.5">
          <span className="lbl">{L.title}</span>
          <span className="text-sm text-muted">{L.intro}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-full bg-sand p-1" role="tablist">
            {SUBS.map((s) => (
              <button
                key={s.id}
                role="tab"
                aria-selected={sub === s.id}
                onClick={() => setSub(s.id)}
                className={`rounded-full px-4 py-2 text-sm font-bold ${sub === s.id ? 'bg-ink text-white' : ''}`}
              >
                {s.name} <span className="opacity-60">{s.n}</span>
              </button>
            ))}
          </div>
          <select
            value={furi}
            onChange={(e) => setSetting('ja.furigana', e.target.value)}
            className="rounded-full border-2 border-line bg-white px-3 py-2 text-sm font-bold"
            aria-label="Furigana"
          >
            <option value="smart">Furigana: ẩn chữ đã học</option>
            <option value="all">Furigana: hiện hết</option>
            <option value="none">Furigana: ẩn hết</option>
          </select>
        </div>
      </Card>

      {sub === 'points' && (
        <>
          {L.points.map((p, i) => (
            <PointCard key={p.id} p={p} index={i + 1} furi={furi} known={known} />
          ))}
          <Card className="flex flex-wrap items-center justify-between gap-4 px-8 py-5">
            <span className="text-sm text-muted">Học xong phần ngữ pháp thì sang Bài đọc và Luyện tập.</span>
            <button onClick={() => setSub('reading')} className="rounded-full bg-ink px-5 py-3 text-sm font-extrabold text-white">
              Sang bài đọc →
            </button>
          </Card>
        </>
      )}
      {sub === 'reading' && L.reading && <ReadingCard r={L.reading} furi={furi} known={known} onNext={() => setSub('drills')} />}
      {sub === 'drills' && (
        <>
          <DrillSet drills={L.drills} furi={furi} known={known} lessonKey={lessonKey} />
          <Card className="flex flex-wrap items-center justify-between gap-4 px-8 py-5">
            <DoneToggle done={done} onToggle={onToggle} />
            <span className="flex flex-wrap gap-2 text-sm">
              <span className="font-bold text-muted">Đọc thêm:</span>
              {READING_LINKS.slice(0, 3).map((r) => (
                <a key={r.url} href={r.url} target="_blank" rel="noreferrer" className="font-bold">
                  {r.name} ↗
                </a>
              ))}
            </span>
          </Card>
        </>
      )}
    </>
  )
}

function DoneToggle({ done, onToggle }: { done: boolean; onToggle: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onToggle(!done)}
      className={`inline-flex items-center gap-2 self-start rounded-full px-5 py-3 text-sm font-extrabold ${done ? 'bg-mint' : 'border-2 border-ink'}`}
    >
      <span className={`flex h-5 w-5 items-center justify-center rounded-full ${done ? 'bg-ink text-white' : 'border-2 border-ink'}`}>{done ? '✓' : ''}</span>
      Đã xong ngữ pháp + đọc hiểu (+10 điểm)
    </button>
  )
}

/* ───────── Một điểm ngữ pháp ───────── */

function PointCard({ p, index, furi, known }: { p: GrammarPoint; index: number; furi: Furi; known?: Set<string> }) {
  return (
    <Card className="flex flex-col gap-4 px-8 py-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-extrabold text-muted">NGỮ PHÁP {index}</span>
          <h3 className="m-0 font-jp text-2xl font-bold">{p.pattern}</h3>
          <span className="text-lg font-extrabold">→ {p.meaning}</span>
        </div>
        {p.dm && <span className="rounded-full bg-sand px-3 py-1 text-xs font-bold text-muted">{p.dm}</span>}
      </div>
      {p.form && (
        <div className="rounded-2xl border-2 border-dashed border-line px-4 py-3 font-jp text-lg">
          <span className="mr-2 font-sans text-xs font-extrabold text-muted">CẤU TRÚC</span>
          {p.form}
        </div>
      )}
      {p.explain.length > 0 && (
        <ul className="m-0 flex flex-col gap-1.5 pl-5 leading-relaxed">
          {p.explain.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      {p.notes.map((n) => (
        <div key={n} className="rounded-2xl bg-sun/60 px-4 py-2.5 text-sm leading-relaxed">
          <b>Lưu ý:</b> {n}
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-extrabold text-muted">VÍ DỤ</span>
        {p.examples.map((e) => (
          <div key={e.ja} className="flex items-start gap-3 rounded-2xl bg-paper px-4 py-3">
            <SpeakButton text={e.ja} />
            <div className="flex flex-col">
              <span className="text-xl leading-[2.1]">
                <Ruby text={e.ja} mode={furi} known={known} />
              </span>
              <span className="text-sm text-muted">{e.vi}</span>
            </div>
          </div>
        ))}
      </div>
      {p.make.map((m, k) => (
        <MakeSentence key={k} id={`${p.id}-s${k + 1}`} m={m} furi={furi} known={known} />
      ))}
    </Card>
  )
}

const GRADES: { g: WritingAttempt['grade']; name: string; bg: string; srs: 'good' | 'hard' | 'again' }[] = [
  { g: 'ok', name: 'Đúng', bg: '#B7E1D1', srs: 'good' },
  { g: 'mid', name: 'Gần đúng', bg: '#FFE59A', srs: 'hard' },
  { g: 'bad', name: 'Sai', bg: '#FFB5C1', srs: 'again' },
]

/** Đặt câu: tự viết → xem câu mẫu → tự chấm. */
function MakeSentence({ id, m, furi, known }: { id: string; m: GrammarPoint['make'][number]; furi: Furi; known?: Set<string> }) {
  const [text, setText] = useState('')
  const [shown, setShown] = useState(false)
  const [graded, setGraded] = useState<string | null>(null)
  async function grade(g: (typeof GRADES)[number]) {
    setGraded(g.g)
    await db.writing.add({ exerciseId: id, answer: text, grade: g.g, at: Date.now() })
    await review(`w:${id}`, 'ja', 'writing', g.srs)
    await logActivity('ja', 'writing', 1, 3)
  }
  return (
    <div className="flex flex-col gap-3 rounded-[20px] border-2 border-line p-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="rounded-full bg-sky px-3 py-1 text-xs font-extrabold">Đặt câu</span>
        <span className="font-bold">{m.vi}</span>
      </div>
      {m.use.length > 0 && (
        <span className="text-sm text-muted">
          Dùng: <span className="font-jp font-bold text-ink">{m.use.join('、')}</span>
        </span>
      )}
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        lang="ja"
        placeholder="Viết câu tiếng Nhật của bạn…"
        className="w-full resize-y rounded-2xl border-2 border-line bg-white px-4 py-3 font-jp text-lg outline-none focus:border-ink"
      />
      {!shown ? (
        <button onClick={() => setShown(true)} className="self-start rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-white">
          Xem câu mẫu
        </button>
      ) : (
        <div className="flex flex-col gap-2">
          {m.answers.map((a) => (
            <div key={a} className="flex items-center gap-2 rounded-2xl bg-[#E3F3EC] px-4 py-2">
              <SpeakButton text={a} />
              <span className="text-lg leading-[2.1]">
                <Ruby text={a} mode={furi} known={known} />
              </span>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-muted">{graded ? 'Đã lưu.' : 'Tự chấm câu của bạn:'}</span>
            {GRADES.map((g) => (
              <button
                key={g.g}
                onClick={() => grade(g)}
                className={`rounded-full px-4 py-1.5 text-sm font-extrabold ${graded === g.g ? 'ring-2 ring-ink' : ''}`}
                style={{ background: g.bg }}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ───────── Bài đọc ───────── */

function ReadingCard({
  r,
  furi,
  known,
  onNext,
}: {
  r: NonNullable<ReturnType<typeof grammarOf>>['reading'] & object
  furi: Furi
  known?: Set<string>
  onNext: () => void
}) {
  const [showVi, setShowVi] = useState(false)
  const [picked, setPicked] = useState<Record<number, number>>({})
  return (
    <Card className="flex flex-col gap-5 px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="lbl">Bài đọc</span>
        <div className="flex items-center gap-2">
          <SpeakButton text={r.paragraphs.join('')} />
          <button onClick={() => setShowVi(!showVi)} className="rounded-full border-2 border-line px-4 py-2 text-sm font-bold">
            {showVi ? 'Ẩn bản dịch' : 'Xem bản dịch'}
          </button>
        </div>
      </div>
      <h3 className="m-0 text-center font-jp text-2xl font-bold">
        <Ruby text={r.title} mode={furi} known={known} />
      </h3>
      <div className="flex flex-col gap-3 rounded-[22px] bg-paper px-6 py-5 text-xl leading-[2.3]">
        {r.paragraphs.map((p, i) => (
          <p key={i} className="m-0 indent-[1em]">
            <Ruby text={p} mode={furi} known={known} />
          </p>
        ))}
      </div>
      {showVi && <p className="m-0 rounded-2xl bg-sand px-5 py-4 leading-relaxed">{r.vi}</p>}
      <div className="flex flex-col gap-4">
        <span className="text-xs font-extrabold text-muted">CÂU HỎI ĐỌC HIỂU</span>
        {r.questions.map((q, i) => (
          <div key={i} className="flex flex-col gap-2">
            <span className="text-lg font-bold">
              {i + 1}. <Ruby text={q.q} mode={furi} known={known} />
            </span>
            <div className="flex flex-wrap gap-2">
              {q.options.map((o, k) => {
                const p = picked[i]
                const state = p === undefined ? '' : k === q.answer ? 'bg-mint border-mint' : k === p ? 'bg-pink border-pink' : 'opacity-60'
                return (
                  <button
                    key={k}
                    disabled={p !== undefined}
                    onClick={() => setPicked({ ...picked, [i]: k })}
                    className={`rounded-2xl border-2 border-line bg-white px-4 py-2 text-left text-lg ${state}`}
                  >
                    <Ruby text={o} mode={furi} known={known} />
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <button onClick={onNext} className="self-end rounded-full bg-ink px-5 py-3 text-sm font-extrabold text-white">
        Sang luyện tập →
      </button>
    </Card>
  )
}

/* ───────── Luyện tập ───────── */

function DrillSet({ drills, furi, known, lessonKey }: { drills: Drill[]; furi: Furi; known?: Set<string>; lessonKey: string }) {
  const [result, setResult] = useState<Record<string, boolean>>({})
  const [round, setRound] = useState(0)
  const right = Object.values(result).filter(Boolean).length
  const finished = Object.keys(result).length === drills.length && drills.length > 0
  async function answer(id: string, ok: boolean) {
    const next = { ...result, [id]: ok }
    setResult(next)
    if (Object.keys(next).length === drills.length) {
      const score = Object.values(next).filter(Boolean).length
      await logActivity('ja', 'lesson', 1, Math.max(2, Math.round((score / drills.length) * 10)))
      await db.writing.add({ exerciseId: `grammar:${lessonKey}`, answer: `${score}/${drills.length}`, grade: score === drills.length ? 'ok' : score >= drills.length * 0.6 ? 'mid' : 'bad', at: Date.now() })
    }
  }
  return (
    <Card className="flex flex-col gap-5 px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="lbl">Luyện tập · tự kiểm tra ngay</span>
        <span className="text-sm font-extrabold">
          {right}/{Object.keys(result).length} đúng · còn {drills.length - Object.keys(result).length} câu
        </span>
      </div>
      {drills.map((d, i) =>
        d.type === 'order' ? (
          <OrderDrill key={`${d.id}-${round}`} d={d} n={i + 1} furi={furi} known={known} onDone={(ok) => answer(d.id, ok)} />
        ) : (
          <McDrill key={`${d.id}-${round}`} d={d} n={i + 1} furi={furi} known={known} onDone={(ok) => answer(d.id, ok)} />
        ),
      )}
      {finished && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sun px-5 py-4">
          <span className="text-lg font-extrabold">
            Kết quả: {right}/{drills.length} {right === drills.length ? '🎉' : ''}
          </span>
          <button
            onClick={() => {
              setResult({})
              setRound(round + 1)
            }}
            className="rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-white"
          >
            Làm lại
          </button>
        </div>
      )}
    </Card>
  )
}

function McDrill({ d, n, furi, known, onDone }: { d: Drill; n: number; furi: Furi; known?: Set<string>; onDone: (ok: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const order = useMemo(() => shuffle(d.options!.map((_, k) => k)), [d])
  return (
    <div className="flex flex-col gap-2 border-b border-[#ECE6DF] pb-4">
      <span className="text-xl leading-[2.1]">
        <span className="mr-2 font-sans text-sm font-extrabold text-muted">{n}.</span>
        <Ruby text={d.q!} mode={furi} known={known} />
      </span>
      {d.vi && <span className="text-sm text-muted">{d.vi}</span>}
      <div className="flex flex-wrap gap-2">
        {order.map((k) => {
          const st = picked === null ? 'hover:border-ink' : k === d.answer ? 'bg-mint border-mint' : k === picked ? 'bg-pink border-pink' : 'opacity-50'
          return (
            <button
              key={k}
              disabled={picked !== null}
              onClick={() => {
                setPicked(k)
                onDone(k === d.answer)
              }}
              className={`rounded-2xl border-2 border-line bg-white px-4 py-1.5 text-lg ${st}`}
            >
              <Ruby text={d.options![k]} mode={furi} known={known} />
            </button>
          )
        })}
      </div>
      {picked !== null && d.why && <span className="text-sm">{picked === d.answer ? '✓ ' : '✗ '}{d.why}</span>}
    </div>
  )
}

function OrderDrill({ d, n, furi, known, onDone }: { d: Drill; n: number; furi: Furi; known?: Set<string>; onDone: (ok: boolean) => void }) {
  const tokens = d.tokens!
  const shuffled = useMemo(() => {
    let s = shuffle(tokens.map((_, i) => i))
    if (tokens.length > 1) while (s.every((v, i) => v === i)) s = shuffle(s)
    return s
  }, [tokens])
  const [placed, setPlaced] = useState<number[]>([])
  const [checked, setChecked] = useState<boolean | null>(null)
  const built = placed.map((i) => tokens[i]).join('')
  const norm = (s: string) => s.replace(/[。、？！\s]/g, '')
  return (
    <div className="flex flex-col gap-2 border-b border-[#ECE6DF] pb-4">
      <span className="font-bold">
        <span className="mr-2 text-sm font-extrabold text-muted">{n}.</span>Sắp xếp thành câu: {d.vi}
      </span>
      <div className="flex min-h-12 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-line px-3 py-2 font-jp text-lg">
        {placed.map((i, k) => (
          <button key={k} disabled={checked !== null} onClick={() => setPlaced(placed.filter((_, j) => j !== k))} className="rounded-xl bg-sky px-3 py-1">
            {tokens[i]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 font-jp text-lg">
        {shuffled
          .filter((i) => !placed.includes(i))
          .map((i) => (
            <button key={i} disabled={checked !== null} onClick={() => setPlaced([...placed, i])} className="rounded-xl border-2 border-line bg-white px-3 py-1 hover:border-ink">
              {tokens[i]}
            </button>
          ))}
      </div>
      {checked === null ? (
        <button
          disabled={placed.length !== tokens.length}
          onClick={() => {
            const ok = norm(built) === norm(String(d.answer))
            setChecked(ok)
            onDone(ok)
          }}
          className="self-start rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-white disabled:opacity-40"
        >
          Kiểm tra
        </button>
      ) : (
        <div className={`flex items-center gap-2 rounded-2xl px-4 py-2 ${checked ? 'bg-[#E3F3EC]' : 'bg-[#FDE7EA]'}`}>
          <span className="font-extrabold">{checked ? '✓ Đúng' : '✗ Đáp án:'}</span>
          <span className="text-lg leading-[2.1]">
            <Ruby text={d.ruby ?? String(d.answer)} mode={furi} known={known} />
          </span>
          <SpeakButton text={d.ruby ?? String(d.answer)} />
        </div>
      )}
    </div>
  )
}

function shuffle<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
