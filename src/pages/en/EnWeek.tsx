import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { ArrowDot, BackLink, Card, PillLink } from '../../components/ui'
import { Btn, Checks, ChoiceList, DraftArea, DraftLine, EnSpeak, H2, PhrasePractice, PhraseRow, Playback, Recorder, SaveButton, SKILLS, Timer } from '../../components/en'
import { DAYS, LESSONS, WEEKS, type WeekLesson } from '../../data/en/weeks'
import { cardId, daysDone, finishDay, getPhrase, sentence, warmUp } from '../../lib/en'
import { db, setSetting, type Card as SrsCard } from '../../lib/db'
import { useCardMap, useSetting } from '../../lib/hooks'
import { useLessonFlags } from '../../lib/progress'

const CARD = 'flex min-w-0 flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7'
const Row = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-stretch gap-5">{children}</div>
const Text = ({ children }: { children: ReactNode }) => <p className="m-0 max-w-[68ch] leading-relaxed text-[#3E3A36]">{children}</p>
const Small = ({ children }: { children: ReactNode }) => <p className="m-0 text-sm text-muted">{children}</p>

export default function EnWeek() {
  const n = Number(useParams().n)
  const lesson = LESSONS[n] as WeekLesson | undefined
  const info = WEEKS.find((w) => w.n === n)
  if (!lesson || !info)
    return (
      <Card className="flex flex-col items-start gap-5 px-6 py-8 sm:px-9">
        <BackLink to="/en">English</BackLink>
        <h1 className="m-0 text-3xl font-extrabold">{info ? `“${info.question}”` : 'There is no such week'}</h1>
        <Text>{info ? 'This week’s lessons are still being written.' : 'Everyday English has eight weeks.'}</Text>
        <PillLink to="/en">See all weeks</PillLink>
      </Card>
    )
  return <Week key={n} lesson={lesson} question={info.question} topic={info.topic} />
}

function Week({ lesson, question, topic }: { lesson: WeekLesson; question: string; topic: string }) {
  const flags = useLessonFlags()
  const cards = useCardMap('vocab')
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const done = daysDone(flags, lesson.n)
  const asked = Number(params.get('day'))
  const firstOpen = DAYS.findIndex((_, i) => !done.includes(i))
  const day = asked >= 1 && asked <= 7 ? asked - 1 : Math.max(0, firstOpen)

  // keep the day in the address, so finishing it or reloading does not jump elsewhere
  const loaded = !!flags
  useEffect(() => {
    if (loaded && !asked) setParams({ day: String(day + 1) }, { replace: true })
  }, [loaded, asked, day, setParams])

  const hour = useRef<HTMLElement>(null)
  const goDay = (i: number) => {
    setParams({ day: String(i + 1) })
    // off the "Finish" button, or the space bar meant for the first card would finish the next day too
    hour.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
  async function finish() {
    await finishDay(lesson.n, day)
    if (day < 6) goDay(day + 1)
    else {
      navigate('/en')
      window.scrollTo(0, 0)
    }
  }
  if (!flags || !cards) return null
  const Day = [Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday][day]

  return (
    <>
      <Card className={CARD}>
        <BackLink to="/en">English</BackLink>
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-3xl font-extrabold leading-tight text-balance sm:text-[40px]">“{question}”</h1>
          <Small>
            Week {lesson.n} of 8 in Everyday English: {topic.toLowerCase()}
          </Small>
        </div>
        <div role="tablist" aria-label="Days of the week" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {DAYS.map((d, i) => {
            const on = i === day
            const ok = done.includes(i)
            return (
              <button
                key={d.short}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => goDay(i)}
                className={`flex min-h-[62px] min-w-0 flex-col items-start rounded-[18px] border-2 px-3.5 py-2 text-left ${
                  on ? 'border-ink bg-ink text-white' : ok ? 'border-mint bg-mint hover:border-ink' : 'border-line bg-white hover:border-ink'
                }`}
              >
                <span className="flex items-center gap-1.5 font-extrabold">
                  {d.short}
                  {ok && (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="done">
                      <path d="M5 12.5l4.5 4.5L19 7" />
                    </svg>
                  )}
                </span>
                <span className="text-xs font-bold leading-snug">{d.title}</span>
              </button>
            )
          })}
        </div>
      </Card>

      <section ref={hour} tabIndex={-1} aria-label="Today’s hour" className="outline-none flex flex-wrap gap-1.5">
        {DAYS[day].parts.map((p) => (
          <div key={p.label} className="flex flex-col rounded-[22px] px-4 py-3" style={{ flex: `${p.min} 1 130px`, background: SKILLS[p.skill].color }}>
            <b className="text-lg font-extrabold">{p.min} min</b>
            <span className="text-sm font-bold leading-snug">{p.label}</span>
          </div>
        ))}
      </section>

      {day > 0 && <WarmUp key={`w${day}`} cards={cards} lesson={lesson} />}
      <Day key={day} l={lesson} goDay={goDay} />

      <button type="button" onClick={() => void finish()} className="mb-2 inline-flex items-center gap-3 self-center rounded-full bg-ink py-3 pl-6 pr-3 text-sm font-bold text-white hover:bg-[#2a2a2a]">
        {day < 6 ? `${done.includes(day) ? 'Go' : `Finish ${DAYS[day].short}, go`} to ${DAYS[day + 1].short}` : done.includes(6) ? 'Back to all weeks' : `Finish week ${lesson.n}`} <ArrowDot />
      </button>
    </>
  )
}

