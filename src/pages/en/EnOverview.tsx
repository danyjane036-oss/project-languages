import { useState } from 'react'
import { Bar, Card, LANG_COLOR, PillLink } from '../../components/ui'
import { Blob } from '../../components/Mascot'
import { CornerLink, H2, SKILLS } from '../../components/en'
import { Corner, CornerJump } from '../../components/Corner'
import { DAYS, WEEKS, WORK_WEEKS } from '../../data/en/weeks'
import { currentWeek, daysDone, duePhrases } from '../../lib/en'
import { useCardMap } from '../../lib/hooks'
import { useLessonFlags } from '../../lib/progress'

const TRACKS = [
  { id: 'life', name: 'Everyday English', note: '8 weeks, on now' },
  { id: 'work', name: 'Work English', note: 'Later, when a job needs it' },
] as const

function Bubble({ q, note, on, done, onClick }: { q: string; note: string; on: boolean; done?: boolean; onClick?: () => void }) {
  const cls = `flex min-h-[128px] flex-col justify-between gap-3 rounded-[24px] rounded-bl-[6px] border-2 px-4 py-3.5 text-left ${
    on ? 'border-ink bg-sky' : done ? 'border-mint bg-mint' : 'border-line bg-white'
  }`
  const body = (
    <>
      <span className="text-lg font-extrabold leading-snug">“{q}”</span>
      <span className="text-xs font-bold text-muted">{note}</span>
    </>
  )
  return onClick ? (
    <button type="button" aria-pressed={on} onClick={onClick} className={`${cls} hover:border-ink`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  )
}

const GRID = 'grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fit,minmax(235px,1fr))]'

export default function EnOverview() {
  const flags = useLessonFlags()
  const cards = useCardMap('vocab')
  const [track, setTrack] = useState<(typeof TRACKS)[number]['id']>('life')
  const now = currentWeek(flags)
  const [picked, setPicked] = useState<number | null>(null)
  const sel = WEEKS[(picked ?? now) - 1]
  const cur = WEEKS[now - 1]
  const done = daysDone(flags, now)
  const next = DAYS.findIndex((_, i) => !done.includes(i))
  const due = cards ? duePhrases(cards).length : 0

  return (
    <>
      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[2_1_480px] flex-col gap-5 px-6 py-6 sm:px-9 sm:py-8">
          <div className="flex items-center gap-4">
            <Blob color={LANG_COLOR.en} size={72} />
            <h1 className="m-0 text-[40px] font-extrabold leading-tight">English</h1>
          </div>
          <p className="m-0 max-w-[620px] leading-relaxed text-[#3E3A36]">
            Pick one short track and give it an hour a day. When your life or your job changes, start another. Nothing you have learned gets lost.
          </p>
          <div className="mt-auto flex flex-wrap gap-2.5" role="tablist" aria-label="Choose a track">
            {TRACKS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={track === t.id}
                onClick={() => setTrack(t.id)}
                className={`flex flex-[1_1_200px] flex-col items-start rounded-[20px] border-2 px-5 py-3 text-left ${
                  track === t.id ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'
                }`}
              >
                <span className="text-lg font-extrabold">{t.name}</span>
                <span className="text-xs font-bold">{t.note}</span>
              </button>
            ))}
          </div>
          <CornerJump lang="en" />
        </Card>
        <Card className="flex flex-[1_1_380px] flex-col gap-4 !bg-sky px-7 py-7">
          <span className="text-sm font-extrabold text-[#1F3A57]">Week {cur.n} of 8</span>
          <span className="text-3xl font-extrabold leading-tight text-balance sm:text-[40px]">“{cur.question}”</span>
          <div className="flex items-center gap-3">
            <div className="flex-1 rounded-full bg-white/60">
              <Bar pct={(done.length / DAYS.length) * 100} />
            </div>
            <span className="text-sm font-extrabold">{done.length} of 7 days</span>
          </div>
          <div className="mt-auto">
            <PillLink to={`/en/week/${cur.n}`}>{next < 0 ? 'Look back at this week' : done.length ? `Carry on with ${DAYS[next].short}` : 'Start Monday'}</PillLink>
          </div>
        </Card>
      </div>

      {track === 'life' ? (
        <Card className="flex flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7">
          <H2>Eight questions people will ask you</H2>
          <p className="m-0 text-sm text-muted">Each week answers one of them. Tap a question to see what you will talk and write about.</p>
          <div className={GRID}>
            {WEEKS.map((w) => (
              <Bubble key={w.n} q={w.question} note={`Week ${w.n}: ${w.topic}`} on={sel.n === w.n} done={daysDone(flags, w.n).length === DAYS.length} onClick={() => setPicked(w.n)} />
            ))}
          </div>
          <div className="flex flex-col gap-4 rounded-[22px] bg-sand px-5 py-5">
            <h3 className="m-0 text-lg font-extrabold">
              Week {sel.n}: {sel.topic}
            </h3>
            <dl className="m-0 flex flex-wrap gap-x-7 gap-y-4">
              {[
                ['Two-minute talk', sel.talk],
                ['Essay', sel.essay],
                ['Words', sel.words],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-[1_1_220px] flex-col gap-0.5">
                  <dt className="text-xs font-extrabold text-muted">{k}</dt>
                  <dd className="m-0 font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            {sel.ready ? (
              <div>
                <PillLink to={`/en/week/${sel.n}`}>Open week {sel.n}</PillLink>
              </div>
            ) : (
               <span className="text-sm font-bold text-muted">This week’s lessons are still being written.</span>
            )}
          </div>
        </Card>
      ) : (
        <Card className="flex flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7">
          <H2>Work English is ready when you are</H2>
          <p className="m-0 max-w-[720px] leading-relaxed text-[#3E3A36]">
            It keeps the same seven-day week and swaps the topics. The first six questions suit most offices. The rest come from your own field, so they wait until you have one.
          </p>
          <div className={GRID}>
            {WORK_WEEKS.map((w, i) => (
              <Bubble key={w.question} q={w.question} note={`Week ${i + 1}: ${w.topic}`} on={false} />
            ))}
          </div>
          <div className="flex flex-col gap-1 rounded-[22px] border-2 border-dashed border-[#8A837C] px-5 py-5">
            <h3 className="m-0 text-lg font-extrabold">Your field</h3>
            <p className="m-0 text-sm text-muted">Two to four extra weeks built from real material: your emails, your product, the words your team uses.</p>
          </div>
        </Card>
      )}

      <nav aria-label="Open any time" className="flex flex-wrap gap-5">
        <CornerLink to="/en/vocabulary" title="Vocabulary" color={LANG_COLOR.mix} text={due ? `${due} ${due === 1 ? 'phrase is' : 'phrases are'} due. Review, fill gaps, write your own.` : 'Everyday phrases by theme. Review, fill gaps, write your own.'} />
        <CornerLink to="/en/grammar" title="Grammar" color={LANG_COLOR.zh} text="Empty for now. It fills up with the points you ask for." />
      </nav>

      <Corner lang="en" />

      <Card className="flex flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7">
        <H2>Your week, one hour a day</H2>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {Object.values(SKILLS).map((s) => (
            <span key={s.name} className="flex items-center gap-2 text-xs font-bold">
              <span className="h-3.5 w-3.5 rounded-full" style={{ background: s.color }} /> {s.name}
            </span>
          ))}
        </div>
        <ol className="m-0 flex list-none flex-col p-0">
          {DAYS.map((d) => (
            <li key={d.short} className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t-2 border-[#ECE6DF] py-3">
              <span className="flex flex-[1_1_270px] gap-3 text-sm">
                <b className="w-[3em] shrink-0 font-extrabold">{d.short}</b>
                <span className="font-semibold">{d.overview}</span>
              </span>
              <span role="img" aria-label={d.parts.map((p) => `${p.min} minutes ${SKILLS[p.skill].name.toLowerCase()}`).join(', ')} className="flex h-8 flex-[2_1_260px] gap-1">
                {d.parts.map((p) => (
                  <span key={p.label} className="flex min-w-0 items-center justify-center rounded-full text-xs font-extrabold" style={{ flex: `${p.min} 1 0`, background: SKILLS[p.skill].color }}>
                    {p.min}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
      </Card>
    </>
  )
}
