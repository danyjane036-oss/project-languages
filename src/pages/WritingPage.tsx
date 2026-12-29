import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { toHiragana } from 'wanakana'
import { Blob } from '../components/Mascot'
import { BackLink, Card, LANG_COLOR, Ruby, SpeakButton } from '../components/ui'
import { db, logActivity, todayKey, type WritingAttempt } from '../lib/db'
import { getLesson, verbsUpTo, writing, type WritingExercise } from '../lib/ja'
import { FORMS, checkAnswer, conjugate, type Form } from '../lib/conjugate'
import { review } from '../lib/srs'
import { useCurrentLesson } from '../lib/progress'
import { useSetting } from '../lib/hooks'
import { FuriToggle, useFuri } from '../components/topics'
import { setSetting } from '../lib/db'

const TYPE_NAME: Record<WritingExercise['type'], string> = {
  vj: 'Dịch Việt → Nhật',
  jv: 'Dịch Nhật → Việt',
  star: 'Xếp câu ★',
  make: 'Đặt câu',
  diary: 'Nhật ký ngắn',
}

const MODES = [
  { id: 'ex', name: 'Bài luyện theo bài' },
  { id: 'conj', name: 'Chia động từ' },
  { id: 'diary', name: 'Nhật ký' },
  { id: 'mistakes', name: 'Sổ lỗi sai' },
] as const
type Mode = (typeof MODES)[number]['id']

const GRADE_BTN: { g: WritingAttempt['grade']; name: string; bg: string; srs: 'good' | 'hard' | 'again' }[] = [
  { g: 'ok', name: 'Đúng', bg: '#B7E1D1', srs: 'good' },
  { g: 'mid', name: 'Gần đúng', bg: '#FFE59A', srs: 'hard' },
  { g: 'bad', name: 'Sai', bg: '#FFB5C1', srs: 'again' },
]

export default function WritingPage() {
  const [params, setParams] = useSearchParams()
  const mode = (params.get('mode') as Mode) ?? 'ex'
  const setMode = (m: Mode) => setParams(m === 'ex' ? {} : { mode: m })

  return (
    <>
      <Card className="flex flex-wrap items-center justify-between gap-5 px-8 py-6">
        <div className="flex items-center gap-4">
          <Blob color={LANG_COLOR.en} size={64} />
          <div className="flex flex-col gap-1">
            <BackLink to="/ja">日本語</BackLink>
            <h1 className="m-0 text-3xl font-extrabold">Luyện viết</h1>
          </div>
        </div>
        {mode !== 'diary' && <FuriToggle />}
        <div className="flex flex-wrap rounded-full bg-sand p-1" role="tablist">
          {MODES.map((m) => (
            <button
              key={m.id}
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${mode === m.id ? 'bg-ink text-white' : ''}`}
            >
              {m.name}
            </button>
          ))}
        </div>
      </Card>
      {mode === 'ex' && <Exercises />}
      {mode === 'conj' && <ConjDrill />}
      {mode === 'diary' && <Diary />}
      {mode === 'mistakes' && <Mistakes />}
    </>
  )
}

/* ───────────── Bài luyện ───────────── */

function Exercises() {
  const [params, setParams] = useSearchParams()
  const current = useCurrentLesson()
  const withEx = [...new Set(writing.map((w) => w.lesson))]
  const lessonKey = params.get('lesson') ?? (current && withEx.includes(current.key) ? current.key : withEx[0])
  const list = writing.filter((w) => w.lesson === lessonKey)
  const exId = params.get('ex') ?? list[0]?.id
  const ex = list.find((w) => w.id === exId) ?? list[0]
  const attempts = useLiveQuery(() => db.writing.toArray(), [])
  const lastGrade = (id: string) => attempts?.filter((a) => a.exerciseId === id).sort((a, b) => b.at - a.at)[0]?.grade
  const lesson = lessonKey ? getLesson(lessonKey) : undefined
  const go = (id: string) => setParams({ lesson: lessonKey, ex: id })

  if (!ex)
    return <Card className="px-8 py-8 text-muted">Bài {current?.number} chưa có bài luyện viết soạn sẵn. Thử “Chia động từ” hoặc “Nhật ký” nhé.</Card>

  const idx = list.indexOf(ex)
  return (
    <div className="flex flex-wrap items-start gap-5">
      <Card className="flex flex-[1_1_260px] flex-col gap-3 px-5 py-5">
        <label className="flex flex-col gap-1 text-sm font-bold">
          Bài học
          <select
            value={lessonKey}
            onChange={(e) => setParams({ lesson: e.target.value })}
            className="rounded-full border-2 border-line bg-white px-3 py-2"
          >
            {withEx.map((k) => (
              <option key={k} value={k}>
                {k.replace(':', ' · Bài ')}
              </option>
            ))}
          </select>
        </label>
        <span className="font-jp text-sm font-bold text-muted">{ex.grammar}</span>
        <div className="flex flex-col gap-1">
          {list.map((w, i) => {
            const g = lastGrade(w.id)
            return (
              <button
                key={w.id}
                onClick={() => go(w.id)}
                className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm ${w.id === ex.id ? 'bg-ink text-white' : 'hover:bg-sand'}`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: g === 'ok' ? '#3FA37E' : g === 'mid' ? '#E8B400' : g === 'bad' ? '#E05A6F' : '#DDD5CC' }}
                />
                <span className="font-bold">
                  {i + 1}. {TYPE_NAME[w.type]}
                </span>
              </button>
            )
          })}
        </div>
        {lesson && <span className="text-xs text-muted">Có {lesson.words.length} từ vựng trong bài để dùng.</span>}
      </Card>
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
        <ExerciseCard key={ex.id} ex={ex} onNext={idx < list.length - 1 ? () => go(list[idx + 1].id) : undefined} />
      </div>
    </div>
  )
}