function WarmUp({ cards, lesson }: { cards: Map<string, SrsCard>; lesson: WeekLesson }) {
  const [items] = useState(() => warmUp(cards, lesson.phraseIds))
  return (
    <Card className={CARD}>
      <H2>Warm up with your phrases</H2>
      <Small>What is due today, anything from Monday you have not met yet, then five new ones.</Small>
      <PhrasePractice items={items} empty="You know every phrase here. Go straight on to today’s lesson." />
    </Card>
  )
}

interface DayProps {
  l: WeekLesson
  goDay: (i: number) => void
}

/* ───────── Monday: read and collect ───────── */

const tint = (saved: boolean, on: boolean) => (on ? '#A9D3FF' : saved ? '#B7E1D1' : '#FFE59A')

function Monday({ l }: DayProps) {
  const cards = useCardMap('vocab')
  const [cur, setCur] = useState(l.phraseIds[0])
  const p = getPhrase(cur)
  const saved = l.phraseIds.filter((id) => cards?.has(cardId(getPhrase(id)))).length
  const plain = l.reading.paragraphs.join(' ').replace(/\[\[[^|]+\|([^\]]+)\]\]/g, '$1')
  const lookup = (
    <>
      <div className="flex items-center justify-between gap-3">
        <b className="text-xl font-extrabold">{p.phrase}</b>
        <EnSpeak text={sentence(p)} />
      </div>
      <span className="font-bold">{p.meaning}.</span>
      <span>{sentence(p)}</span>
      <div className="flex flex-wrap items-center gap-3">
        <SaveButton p={p} />
        <span className="text-sm font-bold text-[#4A3B00]">
          {saved} of {l.phraseIds.length} saved
        </span>
      </div>
    </>
  )
  return (
    <>
      <Card className={CARD}>
        <H2>First, record your “before”</H2>
        <Text>Talk about yourself for one minute. No notes and no second try. On Sunday you will play it back next to Friday’s talk.</Text>
        <Recorder id={`w${l.n}:before`} seconds={60} />
      </Card>
      <Row>
        <Card className={`${CARD} flex-[999_1_540px]`}>
          <div className="flex items-center justify-between gap-3">
            <H2>{l.reading.title}</H2>
            <EnSpeak text={plain} />
          </div>
          <Small>Tap a highlighted phrase to look it up. Save the ones you want to keep.</Small>
          {l.reading.paragraphs.map((t, i) => (
            <div key={i} className="flex flex-col gap-3">
              <p className="m-0 max-w-[66ch] leading-[1.9]">
                {t.split(/(\[\[.*?\]\])/).map((s, j) => {
                  const m = s.match(/^\[\[(.*?)\|(.*?)\]\]$/)
                  if (!m) return s
                  return (
                    <button
                      key={j}
                      type="button"
                      aria-pressed={cur === m[1]}
                      onClick={() => setCur(m[1])}
                      className="inline rounded-md box-decoration-clone px-1.5 text-left font-extrabold"
                      style={{ background: tint(!!cards?.has(`e:${m[1]}`), cur === m[1]) }}
                    >
                      {m[2]}
                    </button>
                  )
                })}
              </p>
              {t.includes(`[[${cur}|`) && <div className="flex flex-col gap-2 rounded-[22px] bg-sun px-4 py-4 lg:hidden">{lookup}</div>}
            </div>
          ))}
        </Card>
        <Card className={`${CARD} flex-[1_1_300px] !bg-sun max-lg:hidden`}>
          <div className="sticky top-6 flex flex-col gap-4">{lookup}</div>
        </Card>
      </Row>
      <Card className={CARD}>
        <H2>Make three of them true for you</H2>
        <Small>You will meet these lines again in Friday’s talk.</Small>
        <div className="flex flex-wrap gap-4">
          {l.mine.map((m) => (
            <DraftLine key={m.id} id={`en.w${l.n}.mine.${m.id}`} start={m.start} />
          ))}
        </div>
      </Card>
    </>
  )
}

