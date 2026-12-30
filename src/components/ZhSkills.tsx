import { useState, type ReactNode } from 'react'
import { Card } from './ui'
import { PinyinOptions, PlayButton, ToneColorToggle, ZhSentence, useKnownHanzi, useZhPrefs } from './zh'
import { db, logActivity, type WritingAttempt } from '../lib/db'
import { speakZh, type ZhCloze, type ZhEssay, type ZhListening, type ZhPassage, type ZhQuestion, type ZhSkillSentence } from '../lib/zh'

/* Luyện đoạn cho HSK 4: đọc hiểu, điền từ vào đoạn, nghe, viết đoạn 80 chữ. */

const PILL = 'rounded-full border-2 px-4 py-2 font-zh text-lg font-bold'

function Head({ label, note, children }: { label: string; note: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex max-w-[34em] flex-col gap-1">
        <span className="lbl">{label}</span>
        <span className="text-sm text-muted">{note}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

function ToggleVi({ on, set, show = 'Xem bản dịch', hide = 'Ẩn bản dịch' }: { on: boolean; set: (v: boolean) => void; show?: string; hide?: string }) {
  return (
    <button onClick={() => set(!on)} aria-expanded={on} className="rounded-full border-2 border-line px-4 py-2 text-sm font-bold hover:border-ink">
      {on ? hide : show}
    </button>
  )
}

function Sentence({ s, className = '' }: { s: ZhSkillSentence; className?: string }) {
  const known = useKnownHanzi()
  const { pinyin, toneColor } = useZhPrefs()
  return <ZhSentence py={s.py} mode={pinyin} known={known} color={toneColor} marks={s.hl} className={className} />
}

function Result({ right, total, onReset }: { right: number; total: number; onReset: () => void }) {
  return (
    <div role="status" className="flex flex-wrap items-center gap-3 rounded-[20px] bg-sand px-5 py-3">
      <span className="font-extrabold">
        Đúng {right}/{total}
        {right === total ? ' 🎉' : ''}
      </span>
      <button onClick={onReset} className="rounded-full px-3 py-1.5 text-sm font-bold hover:bg-white">
        Làm lại
      </button>
    </div>
  )
}

/** Câu hỏi bằng tiếng Trung như đề thi; trả lời xong mới hiện nghĩa và câu trong bài. */
function Questions({ list }: { list: ZhQuestion[] }) {
  const known = useKnownHanzi()
  const { pinyin, toneColor } = useZhPrefs()
  const [picked, setPicked] = useState<Record<number, number>>({})
  const right = list.filter((q, i) => picked[i] === q.answer).length
  return (
    <div className="flex flex-col gap-5">
      {list.map((q, i) => {
        const p = picked[i]
        const done = p != null
        return (
          <div key={i} className="flex flex-col gap-2">
            <span className="flex items-baseline gap-2">
              <b>{i + 1}.</b>
              <ZhSentence py={q.py} mode={pinyin} known={known} color={toneColor} className="text-xl font-bold leading-[2]" />
            </span>
            <div className="flex flex-wrap gap-2">
              {q.options.map((o, j) => (
                <button
                  key={j}
                  disabled={done}
                  onClick={() => setPicked((x) => ({ ...x, [i]: j }))}
                  className={`${PILL} ${!done ? 'border-line bg-white hover:border-ink' : j === q.answer ? 'border-transparent bg-mint' : j === p ? 'border-transparent bg-pink' : 'border-line bg-white opacity-60'}`}
                >
                  {done && j === q.answer ? '✓ ' : ''}
                  {o}
                </button>
              ))}
            </div>
            {done && (
              <span className="text-sm text-muted">
                <b className="text-ink">{p === q.answer ? 'Đúng rồi.' : 'Chưa đúng.'}</b> {q.vi} Câu trong bài: <span className="font-zh text-ink">{q.why}</span>
              </span>
            )}
          </div>
        )
      })}
      {Object.keys(picked).length === list.length && <Result right={right} total={list.length} onReset={() => setPicked({})} />}
    </div>
  )
}

export function PassageCard({ passage }: { passage: ZhPassage }) {
  const known = useKnownHanzi()
  const { pinyin, toneColor } = useZhPrefs()
  const [vi, setVi] = useState(false)
  return (
    <Card className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-7">
      <Head label="Đọc đoạn văn" note="Đọc cả đoạn một lượt rồi trả lời câu hỏi. Chỉ dùng từ đã học tới bài này.">
        <PinyinOptions />
        <PlayButton text={passage.sentences.map((s) => s.zh).join('')} label="Nghe cả đoạn (giọng máy)" />
        <ToggleVi on={vi} set={setVi} />
      </Head>
      <div className="flex flex-col gap-3 rounded-[22px] border-2 border-line bg-white p-5">
        <div className="text-center">
          <ZhSentence py={passage.title_py} mode={pinyin} known={known} color={toneColor} className="text-2xl font-bold leading-[2.2]" />
          {vi && <div className="text-sm text-muted">{passage.vi_title}</div>}
        </div>
        {vi ? (
          passage.sentences.map((s, i) => (
            <div key={i} className="flex flex-col">
              <Sentence s={s} className="text-xl leading-[2.2]" />
              <span className="text-sm text-muted">{s.vi}</span>
            </div>
          ))
        ) : (
          <p className="m-0 text-xl leading-[2.2]">
            {passage.sentences.map((s, i) => (
              <Sentence key={i} s={s} />
            ))}
          </p>
        )}
      </div>
      <Questions list={passage.questions} />
    </Card>
  )
}

export function ClozeCard({ cloze }: { cloze: ZhCloze }) {
  const n = cloze.answers.length
  const [filled, setFilled] = useState<(string | null)[]>(() => Array(n).fill(null))
  const [cur, setCur] = useState(0)
  const [checked, setChecked] = useState(false)
  const parts = cloze.text.split(/（\d）/)
  const put = (w: string) => {
    const next = filled.map((x, i) => (i === cur ? w : x === w ? null : x))
    setFilled(next)
    const empty = next.findIndex((x) => x == null)
    if (empty >= 0) setCur(empty)
  }
  const reset = () => {
    setFilled(Array(n).fill(null))
    setCur(0)
    setChecked(false)
  }
  return (
    <Card className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-7">
      <Head label="Điền từ vào đoạn" note="Bấm vào ô trống rồi chọn từ bên dưới. Có một từ thừa." />
      <p className="m-0 rounded-[22px] border-2 border-line bg-white p-5 font-zh text-xl leading-[2.4]">
        {parts.map((t, i) => {
          const ok = filled[i] === cloze.answers[i]
          return (
            <span key={i}>
              {t}
              {i < n && (
                <button
                  disabled={checked}
                  onClick={() => setCur(i)}
                  aria-label={`Ô trống ${i + 1}${filled[i] ? `: ${filled[i]}` : ''}`}
                  aria-pressed={!checked && cur === i}
                  className={`mx-1 inline-flex min-w-[4.5em] items-center justify-center rounded-full border-2 px-3 leading-[1.7] font-bold ${checked ? (ok ? 'border-transparent bg-mint' : 'border-transparent bg-pink') : cur === i ? 'border-ink bg-sun' : 'border-line bg-sand hover:border-ink'}`}
                >
                  {filled[i] ?? <span className="text-sm text-muted">{i + 1}</span>}
                  {checked && !ok && <span className="ml-2 text-base">→ {cloze.answers[i]}</span>}
                </button>
              )}
            </span>
          )
        })}
      </p>
      {checked ? (
        <>
          <span className="text-sm text-muted">{cloze.vi}</span>
          <Result right={cloze.answers.filter((a, i) => filled[i] === a).length} total={n} onReset={reset} />
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {cloze.bank.map((w) => (
              <button key={w} onClick={() => put(w)} className={`${PILL} border-ink bg-white hover:bg-sand ${filled.includes(w) ? 'opacity-35' : ''}`}>
                {w}
              </button>
            ))}
          </div>
          <button onClick={() => setChecked(true)} disabled={filled.some((x) => !x)} className="self-start rounded-full bg-ink px-6 py-3 font-bold text-white hover:bg-[#2a2a2a] disabled:opacity-40">
            Kiểm tra
          </button>
        </>
      )}
    </Card>
  )
}

export function ListeningCard({ item, index }: { item: ZhListening; index: number }) {
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(0)
  const all = item.lines.map((l) => l.zh).join('')
  const play = (rate: number) => {
    setCount((c) => c + 1)
    speakZh(all, rate)
  }
  return (
    <Card className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-7">
      <Head label={`Nghe ${index + 1} · ${item.name}`} note="Nghe 1–2 lần, trả lời câu hỏi rồi mới mở lời thoại.">
        <ToneColorToggle />
        <ToggleVi on={open} set={setOpen} show="Mở lời thoại" hide="Ẩn lời thoại" />
      </Head>
      <div className="flex flex-wrap items-center gap-3 rounded-[22px] bg-sky px-5 py-4">
        <button onClick={() => play(0.9)} className="flex items-center gap-3 rounded-full bg-ink px-6 py-3 font-bold text-white hover:bg-[#2a2a2a]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#FFE59A" aria-hidden="true">
            <path d="M6 4l14 8-14 8z" />
          </svg>
          {count ? 'Nghe lại' : 'Nghe'}
        </button>
        <button onClick={() => play(0.65)} className="rounded-full bg-white px-5 py-3 font-bold hover:bg-sand">
          Nghe chậm
        </button>
        <span className="text-sm font-bold">{count ? `Đã nghe ${count} lần` : 'Giọng đọc của máy'}</span>
      </div>
      {open && (
        <div className="flex flex-col gap-3 rounded-[22px] border-2 border-line bg-white p-5">
          {item.lines.map((l, i) => (
            <div key={i} className="flex items-start gap-3">
              {l.sp && <span className={`mt-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-zh text-sm font-bold ${l.sp === '女' ? 'bg-pink' : 'bg-mint'}`}>{l.sp}</span>}
              <div className="flex min-w-0 flex-1 flex-col">
                <Sentence s={l} className="text-xl leading-[2.2]" />
                <span className="text-sm text-muted">{l.vi}</span>
              </div>
              <span className="mt-2">
                <PlayButton text={l.zh} label="Nghe câu này" size={32} />
              </span>
            </div>
          ))}
        </div>
      )}
      <Questions list={item.questions} />
    </Card>
  )
}

const GRADES: { g: WritingAttempt['grade']; name: string; bg: string }[] = [
  { g: 'ok', name: 'Tốt', bg: '#B7E1D1' },
  { g: 'mid', name: 'Tạm được', bg: '#FFE59A' },
  { g: 'bad', name: 'Viết lại sau', bg: '#FFB5C1' },
]

export function EssayCard({ essay, id }: { essay: ZhEssay; id: string }) {
  const known = useKnownHanzi()
  const { pinyin } = useZhPrefs()
  const [text, setText] = useState('')
  const [shown, setShown] = useState(false)
  const [graded, setGraded] = useState(false)
  const size = (text.match(/[一-鿿]/g) ?? []).length
  const used = essay.words.filter((w) => text.includes(w))
  const grade = async (g: WritingAttempt['grade']) => {
    setGraded(true)
    await db.writing.add({ exerciseId: id, answer: text, grade: g, at: Date.now() })
    await logActivity('zh', 'writing', 1, 10)
  }
  return (
    <Card className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-7">
      <Head label="Viết đoạn 80 chữ" note="Viết trước, xem bài mẫu sau rồi tự chấm.">
        <PinyinOptions />
      </Head>
      <div className="flex flex-col rounded-[22px] bg-pink px-5 py-4">
        <ZhSentence py={essay.title_py} mode={pinyin} known={known} color={false} className="text-2xl font-bold leading-[2]" />
        <span className="text-sm font-bold text-[#4A2830]">{essay.vi}</span>
      </div>
      <div className="flex flex-wrap gap-5">
        <div className="flex flex-[1_1_260px] flex-col gap-2">
          <b>Gợi ý dàn ý</b>
          <ol className="m-0 flex list-decimal flex-col gap-1 pl-5 text-sm leading-relaxed">
            {essay.outline.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ol>
        </div>
        <div className="flex flex-[1_1_260px] flex-col gap-2">
          <b>
            Từ nên dùng ({used.length}/{essay.words.length})
          </b>
          <div className="flex flex-wrap gap-2">
            {essay.words.map((w) => (
              <span key={w} className={`${PILL} ${used.includes(w) ? 'border-transparent bg-mint' : 'border-line bg-white'}`}>
                {used.includes(w) ? '✓ ' : ''}
                {w}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <textarea
          id={`essay-${id}`}
          aria-label="Bài viết của bạn"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder="Gõ đoạn văn tiếng Trung ở đây…"
          className="w-full resize-y rounded-[20px] border-2 border-line bg-white px-5 py-4 font-zh text-xl leading-[1.8] focus:border-ink"
        />
        <div className="flex items-center gap-3">
          <div className="h-2.5 flex-1 rounded-full bg-sand">
            <div className="h-full rounded-full bg-mint" style={{ width: `${Math.min(100, (size / 80) * 100)}%` }} />
          </div>
          <span className="text-sm font-extrabold">
            {size}/80 chữ{size >= 80 ? ' ✓' : ''}
          </span>
        </div>
      </div>
      {!shown ? (
        <button onClick={() => setShown(true)} className="self-start rounded-full bg-ink px-6 py-3 font-bold text-white hover:bg-[#2a2a2a]">
          Xem bài mẫu &amp; tự chấm
        </button>
      ) : (
        <div className="flex flex-col gap-3 rounded-[22px] border-2 border-line bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="lbl">Bài mẫu · {(essay.sample.map((s) => s.zh).join('').match(/[一-鿿]/g) ?? []).length} chữ</span>
            <PlayButton text={essay.sample.map((s) => s.zh).join('')} label="Nghe bài mẫu (giọng máy)" />
          </div>
          {essay.sample.map((s, i) => (
            <div key={i} className="flex flex-col">
              <Sentence s={s} className="text-xl leading-[2.2]" />
              <span className="text-sm text-muted">{s.vi}</span>
            </div>
          ))}
          {graded ? (
            <span className="font-extrabold">Đã lưu (+10 điểm).</span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm font-extrabold">Bạn tự chấm:</span>
              {GRADES.map((b) => (
                <button key={b.g} onClick={() => grade(b.g)} className="rounded-full px-5 py-2.5 font-extrabold" style={{ background: b.bg }}>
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