function ExerciseCard({ ex, onNext }: { ex: WritingExercise; onNext?: () => void }) {
  const { furi, known } = useFuri()
  const [answer, setAnswer] = useState('')
  const [placed, setPlaced] = useState<number[]>([])
  const [shown, setShown] = useState(false)
  const [graded, setGraded] = useState<WritingAttempt['grade'] | null>(null)

  const starCorrect = ex.type === 'star' && ex.order ? placed.join() === ex.order.join() : null
  const userText =
    ex.type === 'star' && ex.options ? `${ex.before ?? ''}${placed.map((i) => ex.options![i]).join('')}${ex.after ?? ''}` : answer

  async function grade(g: WritingAttempt['grade'], srs: 'good' | 'hard' | 'again') {
    setGraded(g)
    await db.writing.add({ exerciseId: ex.id, answer: userText, grade: g, at: Date.now() })
    await review(`w:${ex.id}`, 'ja', 'writing', srs)
    await logActivity('ja', 'writing', 1, 3)
  }

  return (
    <Card className="flex flex-col gap-5 px-8 py-7">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-sky px-3 py-1 text-xs font-extrabold">{TYPE_NAME[ex.type]}</span>
        <span className="font-jp text-sm text-muted">{ex.grammar}</span>
      </div>

      {ex.type === 'star' && ex.options && ex.slots ? (
        <>
          <span className="text-sm font-bold text-muted">Chọn các mảnh theo đúng thứ tự. Ô ★ là ô cần tìm.</span>
          <div className="flex flex-wrap items-center gap-2 font-jp text-2xl">
            <span>{ex.before}</span>
            {Array.from({ length: ex.slots }).map((_, i) => (
              <button
                key={i}
                onClick={() => !shown && setPlaced(placed.filter((_, j) => j !== i))}
                className={`flex min-h-[52px] min-w-[86px] items-center justify-center rounded-2xl border-2 px-3 text-xl ${
                  i + 1 === ex.star ? 'border-[#E8A400] bg-[#FFF6D6]' : 'border-line bg-white'
                }`}
              >
                {placed[i] != null ? ex.options![placed[i]] : i + 1 === ex.star ? '★' : '＿'}
              </button>
            ))}
            <span>{ex.after}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ex.options.map((o, i) => (
              <button
                key={i}
                disabled={placed.includes(i) || shown}
                onClick={() => placed.length < ex.slots! && setPlaced([...placed, i])}
                className="rounded-full border-2 border-ink bg-white px-4 py-2 font-jp text-lg font-bold disabled:opacity-30"
              >
                {i + 1}. {o}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="flex items-start gap-2">
            {ex.type === 'jv' && ex.prompt && <SpeakButton text={ex.prompt} />}
            <span className={`text-2xl font-bold leading-relaxed ${ex.type === 'jv' ? 'font-jp' : ''}`}>
              {ex.type === 'jv' && ex.prompt ? <Ruby text={ex.prompt} mode={furi} known={known} /> : ex.prompt}
            </span>
          </div>
          {ex.hints && ex.hints.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <span className="text-sm font-bold text-muted">Gợi ý:</span>
              {ex.hints.map((h) => (
                <span key={h} className="rounded-full bg-sand px-3 py-1 font-jp text-sm">
                  {h}
                </span>
              ))}
            </div>
          )}
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={ex.type === 'diary' ? 6 : 3}
            disabled={shown}
            placeholder={ex.type === 'jv' ? 'Viết bản dịch tiếng Việt…' : 'Viết câu tiếng Nhật (dùng bộ gõ tiếng Nhật của máy)…'}
            className="w-full resize-y rounded-[20px] border-2 border-line bg-white px-5 py-4 font-jp text-xl outline-none focus:border-ink"
          />
        </>
      )}

      {!shown ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShown(true)}
            disabled={ex.type === 'star' ? placed.length < (ex.slots ?? 0) : !answer.trim()}
            className="rounded-full bg-ink px-6 py-3 font-bold text-white disabled:opacity-40"
          >
            Xem đáp án &amp; tự chấm
          </button>
          {ex.type !== 'star' && (
            <button onClick={() => setShown(true)} className="text-sm font-bold text-muted underline">
              Bỏ qua, xem đáp án
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4 rounded-[22px] bg-paper p-5">
          {starCorrect != null && (
            <span className={`font-extrabold ${starCorrect ? 'text-[#2E7D5F]' : 'text-[#C0384E]'}`}>
              {starCorrect ? '✓ Đúng thứ tự!' : '✕ Chưa đúng thứ tự.'} Ô ★ là: <span className="font-jp">{ex.options![ex.order![ex.star! - 1]]}</span>
            </span>
          )}
          <div className="flex flex-col gap-2">
            <span className="lbl">Đáp án tham khảo</span>
            {ex.answers.map((a) => (
              <div key={a} className="flex items-start gap-2">
                {ex.type !== 'jv' && <SpeakButton text={a} />}
                <span className={`text-lg leading-loose ${ex.type !== 'jv' ? 'font-jp' : ''}`}>
                  <Ruby text={a} mode={furi} known={known} />
                </span>
              </div>
            ))}
          </div>
          {ex.notes.length > 0 && (
            <ul className="m-0 flex flex-col gap-1 pl-5 text-sm leading-relaxed">
              {ex.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
          {graded ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-extrabold">Đã lưu kết quả (+3 điểm).</span>
              {onNext && (
                <button onClick={onNext} className="rounded-full bg-ink px-5 py-2.5 font-bold text-white">
                  Bài tiếp →
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm font-extrabold">Bạn tự chấm:</span>
              {GRADE_BTN.map((b) => (
                <button
                  key={b.g}
                  onClick={() => grade(b.g, b.srs)}
                  className={`rounded-full px-5 py-2.5 font-extrabold ${starCorrect != null && (starCorrect ? b.g === 'ok' : b.g === 'bad') ? 'ring-2 ring-ink' : ''}`}
                  style={{ background: b.bg }}
                >
                  {b.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

/* ───────────── Chia động từ ───────────── */

function ConjDrill() {
  const { furi } = useFuri()
  const current = useCurrentLesson()
  const level = useSetting<string>('conj.level', 'N4')
  const forms = useSetting<Form[]>('conj.forms', ['te', 'ta', 'nai', 'potential'])
  const maxLesson = level === 'N4' ? current?.level === 'N4' ? current.number : 33 : undefined
  const verbs = useMemo(() => verbsUpTo(level, maxLesson), [level, maxLesson])
  const [q, setQ] = useState<{ vi: number; form: Form } | null>(null)
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<boolean | null>(null)
  const [score, setScore] = useState({ ok: 0, total: 0, streak: 0 })
  const inputRef = useRef<HTMLInputElement>(null)

  const nextQ = () => {
    if (!verbs.length || !forms.length) return
    setQ({ vi: Math.floor(Math.random() * verbs.length), form: forms[Math.floor(Math.random() * forms.length)] })
    setAnswer('')
    setResult(null)
    setTimeout(() => inputRef.current?.focus(), 20)
  }
  useEffect(nextQ, [verbs, forms.join()]) // eslint-disable-line react-hooks/exhaustive-deps

  const v = q ? verbs[q.vi] : undefined
  const formInfo = FORMS.find((f) => f.id === q?.form)
  const right = v && q ? conjugate(v, q.form) : undefined

  async function check() {
    if (!v || !q || result !== null) return nextQ()
    const ok = checkAnswer(v, q.form, answer) || checkAnswer(v, q.form, toHiragana(answer))
    setResult(ok)
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), total: s.total + 1, streak: ok ? s.streak + 1 : 0 }))
    if (ok) await logActivity('ja', 'writing', 1, 1)
  }

  return (
    <div className="flex flex-wrap items-start gap-5">
      <Card className="flex flex-[1_1_260px] flex-col gap-4 px-6 py-6">
        <span className="lbl">Tuỳ chọn</span>
        <div className="flex gap-2">
          {['N5', 'N4'].map((l) => (
            <button
              key={l}
              onClick={() => setSetting('conj.level', l)}
              className={`flex-1 rounded-full px-3 py-2 text-sm font-extrabold ${level === l ? 'bg-ink text-white' : 'bg-sand'}`}
            >
              Đến {l}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted">
          {verbs.length} động từ{level === 'N4' && maxLesson ? ` (N5 + N4 đến bài ${maxLesson})` : ''}
        </span>
        <span className="lbl">Các thể</span>
        <div className="flex flex-col gap-1">
          {FORMS.map((f) => (
            <label key={f.id} className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={forms.includes(f.id)}
                onChange={(e) => setSetting('conj.forms', e.target.checked ? [...forms, f.id] : forms.filter((x) => x !== f.id))}
              />
              {f.name}
            </label>
          ))}
        </div>
      </Card>
      <Card className="flex flex-[999_1_520px] flex-col items-center gap-5 px-8 py-10 text-center">
        <div className="flex gap-4 text-sm font-extrabold">
          <span>
            Đúng {score.ok}/{score.total}
          </span>
          <span>🔥 {score.streak}</span>
        </div>
        {!v || !formInfo ? (
          <span className="text-muted">Chọn ít nhất một thể để bắt đầu.</span>
        ) : (
          <>
            <span className="rounded-full bg-sky px-4 py-1.5 font-extrabold">{formInfo.name}</span>
            <div className="flex items-center gap-3">
              <SpeakButton text={v.reading} />
              <span className="font-jp text-6xl font-bold">{v.word}</span>
            </div>
            <span className="text-muted">
              {furi !== 'none' && <><span className="font-jp">{v.reading}</span> · </>}nhóm {v.group} · {v.meaning}
            </span>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                check()
              }}
              className="flex w-full max-w-[460px] gap-2"
            >
              <input
                ref={inputRef}
                value={answer}
                onChange={(e) => setAnswer(result === null ? toHiragana(e.target.value, { IMEMode: true }) : answer)}
                placeholder="gõ romaji hoặc kana…"
                aria-label="Đáp án"
                className={`flex-1 rounded-full border-2 px-5 py-3 text-center font-jp text-2xl outline-none ${
                  result === null ? 'border-line focus:border-ink' : result ? 'border-[#3FA37E] bg-[#E6F6EF]' : 'border-[#E05A6F] bg-[#FDECEF]'
                }`}
              />
              <button className="rounded-full bg-ink px-5 font-bold text-white">{result === null ? 'Kiểm tra' : 'Tiếp →'}</button>
            </form>
            {result !== null && right && (
              <div className="flex flex-col items-center gap-1">
                <span className={`font-extrabold ${result ? 'text-[#2E7D5F]' : 'text-[#C0384E]'}`}>{result ? '✓ Chính xác!' : '✕ Đáp án đúng:'}</span>
                <span className="font-jp text-3xl font-bold">
                  {right.word} {right.word !== right.reading && <span className="text-xl text-muted">（{right.reading}）</span>}
                </span>
                <span className="text-sm text-muted">{formInfo.hint}</span>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  )
}

/* ───────────── Nhật ký ───────────── */

function Diary() {
  const today = todayKey()
  const entries = useLiveQuery(() => db.writing.where('exerciseId').startsWith('diary:').reverse().sortBy('at'), [])
  const todayEntry = entries?.find((e) => e.exerciseId === `diary:${today}`)
  const [text, setText] = useState<string | null>(null)
  const value = text ?? todayEntry?.answer ?? ''

  async function save() {
    if (!value.trim()) return
    if (todayEntry) await db.writing.update(todayEntry.id!, { answer: value, at: Date.now() })
    else {
      await db.writing.add({ exerciseId: `diary:${today}`, answer: value, grade: 'ok', at: Date.now() })
      await logActivity('ja', 'writing', 1, 5)
    }
    setText(null)
  }

  return (
    <div className="flex flex-wrap items-start gap-5">
      <Card className="flex flex-[999_1_520px] flex-col gap-4 px-8 py-7">
        <span className="lbl">Nhật ký hôm nay · {new Date().toLocaleDateString('vi-VN')}</span>
        <span className="text-sm text-muted">
          Viết 3–5 câu bằng tiếng Nhật về một ngày của bạn. Thử dùng ngữ pháp vừa học. Lưu lần đầu được +5 điểm.
        </span>
        <textarea
          value={value}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder="今日は…"
          className="w-full resize-y rounded-[20px] border-2 border-line bg-white px-5 py-4 font-jp text-xl leading-relaxed outline-none focus:border-ink"
        />
        <div className="flex items-center gap-3">
          <button onClick={save} className="rounded-full bg-ink px-6 py-3 font-bold text-white">
            Lưu nhật ký
          </button>
          <span className="text-sm text-muted">{value.length} ký tự</span>
        </div>
      </Card>
      <Card className="flex flex-[1_1_300px] flex-col gap-3 px-6 py-6">
        <span className="lbl">Các ngày trước</span>
        {(entries ?? [])
          .filter((e) => e.exerciseId !== `diary:${today}`)
          .map((e) => (
            <details key={e.id} className="rounded-2xl bg-paper px-4 py-3">
              <summary className="cursor-pointer font-bold">{e.exerciseId.slice(6).split('-').reverse().join('/')}</summary>
              <p className="m-0 mt-2 whitespace-pre-wrap font-jp leading-relaxed">{e.answer}</p>
            </details>
          ))}
        {entries && entries.filter((e) => e.exerciseId !== `diary:${today}`).length === 0 && (
          <span className="text-sm text-muted">Chưa có nhật ký cũ.</span>
        )}
      </Card>
    </div>
  )
}

/* ───────────── Sổ lỗi sai ───────────── */

function Mistakes() {
  const [, setParams] = useSearchParams()
  const { furi, known } = useFuri()
  const attempts = useLiveQuery(() => db.writing.orderBy('at').reverse().toArray(), [])
  // chỉ giữ lần làm gần nhất của mỗi bài; hiện các bài mà lần gần nhất chưa đúng
  const latest = new Map<string, WritingAttempt>()
  for (const a of attempts ?? []) if (!a.exerciseId.startsWith('diary:') && !a.exerciseId.startsWith('en:') && !latest.has(a.exerciseId)) latest.set(a.exerciseId, a)
  const wrong = [...latest.values()].filter((a) => a.grade !== 'ok')
  const history = (id: string) => (attempts ?? []).filter((a) => a.exerciseId === id && a.grade !== 'ok')

  return (
    <Card className="flex flex-col gap-4 px-8 py-7">
      <span className="lbl">Sổ lỗi sai · {wrong.length} bài cần làm lại</span>
      {wrong.length === 0 && <span className="text-muted">Chưa có lỗi nào. Khi bạn tự chấm “Gần đúng” hoặc “Sai”, bài sẽ hiện ở đây.</span>}
      {wrong.map((a) => {
        const ex = writing.find((w) => w.id === a.exerciseId)
        if (!ex) return null
        return (
          <div key={a.exerciseId} className="flex flex-col gap-2 rounded-[20px] border-2 border-line bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-muted">
                {ex.lesson.replace(':', ' · Bài ')} · {TYPE_NAME[ex.type]} · sai {history(ex.id).length} lần
              </span>
              <button
                onClick={() => setParams({ lesson: ex.lesson, ex: ex.id })}
                className="rounded-full bg-ink px-4 py-1.5 text-sm font-bold text-white"
              >
                Làm lại
              </button>
            </div>
            <span className="font-semibold">{ex.prompt ?? `${ex.before}＿＿★＿${ex.after}`}</span>
            <span className="text-sm">
              <b>Bạn viết:</b> <span className="font-jp text-[#C0384E]">{a.answer || '(bỏ trống)'}</span>
            </span>
            <span className="text-sm">
              <b>Đáp án:</b>{' '}
              <span className="font-jp">
                <Ruby text={ex.answers[0]} mode={furi} known={known} />
              </span>
            </span>
          </div>
        )
      })}
    </Card>
  )
}