/* ───────── Tuesday: sound natural ───────── */

function Tuesday({ l }: DayProps) {
  const [open, setOpen] = useState<number[]>([])
  const [hide, setHide] = useState(false)
  return (
    <>
      <Card className={CARD}>
        <H2>What the textbook says, what people say</H2>
        <Small>Say your own natural version first, then tap to compare.</Small>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {l.pairs.map((p, i) => {
            const on = open.includes(i)
            return (
              <button
                key={p.textbook}
                type="button"
                aria-expanded={on}
                onClick={() => setOpen((o) => (on ? o.filter((x) => x !== i) : [...o, i]))}
                className={`flex min-h-[120px] flex-col justify-center gap-2 rounded-[22px] border-2 px-5 py-4 text-left hover:border-ink ${on ? 'border-mint bg-mint' : 'border-line bg-white'}`}
              >
                <span className="font-semibold text-muted">{p.textbook}</span>
                {on && <span className="text-lg font-extrabold leading-snug">{p.natural}</span>}
                {on && <span className="text-sm font-semibold text-[#3E3A36]">{p.note}</span>}
              </button>
            )
          })}
        </div>
      </Card>
      <Row>
        <Card className={`${CARD} flex-[1_1_380px]`}>
          <H2>Small words that buy you time</H2>
          <ul className="m-0 flex list-none flex-col p-0">
            {l.fillers.map((f) => (
              <li key={f.phrase} className="flex items-center gap-3 border-t-2 border-[#ECE6DF] py-3">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <b className="font-extrabold">{f.phrase}</b>
                  <span className="text-sm font-semibold text-muted">{f.meaning}</span>
                  <span className="text-sm">{f.example}</span>
                </span>
                <EnSpeak text={f.example} />
              </li>
            ))}
          </ul>
        </Card>
        <Card className={`${CARD} flex-[1_1_380px]`}>
          <H2>Phrasal verbs and idioms</H2>
          <ul className="m-0 flex list-none flex-col p-0">
            {l.idiomIds.map((id) => (
              <PhraseRow key={id} p={getPhrase(id)} />
            ))}
          </ul>
        </Card>
      </Row>
      <Card className={CARD}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <H2>{l.dialogue.title}</H2>
          <Btn aria-pressed={hide} onClick={() => setHide(!hide)}>
            {hide ? 'Show my lines' : 'Hide my lines'}
          </Btn>
        </div>
        <Small>Read it once, then hide your lines and answer {l.dialogue.partner} out loud.</Small>
        <div className="flex flex-col gap-2.5">
          {l.dialogue.lines.map((x) => {
            const you = x.who === 'you'
            return (
              <div key={x.text} className={`flex max-w-[min(92%,640px)] items-center gap-2.5 ${you ? 'self-end' : 'self-start'}`}>
                <p className={`m-0 rounded-[22px] px-4 py-3 font-semibold ${you ? `rounded-br-[6px] ${hide ? 'bg-sun' : 'bg-sky'}` : 'rounded-bl-[6px] bg-sand'}`}>{you && hide ? 'Your turn. Say it out loud.' : x.text}</p>
                {!you && <EnSpeak text={x.text} />}
              </div>
            )
          })}
        </div>
      </Card>
    </>
  )
}

