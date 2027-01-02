import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Card, Ruby, SpeakButton, Switch, type ReadingMode } from './ui'
import { FuriToggle, useFuri } from './topics'
import { grammarOf, type GrammarPoint } from '../lib/grammar'
import { formGroupsOf, type FormGroup, type GroupTone } from '../lib/grammar-groups'
import { newWordForms, POS_LABEL, POS_TEXT, type Pos, type WordMark } from '../lib/ja'
import { READING_LINKS } from '../lib/links'
import { db, type Card as SrsCard } from '../lib/db'
import { grammarCardId } from '../lib/decks'
import { useCardMap } from '../lib/hooks'
import { isDue, review } from '../lib/srs'
import { similarOf } from '../lib/topics'

type Sub = 'points' | 'reading' | 'drills'

/** Tab "Ngữ pháp + Đọc hiểu" của một bài tiếng Nhật. */
export function JaGrammarTab({ lessonKey, done, onToggle }: { lessonKey: string; done: boolean; onToggle: (v: boolean) => void }) {
  const L = grammarOf(lessonKey)
  const words = useMemo(() => newWordForms(lessonKey), [lessonKey])
  const [picked, setSub] = useState<Sub>('points')
  const { furi, known } = useFuri()
  const [recall, setRecall] = useState(false)
  const cards = useCardMap('grammar')

  if (!L)
    return (
      <Card className="flex flex-col gap-3 px-8 py-7">
        <span className="lbl">Ngữ pháp</span>
        <p className="m-0 text-muted">Bài này chưa có phần ngữ pháp soạn sẵn.</p>
        <DoneToggle done={done} onToggle={onToggle} />
      </Card>
    )

  // Bài chưa có bài đọc (N3): không có tab, không có nút sang bài đọc
  const sub: Sub = L.reading ? picked : 'points'
  // Ngữ pháp chỉ lưu gọn (cấu trúc, cách dùng) vì bạn ghi chép tay. Bỏ phần luyện tập ngữ pháp.
  const n3 = lessonKey.startsWith('N3:')
  const SUBS: { id: Sub; name: string; n: number }[] = [
    { id: 'points', name: 'Ngữ pháp', n: L.points.length },
    { id: 'reading', name: 'Bài đọc', n: L.reading ? 1 : 0 },
  ]

  return (
    <>
      <Card className="flex flex-wrap items-center justify-between gap-4 px-8 py-5">
        <div className="flex flex-col gap-0.5">
          <span className="lbl">{L.title}</span>
          <span className="text-sm text-muted">{L.intro}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {L.reading && (
            <div className="flex rounded-full bg-sand p-1" role="tablist" aria-label="Phần của bài">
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
          )}
          {n3 && sub === 'points' && (
            <Switch on={recall} onChange={setRecall} title="Chỉ hiện tên mẫu, tự nhớ nghĩa rồi mới xem đáp án">
              Ẩn để tự nhớ
            </Switch>
          )}
          <FuriToggle />
        </div>
      </Card>

      {sub === 'points' && (
        <>
          <Card className="flex flex-col px-6 py-3 sm:px-8">
            <Legend />
            {L.points.map((p, i) => (
              <PointRow key={`${p.id}-${recall}`} recall={recall} card={cards?.get(grammarCardId(p))} p={p} index={i + 1} furi={furi} known={known} words={words} maxEx={n3 ? 2 : 1} />
            ))}
          </Card>
          <Card className="flex flex-wrap items-center justify-between gap-4 px-8 py-5">
            <span className="text-sm text-muted">{L.reading ? 'Ghi chép chi tiết vào vở, rồi sang Bài đọc.' : 'Ghi chép chi tiết vào vở, xong thì đánh dấu.'}</span>
            {L.reading ? (
              <button onClick={() => setSub('reading')} className="rounded-full bg-ink px-5 py-3 text-sm font-extrabold text-white">
                Sang bài đọc →
              </button>
            ) : (
              <DoneToggle done={done} onToggle={onToggle} label="Đã xong ngữ pháp" />
            )}
          </Card>
        </>
      )}
      {sub === 'reading' && L.reading && (
        <>
          <ReadingCard r={L.reading} furi={furi} known={known} words={words} />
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

function DoneToggle({ done, onToggle, label = 'Đã xong ngữ pháp + đọc hiểu' }: { done: boolean; onToggle: (v: boolean) => void; label?: string }) {
  return (
    <button
      onClick={() => onToggle(!done)}
      className={`inline-flex items-center gap-2 self-start rounded-full px-5 py-3 text-sm font-extrabold ${done ? 'bg-mint' : 'border-2 border-ink'}`}
    >
      <span className={`flex h-5 w-5 items-center justify-center rounded-full ${done ? 'bg-ink text-white' : 'border-2 border-ink'}`}>{done ? '✓' : ''}</span>
      {label} (+10 điểm)
    </button>
  )
}

/* ───────── Một điểm ngữ pháp (bản gọn) ───────── */

function Legend() {
  return (
    <div className="flex flex-col gap-2 border-b border-[#ECE6DF] py-3 text-xs font-bold text-muted">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-6 rounded-full bg-mint" /> Cấu trúc
        </span>
        <span>Nhiều cách chia: mỗi nhóm một khung màu</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-6 rounded-full bg-sand" /> Câu ví dụ
        </span>
      </div>
      <PosKey />
    </div>
  )
}

/** Chú thích màu chữ theo loại từ (dùng chung cho từ mới và chỗ trống trong cấu trúc). */
function PosKey() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span>Từ mới:</span>
      {(['n', 'v', 'a', 'd'] as Pos[]).map((k) => (
        <span key={k} className={`font-extrabold ${POS_TEXT[k]}`}>
          {POS_LABEL[k]}
        </span>
      ))}
    </div>
  )
}

/** Chỗ trống trong cấu trúc (N, N1, V, Aい, Aな…): ô trắng, chữ theo màu loại từ. */
function FormText({ form }: { form: string }) {
  const out: ReactNode[] = []
  const re = /(N[1-3]?|V|A[いな])(?![a-zA-Zà-ỹÀ-Ỹ])/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(form))) {
    if (m.index > last) out.push(form.slice(last, m.index))
    out.push(
      <span key={m.index} className={`mx-0.5 inline-block rounded-lg bg-white px-1.5 font-sans text-base font-extrabold leading-snug ${POS_TEXT[slotPos(m[1])]}`}>
        {m[1]}
      </span>,
    )
    last = m.index + m[0].length
  }
  if (last < form.length) out.push(form.slice(last))
  return <>{out}</>
}

