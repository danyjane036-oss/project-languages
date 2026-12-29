/** Shared pieces of the English room. Its interface is written in English. */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { ArrowDot, SpeakButton } from './ui'
import { Tabs } from './topics'
import { db, logActivity, setSetting, type WritingAttempt } from '../lib/db'
import { useCardMap, useSetting } from '../lib/hooks'
import { review, type Grade } from '../lib/srs'
import { cardId, countWords, nextReview, sameAnswer, savePhrase, sentence, unsavePhrase, useDraft } from '../lib/en'
import type { Phrase } from '../data/en/phrases'
import type { Choice, Skill } from '../data/en/weeks'

export const SKILLS: Record<Skill, { name: string; color: string }> = {
  words: { name: 'Words and reading', color: '#FFE59A' },
  speaking: { name: 'Speaking', color: '#A9D3FF' },
  writing: { name: 'Writing', color: '#FFB5C1' },
}

/* ───────── Buttons and small parts ───────── */

export function Btn({ children, onClick, dark = false, className = '', ...rest }: { children: ReactNode; onClick: () => void; dark?: boolean; className?: string; 'aria-pressed'?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-11 items-center justify-center rounded-full border-2 border-ink px-5 py-2 text-sm font-bold disabled:opacity-40 ${
        dark ? 'bg-ink text-white hover:bg-[#2a2a2a]' : 'bg-white hover:bg-sand'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function EnSpeak({ text }: { text: string }) {
  return <SpeakButton text={text} lang="en-US" label="Listen" />
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="m-0 text-xl font-extrabold text-balance">{children}</h2>
}

export function CornerLink({ to, title, text, color }: { to: string; title: string; text: string; color: string }) {
  return (
    <Link to={to} className="card flex flex-[1_1_300px] items-center gap-4 px-7 py-6 no-underline transition-transform hover:-translate-y-0.5" style={{ background: color }}>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-xl font-extrabold">{title}</span>
        <span className="text-sm font-semibold text-[#3E3A36]">{text}</span>
      </span>
      <ArrowDot />
    </Link>
  )
}

/** "Save phrase" / "Saved": puts a phrase in the bank. A phrase that has been reviewed stays there. */
export function SaveButton({ p }: { p: Phrase }) {
  const card = useCardMap('vocab')?.get(cardId(p))
  const locked = !!card && card.reps > 0
  return (
    <Btn dark={!!card} aria-pressed={!!card} disabled={locked} onClick={() => void (card ? unsavePhrase(p) : savePhrase(p))}>
      {locked ? 'In your phrase bank' : card ? 'Saved' : 'Save phrase'}
    </Btn>
  )
}

export function PhraseRow({ p }: { p: Phrase }) {
  return (
    <li className="flex items-center gap-3 border-t-2 border-[#ECE6DF] py-3">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="font-extrabold">{p.phrase}</b>
        <span className="text-sm font-semibold text-muted">{p.meaning}</span>
        <span className="text-sm">{sentence(p)}</span>
      </span>
      <EnSpeak text={sentence(p)} />
      <SaveDot p={p} />
    </li>
  )
}

function SaveDot({ p }: { p: Phrase }) {
  const card = useCardMap('vocab')?.get(cardId(p))
  const locked = !!card && card.reps > 0
  return (
    <button
      type="button"
      aria-pressed={!!card}
      aria-label={card ? `${p.phrase}: saved` : `Save ${p.phrase}`}
      disabled={locked}
      onClick={() => void (card ? unsavePhrase(p) : savePhrase(p))}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${card ? 'border-mint bg-mint' : 'border-line bg-white hover:border-ink'}`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={card ? 'M5 12.5l4.5 4.5L19 7' : 'M12 5v14M5 12h14'} />
      </svg>
    </button>
  )
}

/* ───────── Practising phrases: cards, fill the gap, write your own ───────── */

type Mode = 'cards' | 'fill' | 'own'
const MODES: { id: Mode; name: string }[] = [
  { id: 'cards', name: 'Cards' },
  { id: 'fill', name: 'Fill the gap' },
  { id: 'own', name: 'Write your own' },
]
const GRADES: { g: Grade; name: string; bg: string }[] = [
  { g: 'again', name: 'Again', bg: '#FFB5C1' },
  { g: 'hard', name: 'Hard', bg: '#F2EDE7' },
  { g: 'good', name: 'Good', bg: '#B7E1D1' },
  { g: 'easy', name: 'Easy', bg: '#A9D3FF' },
]
const OWN: { g: WritingAttempt['grade']; srs: Grade; name: string; bg: string }[] = [
  { g: 'ok', srs: 'good', name: 'Correct', bg: '#B7E1D1' },
  { g: 'mid', srs: 'hard', name: 'Nearly', bg: '#FFE59A' },
  { g: 'bad', srs: 'again', name: 'Not yet', bg: '#FFB5C1' },
]

/** `items` is read once: give the component a new `key` to start another set. */
export function PhrasePractice({ items, empty }: { items: Phrase[]; empty: string }) {
  const mode = useSetting<Mode>('en.practiceMode', 'cards')
  const cards = useCardMap('vocab')
  const [queue, setQueue] = useState(items)
  const [pos, setPos] = useState(0)
  const [solid, setSolid] = useState(0)
  const [shown, setShown] = useState(false)
  const [text, setText] = useState('')
  const [hint, setHint] = useState(false)
  const busy = useRef(false)

  const p = queue[pos] as Phrase | undefined
  const card = p && cards?.get(cardId(p))
  const right = !!p && sameAnswer(text, p.gap)

  const clear = () => {
    setShown(false)
    setText('')
    setHint(false)
  }
  const grade = useCallback(
    async (g: Grade) => {
      if (!p || busy.current) return
      busy.current = true
      try {
        await review(cardId(p), 'en', 'vocab', g)
        if (g === 'again') setQueue((q) => [...q, p]) // comes back at the end of this set
        else setSolid((n) => n + 1)
        setPos((i) => i + 1)
        clear()
      } finally {
        busy.current = false
      }
    },
    [p],
  )
  const gradeOwn = async (o: (typeof OWN)[number]) => {
    if (!p || busy.current) return
    await db.writing.add({ exerciseId: `en:own:${p.id}`, answer: text.trim(), grade: o.g, at: Date.now() })
    await logActivity('en', 'writing', 1, 3)
    await grade(o.srs)
  }

  useEffect(() => {
    if (mode !== 'cards' || !p) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if ((e.target as HTMLElement).closest('input, textarea, button, a, summary, audio')) return
      if (!shown && e.code === 'Space') {
        e.preventDefault()
        setShown(true)
      }
      const n = Number(e.key)
      if (shown && n >= 1 && n <= 4) void grade(GRADES[n - 1].g)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, p, shown, grade])

  if (!items.length) return <p className="m-0 text-muted">{empty}</p>
  if (!p)
    return (
      <div className="flex flex-col items-center gap-3 rounded-[22px] bg-sand px-5 py-10 text-center">
        <span className="text-xl font-extrabold">Set finished</span>
        <span className="font-semibold">
          You went through {solid} {solid === 1 ? 'phrase' : 'phrases'}. Each one comes back when it is due.
        </span>
        <Btn
          onClick={() => {
            setQueue(items)
            setPos(0)
            setSolid(0)
            clear()
          }}
        >
          Go again
        </Btn>
      </div>
    )

  const box = 'flex min-h-[190px] flex-col items-center justify-center gap-2.5 rounded-[22px] bg-sand px-5 py-6 text-center'
  const count = (
    <span className="text-sm font-bold text-muted">
      {pos + 1} of {queue.length}
      {!card?.reps && ', new'}
    </span>
  )
  return (
    <div className="flex flex-col gap-4">
      <Tabs
        value={mode}
        onChange={(m) => {
          clear()
          void setSetting('en.practiceMode', m)
        }}
        items={MODES}
        label="Ways to practise"
      />

      {mode === 'cards' && (
        <>
          <div className={box}>
            {count}
            <span className="max-w-[36ch] text-lg font-bold">{p.meaning}</span>
            {shown && (
              <>
                <span className="text-3xl font-extrabold">{p.phrase}</span>
                <span className="font-semibold text-[#3E3A36]">{sentence(p)}</span>
                <EnSpeak text={sentence(p)} />
              </>
            )}
          </div>
          {shown ? (
            <div className="grid grid-cols-4 gap-2">
              {GRADES.map((g) => (
                <GradeButton key={g.g} name={g.name} note={nextReview(card, g.g)} bg={g.bg} onClick={() => void grade(g.g)} />
              ))}
            </div>
          ) : (
            <Btn className="self-center" onClick={() => setShown(true)}>
              Show the phrase
            </Btn>
          )}
        </>
      )}

      {mode === 'fill' && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (shown) void grade(right ? 'good' : 'again')
            else if (text.trim()) setShown(true)
          }}
        >
          <div className={box}>
            {count}
            <p className="m-0 max-w-[44ch] text-lg font-bold leading-loose">
              {p.before}{' '}
              <mark className="rounded-md border-2 border-ink box-decoration-clone px-2 py-0.5 font-extrabold text-ink" style={{ background: !shown ? '#FFFFFF' : right ? '#B7E1D1' : '#FFB5C1' }}>
                {shown ? p.gap : hint ? p.gap.split(' ').map((w) => `${w[0]}…`).join(' ') : '……'}
              </mark>
              {/^[.,?!:]/.test(p.after) ? '' : ' '}
              {p.after}
            </p>
            <span className="text-sm font-semibold text-[#3E3A36]">Meaning: {p.meaning}</span>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-extrabold">
            Type the missing words
            <input
              value={text}
              readOnly={shown}
              onChange={(e) => setText(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="rounded-[18px] border-2 border-line bg-white px-4 py-3 text-base font-semibold"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            {shown ? (
              <>
                <p role="status" className="m-0 flex-[1_1_220px] font-extrabold">
                  {right ? 'That’s it.' : `Not this time. You wrote “${text.trim()}”.`}
                </p>
                <EnSpeak text={sentence(p)} />
                <button className="min-h-11 rounded-full bg-ink px-5 py-2 text-sm font-bold text-white">Next phrase</button>
              </>
            ) : (
              <>
                <button className="min-h-11 rounded-full bg-ink px-5 py-2 text-sm font-bold text-white">Check</button>
                <Btn onClick={() => setHint(true)}>First letters</Btn>
              </>
            )}
          </div>
        </form>
      )}

      {mode === 'own' && (
        <>
          <div className={`${box} !min-h-[140px]`}>
            {count}
            <span className="text-3xl font-extrabold">{p.phrase}</span>
            <span className="font-semibold">{p.meaning}</span>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-extrabold">
            Write something true about you or Vietnam
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} className="resize-y rounded-[18px] border-2 border-line bg-white px-4 py-3 text-base font-semibold" />
          </label>
          {shown ? (
            <>
              <div className="flex items-center gap-3 rounded-[22px] bg-sky px-5 py-3.5">
                <p className="m-0 flex-1 font-bold">{sentence(p)}</p>
                <EnSpeak text={sentence(p)} />
              </div>
              <span className="text-sm font-extrabold">Did you use it correctly?</span>
              <div className="grid grid-cols-3 gap-2">
                {OWN.map((o) => (
                  <GradeButton key={o.g} name={o.name} note={nextReview(card, o.srs)} bg={o.bg} onClick={() => void gradeOwn(o)} />
                ))}
              </div>
            </>
          ) : (
            <Btn className="self-start" disabled={!text.trim()} onClick={() => setShown(true)}>
              Compare with an example
            </Btn>
          )}
        </>
      )}
    </div>
  )
}

function GradeButton({ name, note, bg, onClick }: { name: string; note: string; bg: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 flex-col items-center justify-center rounded-2xl border-2 border-transparent px-1 py-1.5 hover:border-ink" style={{ background: bg }}>
      <b className="text-sm font-extrabold">{name}</b>
      <span className="text-xs font-bold">{note}</span>
    </button>
  )
}

/* ───────── Choosing the right word ───────── */

export function ChoiceList({ items }: { items: Choice[] }) {
  const [picked, setPicked] = useState<Record<number, number>>({})
  const right = items.filter((q, i) => picked[i] === q.answer).length
  return (
    <>
      <ol className="m-0 flex list-none flex-col p-0">
        {items.map((q, i) => {
          const pick = picked[i]
          const told = pick != null
          const ok = pick === q.answer
          const tone = ok ? '#B7E1D1' : '#FFB5C1'
          return (
            <li key={i} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 border-t-2 border-[#ECE6DF] py-3.5">
              <span className="flex flex-[1_1_320px] flex-col gap-1">
                <span className="font-bold">
                  {q.before}{' '}
                  <mark className="rounded-md px-2 py-0.5 text-ink" style={{ background: told ? tone : '#F2EDE7' }}>
                    {told ? q.options[pick] : '?'}
                  </mark>
                  {/^[.,?!:]/.test(q.after) ? '' : ' '}
                  {q.after}
                </span>
                {told && (
                  <span className="text-sm font-semibold text-[#3E3A36]">
                    {ok ? 'Yes.' : 'Not quite.'} {ok ? q.why : 'Try another one.'}
                  </span>
                )}
              </span>
              <span className="flex flex-wrap gap-2">
                {q.options.map((o, j) => (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={pick === j}
                    onClick={() => setPicked((s) => ({ ...s, [i]: j }))}
                    className={`min-h-11 rounded-full border-2 px-4 py-2 text-sm font-bold ${pick === j ? 'border-ink' : 'border-line hover:border-ink'}`}
                    style={{ background: pick === j ? tone : '#FFFFFF' }}
                  >
                    {o}
                  </button>
                ))}
              </span>
            </li>
          )
        })}
      </ol>
      <p className="m-0 font-extrabold">
        {right} of {items.length} right
      </p>
    </>
  )
}

/* ───────── Writing ───────── */

export function DraftArea({ id, label, rows, target }: { id: string; label: string; rows: number; target?: number }) {
  const [value, set] = useDraft(id)
  const n = countWords(value)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-extrabold">
        {label}
      </label>
      <textarea id={id} value={value} onChange={(e) => set(e.target.value)} rows={rows} className="resize-y rounded-[18px] border-2 border-line bg-white px-4 py-3 text-base font-semibold leading-relaxed" />
      <span className="text-sm font-bold text-muted">
        {n} {n === 1 ? 'word' : 'words'}
        {target ? ` of ${target}` : ''}, saved as you type
      </span>
    </div>
  )
}

export function DraftLine({ id, start }: { id: string; start: string }) {
  const [value, set] = useDraft(id)
  return (
    <label className="flex flex-[1_1_240px] flex-col gap-1.5 font-extrabold">
      {start}…
      <input value={value} onChange={(e) => set(e.target.value)} placeholder="Finish the sentence" className="min-w-0 rounded-[18px] border-2 border-line bg-white px-4 py-3 text-base font-semibold placeholder:text-[#6B655F]" />
    </label>
  )
}

/** Ticks are kept in settings under `id`, as the list of ticked lines. */
export function Checks({ id, items }: { id: string; items: string[] }) {
  const on = useSetting<number[]>(id, [])
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {items.map((t, i) => (
        <li key={t}>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[18px] bg-sand px-4 py-2.5 text-sm font-semibold">
            <input
              type="checkbox"
              checked={on.includes(i)}
              onChange={() => void setSetting(id, on.includes(i) ? on.filter((x) => x !== i) : [...on, i])}
              className="mt-0.5 h-5 w-5 shrink-0 accent-ink"
            />
            {t}
          </label>
        </li>
      ))}
    </ul>
  )
}

/* ───────── Timer and recorder ───────── */

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function useCountdown(seconds: number, onEnd?: () => void) {
  const [left, setLeft] = useState(seconds)
  const [running, setRunning] = useState(false)
  const end = useRef(0)
  const done = useRef(onEnd)
  useEffect(() => {
    done.current = onEnd
  })
  useEffect(() => {
    if (!running) return
    // counts to a fixed moment, so a sleeping tab does not slow the clock down
    const t = setInterval(() => {
      const n = Math.max(0, Math.ceil((end.current - Date.now()) / 1000))
      setLeft(n)
      if (n === 0) {
        setRunning(false)
        done.current?.()
      }
    }, 250)
    return () => clearInterval(t)
  }, [running])
  const start = () => {
    const from = left || seconds
    end.current = Date.now() + from * 1000
    setLeft(from)
    setRunning(true)
  }
  const reset = () => {
    setRunning(false)
    setLeft(seconds)
  }
  return { left, running, start, pause: () => setRunning(false), reset }
}

const Clock = ({ left }: { left: number }) => (
  <span role="timer" className="min-w-[3em] text-3xl font-extrabold tabular-nums sm:text-[40px]">
    {clock(left)}
  </span>
)

export function Timer({ seconds }: { seconds: number }) {
  const t = useCountdown(seconds)
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Clock left={t.left} />
      <Btn dark onClick={t.running ? t.pause : t.start}>
        {t.running ? 'Pause' : t.left === 0 ? 'Again' : t.left === seconds ? 'Start' : 'Carry on'}
      </Btn>
      {t.left !== seconds && <Btn onClick={t.reset}>Reset</Btn>}
    </div>
  )
}

const MIME = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']

/** Records up to `seconds`, then keeps the newest take under `id`. */
export function Recorder({ id, seconds }: { id: string; seconds: number }) {
  const [state, setState] = useState<'idle' | 'asking' | 'on' | 'saving'>('idle')
  const [error, setError] = useState('')
  const rec = useRef<{ r: MediaRecorder; stream: MediaStream; from: number; drop: boolean } | null>(null)
  const alive = useRef(true)
  const saved = useRecording(id)
  const stop = useCallback(() => {
    const c = rec.current
    if (c && c.r.state !== 'inactive') c.r.stop()
  }, [])
  const t = useCountdown(seconds, stop)

  useEffect(() => {
    alive.current = true
    return () => {
      // leaving the page mid-recording: switch the microphone off and drop the take
      alive.current = false
      if (rec.current) {
        rec.current.drop = true
        stop()
      }
    }
  }, [stop])

  async function begin() {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('This browser cannot record. You can still use the clock.')
      t.start()
      return
    }
    setState('asking')
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      if (!alive.current) return
      setState('idle')
      setError('The microphone is off for this site. Allow it in your browser settings, then try again.')
      return
    }
    const off = () => stream.getTracks().forEach((x) => x.stop())
    if (!alive.current) return off()
    const mimeType = MIME.find((m) => MediaRecorder.isTypeSupported(m))
    const r = new MediaRecorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 64_000 })
    const chunks: BlobPart[] = []
    const cur = { r, stream, from: Date.now(), drop: false }
    rec.current = cur
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    r.onstop = async () => {
      off()
      rec.current = null
      if (cur.drop) return
      setState('saving')
      const blob = new Blob(chunks, { type: (r.mimeType || 'audio/mp4').split(';')[0] })
      try {
        if (!blob.size) throw new Error('empty')
        const first = !(await db.recordings.where('key').equals(id).count())
        await db.transaction('rw', db.recordings, async () => {
          const old = await db.recordings.where('key').equals(id).primaryKeys()
          await db.recordings.add({ key: id, blob, seconds: Math.round((Date.now() - cur.from) / 1000), createdAt: Date.now() })
          await db.recordings.bulkDelete(old)
        })
        if (first) await logActivity('en', 'lesson', 1, 3)
      } catch {
        setError('That take could not be saved. Please record it again.')
      }
      setState('idle')
      t.reset()
    }
    r.start(1000)
    setState('on')
    t.start()
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Clock left={t.left} />
        {state === 'on' ? (
          <Btn dark onClick={stop}>
            Stop and save
          </Btn>
        ) : (
          <Btn dark disabled={state !== 'idle'} onClick={() => void begin()}>
            {state === 'asking' ? 'Waiting for the microphone' : state === 'saving' ? 'Saving' : saved ? 'Record again' : 'Record'}
          </Btn>
        )}
        {state === 'on' && (
          <span className="flex items-center gap-2 rounded-full bg-pink px-4 py-2 text-sm font-extrabold" role="status">
            <span className="h-3 w-3 rounded-full bg-ink" /> Recording
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="m-0 text-sm font-bold">
          {error}
        </p>
      )}
      {saved && state === 'idle' && <Playback id={id} />}
      {saved && state === 'idle' && <span className="text-sm text-muted">Recording again replaces this take.</span>}
    </div>
  )
}

function useRecording(id: string) {
  return useLiveQuery(() => db.recordings.where('key').equals(id).last(), [id])
}

export function Playback({ id, fallback }: { id: string; fallback?: ReactNode }) {
  const rec = useRecording(id)
  const blob = rec?.blob
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : ''), [blob])
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])
  if (!url) return <>{fallback}</>
  return <audio controls preload="metadata" src={url} className="h-11 w-full max-w-[420px]" />
}