/* ───────── Wednesday: quick answers ───────── */

const RATES = [
  { id: 'smooth', name: 'Smooth', bg: '#B7E1D1' },
  { id: 'nearly', name: 'Nearly there', bg: '#FFE59A' },
  { id: 'again', name: 'Try again', bg: '#FFB5C1' },
]

function Wednesday({ l }: DayProps) {
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const key = `en.w${l.n}.rates`
  const rates = useSetting<Record<string, string>>(key, {})
  const q = l.questions[i]
  const color = (n: number) => RATES.find((r) => r.id === rates[n])?.bg
  return (
    <Row>
      <Card className={`${CARD} flex-[999_1_500px]`}>
        <div role="tablist" aria-label="Questions" className="flex gap-2">
          {l.questions.map((x, n) => (
            <button
              key={x.q}
              type="button"
              role="tab"
              aria-selected={i === n}
              aria-label={`Question ${n + 1}`}
              onClick={() => {
                setI(n)
                setOpen(false)
              }}
              className={`h-12 w-12 rounded-full border-2 font-extrabold ${i === n ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
              style={i !== n && color(n) ? { background: color(n), borderColor: color(n) } : undefined}
            >
              {n + 1}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="m-0 text-2xl font-extrabold leading-tight text-balance sm:text-3xl">{q.q}</h2>
          <EnSpeak text={q.q} />
        </div>
        <Text>Answer in about 30 seconds: say it, give a reason, add one detail. Then listen back and try once more.</Text>
        <Recorder key={i} id={`w${l.n}:q${i + 1}`} seconds={30} />
        <span className="text-sm font-extrabold">How did that feel?</span>
        <div className="flex flex-wrap gap-2">
          {RATES.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={rates[i] === r.id}
              onClick={() => void setSetting(key, { ...rates, [i]: r.id })}
              className={`min-h-11 flex-[1_1_110px] rounded-full border-2 px-4 py-2 text-sm font-bold ${rates[i] === r.id ? 'border-ink' : 'border-transparent hover:border-ink'}`}
              style={{ background: r.bg }}
            >
              {r.name}
            </button>
          ))}
        </div>
      </Card>
      <Card className={`${CARD} flex-[1_1_300px] !bg-sky`}>
        <H2>Need a push?</H2>
        <div className="flex flex-wrap gap-2">
          {q.use.map((u) => (
            <span key={u} className="rounded-full bg-white px-4 py-2 text-sm font-bold">
              {u}
            </span>
          ))}
        </div>
        {open ? (
          <>
            <p className="m-0 font-semibold leading-relaxed">{q.sample}</p>
            <EnSpeak text={q.sample} />
          </>
        ) : (
          <Btn className="self-start" onClick={() => setOpen(true)}>
            Show a sample answer
          </Btn>
        )}
      </Card>
    </Row>
  )
}

/* ───────── Thursday: words, then a paragraph ───────── */

function Thursday({ l }: DayProps) {
  const w = l.wordTheme
  return (
    <>
      <Card className={CARD}>
        <H2>{w.title}</H2>
        <Small>Tap the plus to add a word to your phrase bank.</Small>
        <ul className="m-0 grid list-none grid-cols-1 gap-x-9 p-0 lg:grid-cols-2">
          {w.ids.map((id) => (
            <PhraseRow key={id} p={getPhrase(id)} />
          ))}
        </ul>
      </Card>
      <Card className={CARD}>
        <H2>Which one fits?</H2>
        <ChoiceList items={w.quiz} />
      </Card>
      <Card className={CARD}>
        <H2>Say it, then prove it</H2>
        <Text>{w.tip}</Text>
        <div className="grid gap-3 lg:grid-cols-3">
          {w.examples.map((e) => (
            <div key={e.claim} className="flex flex-col gap-1 rounded-[22px] bg-sand px-5 py-4">
              <b className="text-lg font-extrabold leading-snug">{e.claim}</b>
              <span className="font-semibold text-[#3E3A36]">{e.proof}</span>
            </div>
          ))}
        </div>
      </Card>
      <Row>
        <Card className={`${CARD} flex-[999_1_500px]`}>
          <H2>{l.paragraph.title}</H2>
          <Small>{l.paragraph.hint}</Small>
          <DraftArea id={`en.w${l.n}.paragraph`} label="Your paragraph" rows={8} target={80} />
        </Card>
        <Card className={`${CARD} flex-[1_1_300px]`}>
          <H2>Before you finish</H2>
          <Checks id={`en.w${l.n}.ck.paragraph`} items={l.paragraph.checks} />
        </Card>
      </Row>
    </>
  )
}

/* ───────── Friday: the two-minute talk ───────── */

function Friday({ l }: DayProps) {
  const mine = useLiveQuery(async () => {
    const rows = await db.settings.bulkGet(l.mine.map((m) => `en.w${l.n}.mine.${m.id}`))
    return l.mine
      .map((m, i) => [m.start, String(rows[i]?.value ?? '').trim()])
      .filter(([, v]) => v)
      .map(([s, v]) => `${s} ${v.replace(/\.$/, '')}.`)
  }, [l])
  return (
    <>
      <Row>
        <Card className={`${CARD} flex-[1_1_380px] !bg-sky`}>
          <H2>{l.talk.title}</H2>
          <div className="font-semibold leading-relaxed">
            You should say:
            <ul className="my-1 list-disc pl-6">
              {l.talk.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            {l.talk.last}
          </div>
          {!!mine?.length && (
            <div className="flex flex-col gap-1 rounded-[22px] bg-white/60 px-5 py-4">
              <b className="text-sm font-extrabold">Your lines from Monday</b>
              {mine.map((m) => (
                <span key={m} className="font-semibold">
                  {m}
                </span>
              ))}
            </div>
          )}
        </Card>
        <Card className={`${CARD} flex-[1_1_380px]`}>
          <H2>One minute to plan</H2>
          <Timer seconds={60} />
          <DraftArea id={`en.w${l.n}.notes`} label="Notes: single words, not sentences" rows={5} />
        </Card>
      </Row>
      <Row>
        <Card className={`${CARD} flex-[1_1_380px]`}>
          <H2>First take</H2>
          <Text>Keep going for the full two minutes, even if you repeat yourself. Then listen back.</Text>
          <Recorder id={`w${l.n}:take1`} seconds={120} />
          <Checks id={`en.w${l.n}.ck.talk`} items={l.talk.checks} />
        </Card>
        <Card className={`${CARD} flex-[1_1_380px]`}>
          <H2>Second take</H2>
          <Text>Fix one thing from your list. Just one. Then talk again.</Text>
          <Recorder id={`w${l.n}:take2`} seconds={120} />
        </Card>
      </Row>
    </>
  )
}

/* ───────── Saturday: the essay ───────── */

function Saturday({ l }: DayProps) {
  return (
    <>
      <Card className={`${CARD} !bg-pink`}>
        <span className="text-sm font-extrabold text-[#4A2830]">IELTS-style essay, 250 words</span>
        <h2 className="m-0 max-w-[62ch] text-lg font-extrabold leading-relaxed">{l.essay.prompt}</h2>
      </Card>
      <Row>
        <Card className={`${CARD} flex-[999_1_500px]`}>
          <H2>Your essay</H2>
          <Timer seconds={2400} />
          <DraftArea id={`en.w${l.n}.essay`} label="Write here" rows={16} target={250} />
        </Card>
        <Card className={`${CARD} flex-[1_1_300px]`}>
          <H2>A plan that works</H2>
          <ol className="m-0 flex list-none flex-col gap-3.5 p-0">
            {l.essay.plan.map((s) => (
              <li key={s.name} className="flex flex-col gap-0.5">
                <span className="flex justify-between gap-3">
                  <b className="font-extrabold">{s.name}</b>
                  <span className="whitespace-nowrap text-sm font-bold text-muted">{s.words} words</span>
                </span>
                <span className="text-sm text-[#3E3A36]">{s.tip}</span>
              </li>
            ))}
          </ol>
          <h3 className="m-0 mt-1 font-extrabold">Useful for this topic</h3>
          <div className="flex flex-wrap gap-2">
            {l.essay.useful.map((u) => (
              <span key={u} className="rounded-full bg-sand px-4 py-2 text-sm font-bold">
                {u}
              </span>
            ))}
          </div>
        </Card>
      </Row>
    </>
  )
}

/* ───────── Sunday: fix and review ───────── */

function Sunday({ l, goDay }: DayProps) {
  const essay = useSetting<string>(`en.w${l.n}.essay`, '')
  const next = WEEKS.find((w) => w.n === l.n + 1)
  const none = <span className="text-sm font-semibold">Not recorded yet</span>
  return (
    <>
      <Card className={CARD}>
        <H2>Read your essay once for each question</H2>
        <Small>One problem at a time is how you catch the small ones.</Small>
        <Checks id={`en.w${l.n}.ck.fix`} items={l.fixes} />
      </Card>
      <Row>
        <Card className={`${CARD} flex-[1_1_380px]`}>
          <H2>First draft</H2>
          {essay.trim() ? (
            <p className="m-0 whitespace-pre-wrap leading-relaxed">{essay}</p>
          ) : (
            <>
              <Text>Your Saturday essay will appear here.</Text>
              <Btn className="self-start" onClick={() => goDay(5)}>
                Go to Saturday
              </Btn>
            </>
          )}
        </Card>
        <Card className={`${CARD} flex-[1_1_380px]`}>
          <H2>Rewrite</H2>
          <DraftArea id={`en.w${l.n}.rewrite`} label="Better version" rows={14} target={250} />
        </Card>
      </Row>
      <Card className={CARD}>
        <H2>Hear the difference</H2>
        <div className="grid gap-3 lg:grid-cols-2">
          {[
            { id: 'before', name: 'Before', note: 'Monday, one minute', bg: 'bg-sand' },
            { id: 'take2', name: 'After', note: 'Friday, second take', bg: 'bg-sky' },
          ].map((r) => (
            <div key={r.id} className={`flex flex-col gap-2.5 rounded-[22px] px-5 py-4 ${r.bg}`}>
              <b className="text-lg font-extrabold">{r.name}</b>
              <span className="text-sm font-semibold">{r.note}</span>
              <Playback id={`w${l.n}:${r.id}`} fallback={none} />
            </div>
          ))}
        </div>
      </Card>
      {next && (
        <Card className={`${CARD} !bg-mint`}>
          <H2>Next week: “{next.question}”</H2>
          <Text>
            {next.topic}. You will talk about {next.talk[0].toLowerCase() + next.talk.slice(1)}.
          </Text>
        </Card>
      )}
    </>
  )
}