const GROUP_BG: Record<GroupTone, string> = { mint: 'bg-mint', sky: 'bg-sky', sun: 'bg-sun', pink: 'bg-pink' }

/** Cấu trúc có từ 2 cách chia: mỗi nhóm một khung, mỗi khung một màu. */
function FormGroups({ groups }: { groups: FormGroup[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="lbl">Cấu trúc</span>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start">
        {groups.map((g) => (
          <div key={g.label} className={`flex min-w-0 flex-col gap-1 rounded-2xl px-4 py-2.5 ${GROUP_BG[g.tone]}`}>
            <span className="text-sm font-extrabold">{g.label}</span>
            {g.lines.map((line) => (
              <span key={line} className="font-jp text-lg font-bold leading-relaxed">
                <FormText form={line} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

const slotPos = (s: string): Pos => (s[0] === 'N' ? 'n' : s[0] === 'V' ? 'v' : 'a')

interface PointRowProps {
  p: GrammarPoint
  index: number
  furi: ReadingMode
  known?: Set<string>
  words: WordMark[]
  /** Số câu ví dụ hiện ra */
  maxEx: number
  /** Chỉ hiện tên mẫu, tự nhớ rồi mới xem đáp án */
  recall: boolean
  card?: SrsCard
}

function PointRow({ p, index, furi, known, words, maxEx, recall, card }: PointRowProps) {
  const [open, setOpen] = useState(false)
  const [shown, setShown] = useState(!recall)
  const [answer, setAnswer] = useState<'again' | 'good' | null>(null)
  const grade = async (g: 'again' | 'good') => {
    setAnswer(g)
    // "Nhớ" chỉ tính khi thẻ đã có và tới hạn, để không đẩy lịch ôn đi sớm
    if (g === 'again' || isDue(card)) await review(grammarCardId(p), 'ja', 'grammar', g)
  }
  const examples = p.examples.slice(0, maxEx)
  const groups = formGroupsOf(p.id)
  const similar = similarOf(p.id)
  const hasMore = p.explain.length > 0 || p.notes.length > 0
  return (
    <div className="flex flex-col gap-2 border-b border-[#ECE6DF] py-4 last:border-0">
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-xs font-extrabold text-muted">{index}</span>
          <h3 className="m-0 font-jp text-xl font-bold">{p.pattern}</h3>
          {shown && <span className="font-extrabold">→ {p.meaning}</span>}
        </div>
      </div>
      {shown ? (
        <>
          {groups ? <FormGroups groups={groups} /> : p.form && (
            <div className="flex flex-col gap-1 self-start rounded-2xl bg-mint px-4 py-2.5">
              <span className="text-2xs font-extrabold tracking-[.08em] text-[#1F3D33]">CẤU TRÚC</span>
              <span className="font-jp text-lg font-bold leading-relaxed">
                <FormText form={p.form} />
              </span>
            </div>
          )}
          {examples.length > 0 && (
            <div className="flex flex-col gap-2 rounded-2xl bg-sand px-3 py-2">
              <span className="text-2xs font-extrabold tracking-[.08em] text-muted">VÍ DỤ</span>
              {examples.map((ex) => (
                <div key={ex.ja} className="flex items-start gap-2">
                  <SpeakButton text={ex.ja} />
                  <div className="flex min-w-0 flex-col">
                    <span className="text-lg leading-[2]">
                      <Ruby text={ex.ja} mode={furi} known={known} words={words} />
                    </span>
                    <span className="text-sm text-muted">{ex.vi}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
          {(hasMore || similar) && (
            <div className="flex flex-wrap items-center gap-2">
              {hasMore && (
                <button onClick={() => setOpen(!open)} aria-expanded={open} className="rounded-full px-3 py-1.5 text-sm font-bold text-muted hover:bg-sand">
                  {open ? 'Ẩn giải thích' : 'Xem giải thích'}
                </button>
              )}
              {similar && (
                <Link to={`/ja/similar/${similar.level}#${similar.id}`} className="rounded-2xl bg-sand px-3 py-1.5 text-sm font-bold no-underline hover:bg-line">
                  So sánh: <span className="font-jp">{similar.title}</span> →
                </Link>
              )}
            </div>
          )}
          {open && (
            <div className="flex flex-col gap-2">
              <ul className="m-0 flex flex-col gap-1.5 pl-5 leading-relaxed">
                {p.explain.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              {p.notes.map((n) => (
                <div key={n} className="rounded-2xl bg-sun/60 px-4 py-2.5 text-sm leading-relaxed">
                  <b>Lưu ý:</b> {n}
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <button onClick={() => setShown(true)} className="self-start rounded-full border-2 border-line px-4 py-2 text-sm font-bold hover:border-ink">
          Xem đáp án
        </button>
      )}
      {recall && shown && !answer && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-muted">Bạn có nhớ không?</span>
          <button onClick={() => grade('again')} className="rounded-full bg-pink px-4 py-2 text-sm font-extrabold">
            Chưa nhớ
          </button>
          <button onClick={() => grade('good')} className="rounded-full bg-mint px-4 py-2 text-sm font-extrabold">
            Nhớ
          </button>
        </div>
      )}
      {(answer === 'good' || card) && (
        <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-muted" role="status">
          {answer === 'good' && <span>Bạn đã nhớ mẫu này.</span>}
          {card && (
            <>
              <span>Mẫu này có trong thẻ ôn.</span>
              <button onClick={() => db.cards.delete(card.id)} className="rounded-full px-3 py-1.5 underline hover:bg-sand">
                Bỏ khỏi thẻ ôn
              </button>
            </>
          )}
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
  words,
}: {
  r: NonNullable<ReturnType<typeof grammarOf>>['reading'] & object
  furi: ReadingMode
  known?: Set<string>
  words: WordMark[]
}) {
  const [showVi, setShowVi] = useState(false)
  const [picked, setPicked] = useState<Record<number, number>>({})
  // Bài chỉ đặt link: đọc ở bản gốc, web chỉ có câu hỏi.
  const linkOnly = r.paragraphs.length === 0
  return (
    <Card className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex flex-wrap items-center gap-3">
          <span className="lbl">Bài đọc</span>
          {!linkOnly && (
            <span className="text-xs font-bold text-muted">
              <PosKey />
            </span>
          )}
        </span>
        {!linkOnly && (
          <div className="flex items-center gap-2">
            <SpeakButton text={r.paragraphs.join('')} />
            <button onClick={() => setShowVi(!showVi)} className="rounded-full border-2 border-line px-4 py-2 text-sm font-bold">
              {showVi ? 'Ẩn bản dịch' : 'Xem bản dịch'}
            </button>
          </div>
        )}
      </div>
      <h3 className="m-0 text-center font-jp text-2xl font-bold">
        <Ruby text={r.title} mode={furi} known={known} />
      </h3>
      {linkOnly && r.source ? (
        <div className="flex flex-col items-center gap-4 rounded-[22px] bg-sand px-5 py-6 text-center">
          <p className="m-0 leading-relaxed">Đọc bài ở bản gốc (có tranh ảnh và furigana), rồi quay lại trả lời câu hỏi.</p>
          <a
            href={r.source.url}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-ink px-6 py-3 font-bold text-white hover:bg-[#2a2a2a]"
          >
            Mở bài đọc (PDF) ↗
          </a>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-[22px] bg-paper px-1 py-3 text-xl sm:px-6 sm:py-5 leading-[2.3]">
          {r.paragraphs.map((p, i) => (
            <p key={i} className="m-0 indent-[1em]">
              <Ruby text={p} mode={furi} known={known} words={words} />
            </p>
          ))}
        </div>
      )}
      {r.source && (
        <p className="m-0 text-sm text-muted">
          Nguồn:{' '}
          <a href={r.source.url} target="_blank" rel="noreferrer" className="font-bold">
            {r.source.name} ↗
          </a>{' '}
          · {r.source.license}
        </p>
      )}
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

    </Card>
  )
}
