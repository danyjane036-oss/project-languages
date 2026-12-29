import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ArrowDot, BackLink, Card, SpeakButton, Switch } from '../../components/ui'
import { FuriToggle, MarkText, Tabs } from '../../components/topics'
import { Furi, MapIcon, Mixed } from '../../components/map'
import { db, logActivity, setSetting } from '../../lib/db'
import { POS_TEXT, type Pos } from '../../lib/ja'
import { CITY_AREAS, CITY_SHAPES, mapFlagId, stopOf, useMapProgress, wordCount, type MapArea, type MapPattern, type MapTalk } from '../../lib/map'
import { setLessonFlag } from '../../lib/progress'
import { plainText, speak } from '../../lib/speech'
import Placeholder from '../Placeholder'

type Tab = 'words' | 'patterns' | 'talk'
const TABS: { id: Tab; name: string }[] = [
  { id: 'words', name: 'Từ vựng' },
  { id: 'patterns', name: 'Mẫu câu' },
  { id: 'talk', name: 'Nhập vai' },
]

const posOfClass = (cls: string): Pos => (cls === 'N' ? 'n' : cls.startsWith('V') ? 'v' : cls === 'Adv' ? 'd' : 'a')
/** Câu có tiếng Nhật thì hiện bằng font Nhật và có nút nghe; lựa chọn tiếng Việt thì không. */
const isJa = (t: string) => /[ぁ-んァ-ン]/.test(plainText(t)) && !/[a-zà-ỹ]{2}.*\s[a-zà-ỹ]/i.test(t)

export default function MapAreaPage() {
  const { city = '', area = '' } = useParams()
  const a = CITY_AREAS[city]?.find((x) => x.id === area)
  return a ? <Area key={`${city}/${area}`} city={city} area={a} /> : <Placeholder lang="404" />
}

function Area({ city, area }: { city: string; area: MapArea }) {
  const [tab, setTab] = useState<Tab>('words')
  const stop = stopOf(city)!
  const shape = CITY_SHAPES[city].find((w) => w.id === area.ward)!
  const [x0, y0, x1, y1] = shape.box!
  const go = (t: Tab) => {
    setTab(t)
    window.scrollTo({ top: 0 })
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-2">
        <BackLink to={`/ja/map/${city}`}>{stop.name}</BackLink>
        <FuriToggle />
      </div>
      <section className="grid grid-cols-[minmax(0,1fr)_36%] overflow-hidden rounded-[28px] bg-sky">
        <div className="flex flex-col justify-center gap-1 py-6 pl-6 sm:pl-9">
          <h1 className="m-0 text-balance text-2xl font-extrabold sm:text-3xl">{area.theme}</h1>
          <span className="text-2xl font-bold leading-[1.7]">
            <Furi text={area.ja} />
          </span>
          <span className="text-sm font-extrabold">
            {area.name}, {stop.name}
          </span>
        </div>
        <div className="relative flex items-center justify-center p-4">
          <svg viewBox={`${x0 - 2} ${y0 - 2} ${x1 - x0 + 4} ${y1 - y0 + 4}`} className="h-40 w-full" aria-hidden="true">
            <path d={shape.d} stroke="#111" strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" className="fill-paper" />
          </svg>
          <span className="absolute flex h-16 w-16 items-center justify-center rounded-full border-2 border-ink bg-sun">
            <MapIcon icon={area.icon} size={36} />
          </span>
        </div>
      </section>
      <Card className="flex flex-col gap-4 px-5 py-5 sm:px-8">
        <p className="m-0 text-sm leading-relaxed">
          <Mixed text={area.tip} />
        </p>
        <Tabs value={tab} onChange={setTab} items={TABS} label="Phần học" />
      </Card>
      {tab === 'words' && <Words area={area} onNext={() => go('patterns')} />}
      {tab === 'patterns' && <Patterns area={area} onNext={() => go('talk')} />}
      {tab === 'talk' && <Talk city={city} area={area} />}
    </>
  )
}

function NextButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button onClick={onClick} className="inline-flex items-center gap-3 self-end rounded-full bg-ink py-3 pl-6 pr-3 text-sm font-bold text-white hover:bg-[#2a2a2a]">
      {children} <ArrowDot />
    </button>
  )
}

function Words({ area, onNext }: { area: MapArea; onNext: () => void }) {
  // Điện thoại mở từng nhóm cho gọn; màn hình to hiện hết. -1 = tất cả.
  const [group, setGroup] = useState(() => (matchMedia('(min-width: 1024px)').matches ? -1 : 0))
  const [cover, setCover] = useState(false)
  const shown = group < 0 ? area.groups : [area.groups[group]]
  const chip = (on: boolean) => `shrink-0 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold ${on ? 'bg-ink text-white' : 'bg-sand hover:bg-line'}`
  return (
    <>
      <Card className="flex flex-col gap-4 px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="m-0 text-xl font-extrabold">{wordCount(area)} từ</h2>
          <Switch on={cover} onChange={setCover}>
            Che nghĩa
          </Switch>
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-1" role="group" aria-label="Nhóm từ">
          {area.groups.map((g, i) => (
            <button key={g.name} aria-pressed={group === i} onClick={() => setGroup(i)} className={chip(group === i)}>
              {g.name} <span className={group === i ? 'text-[#bbb]' : 'text-muted'}>{g.words.length}</span>
            </button>
          ))}
          <button aria-pressed={group < 0} onClick={() => setGroup(-1)} className={chip(group < 0)}>
            Xem tất cả
          </button>
        </div>
        {shown.map((g) => (
          <div key={g.name} className="flex flex-col gap-3">
            {group < 0 && <h3 className="m-0 mt-2 text-lg font-extrabold">{g.name}</h3>}
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3 lg:grid-cols-4">
              {g.words.map((w) => (
                <div key={w.ja} className="flex flex-col gap-1 rounded-[20px] border-2 border-line bg-white p-3 sm:p-4">
                  <div className="flex justify-between text-xs font-bold text-muted md:text-2xs">
                    <span className={POS_TEXT[posOfClass(w.cls)]}>{w.cls}</span>
                    <span>{w.level}</span>
                  </div>
                  <span className={`text-xl font-bold leading-[1.9] ${POS_TEXT[posOfClass(w.cls)]}`}>
                    <Furi text={w.ja} />
                  </span>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <Meaning key={String(cover)} text={w.vi} covered={cover} />
                    <SpeakButton text={w.ja} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </Card>
      <NextButton onClick={onNext}>Học mẫu câu</NextButton>
    </>
  )
}

/** Nghĩa của từ; khi đang che thì bấm vào để mở. */
function Meaning({ text, covered }: { text: string; covered: boolean }) {
  const [open, setOpen] = useState(!covered)
  if (open) return <span className="text-sm font-bold leading-snug md:text-xs">{text}</span>
  return (
    <button onClick={() => setOpen(true)} className="min-h-9 flex-1 rounded-2xl bg-sand px-2 text-xs font-bold text-muted hover:bg-line">
      Xem nghĩa
    </button>
  )
}

function Patterns({ area, onNext }: { area: MapArea; onNext: () => void }) {
  return (
    <>
      <p className="m-0 px-2 text-sm">Bấm vào từ bên dưới mỗi câu để thay và tạo câu mới.</p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {area.patterns.map((p) => (
          <PatternCard key={p.ja} p={p} />
        ))}
      </div>
      <NextButton onClick={onNext}>Thử nhập vai</NextButton>
    </>
  )
}

function PatternCard({ p }: { p: MapPattern }) {
  const [i, setI] = useState(0)
  const f = p.fill[i]
  const [before, after] = p.vi.split('_')
  return (
    <Card className="flex flex-col gap-3 px-5 py-5 sm:px-7">
      <div className="flex items-start justify-between gap-3">
        <span className="text-balance text-xl font-bold leading-[1.9] [word-break:auto-phrase]">
          <MarkText text={p.ja.replace('_', `«${f.ja}»`)} cls={POS_TEXT[p.pos]} />
        </span>
        <SpeakButton text={p.ja.replace('_', f.ja)} />
      </div>
      <p className="m-0">
        {before}
        <b className={`font-extrabold ${POS_TEXT[p.pos]}`}>{f.vi}</b>
        {after}
      </p>
      <div className="flex flex-wrap gap-2">
        {p.fill.map((x, k) => (
          <button
            key={x.ja}
            aria-pressed={k === i}
            onClick={() => {
              setI(k)
              speak(plainText(p.ja.replace('_', x.ja)))
            }}
            className={`rounded-[18px] border-2 px-3.5 py-1 text-base font-bold leading-[1.9] ${k === i ? 'border-ink bg-sun' : 'border-line bg-white hover:border-ink'}`}
          >
            <Furi text={x.ja} />
          </button>
        ))}
      </div>
      <p className="m-0 text-xs leading-relaxed text-muted">
        <Mixed text={p.use} />
      </p>
    </Card>
  )
}

function Talk({ city, area }: { city: string; area: MapArea }) {
  const [round, setRound] = useState(0)
  const [solved, setSolved] = useState(0)
  const flagId = mapFlagId(city, area.id)
  const solve = async (i: number) => {
    setSolved(i + 1)
    if (i + 1 < area.talk.length || (await db.lessons.get(flagId))?.mapDone) return
    await setLessonFlag(flagId, { mapDone: true })
    await logActivity('ja', 'lesson', 1, 10)
  }
  return (
    <div className="mx-auto flex w-full max-w-[820px] flex-col gap-4">
      {area.talk.slice(0, solved + 1).map((t, i) => (
        <Scene key={`${round}-${i}`} t={t} label={`Tình huống ${i + 1}/${area.talk.length}`} shift={i + 1} focus={i > 0} onSolve={() => solve(i)} />
      ))}
      {solved === area.talk.length && (
        <Finish
          city={city}
          area={area}
          onAgain={() => {
            setSolved(0)
            setRound(round + 1)
          }}
        />
      )}
    </div>
  )
}

const intoView = (el: HTMLElement | null) =>
  el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

function Bubble({ ja, vi, me = false }: { ja: string; vi: string; me?: boolean }) {
  return (
    <div className={`flex max-w-[90%] items-center gap-3 rounded-[22px] px-4 py-2.5 ${me ? 'self-end bg-pink' : 'self-start bg-sand'}`}>
      <div>
        <div className="text-balance text-lg font-bold leading-[1.9] [word-break:auto-phrase]">
          <Furi text={ja} />
        </div>
        {vi && <div className={`text-sm md:text-xs ${me ? 'text-[#4A2830]' : 'text-muted'}`}>{vi}</div>}
      </div>
      <SpeakButton text={ja} />
    </div>
  )
}

function Scene({ t, label, shift, focus, onSolve }: { t: MapTalk; label: string; shift: number; focus: boolean; onSolve: () => void }) {
  const [picked, setPicked] = useState<number[]>([])
  const ok = picked.includes(0)
  const right = t.options[0]
  // xoay vị trí để câu đúng không luôn đứng đầu
  const order = t.options.map((_, k) => (k + shift) % t.options.length)
  return (
    <section className="card flex flex-col gap-4 px-5 py-6 sm:px-8" ref={focus ? intoViewOnce : undefined}>
      <span className="text-xs font-bold text-muted">
        {label} · {t.who}
      </span>
      {t.say && <Bubble ja={t.say} vi={t.vi} />}
      <span className="text-lg font-extrabold leading-snug">{t.ask}</span>
      {ok && isJa(right.text) ? (
        <>
          <Bubble ja={right.text} vi={right.why} me />
          {t.reply && <Bubble ja={t.reply.ja} vi={t.reply.vi} />}
        </>
      ) : (
        <div className="flex flex-col gap-2.5">
          {order.map((k) => {
            const o = t.options[k]
            const on = picked.includes(k)
            return (
              <button
                key={k}
                disabled={ok}
                onClick={() => {
                  if (on) return
                  setPicked([...picked, k])
                  if (k !== 0) return
                  if (isJa(o.text)) speak(plainText(o.text))
                  onSolve()
                }}
                className={`flex flex-col gap-0.5 rounded-[20px] border-2 px-4 py-2.5 text-left ${
                  on ? (k === 0 ? 'border-ink bg-mint' : 'border-transparent bg-pink') : 'border-line bg-white enabled:hover:border-ink'
                }`}
              >
                <span className="text-base font-bold leading-[1.8]">{isJa(o.text) ? <Furi text={o.text} /> : o.text}</span>
                {on && (
                  <span className="text-sm md:text-xs">
                    <Mixed text={o.why} />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
/** Cuộn tới thẻ mới ngay khi nó xuất hiện (hàm cố định nên React chỉ gọi một lần). */
function intoViewOnce(el: HTMLElement | null) {
  intoView(el)
}

function Finish({ city, area, onAgain }: { city: string; area: MapArea; onAgain: () => void }) {
  const navigate = useNavigate()
  const { areaDone, doneCount } = useMapProgress()
  const stop = stopOf(city)!
  const areas = CITY_AREAS[city]
  const at = areas.indexOf(area)
  const next = [...areas.slice(at + 1), ...areas.slice(0, at)].find((a) => !areaDone(city, a.id))
  return (
    <section className="card flex flex-col items-center gap-4 !bg-sun px-6 py-8 text-center" ref={intoViewOnce}>
      <span className="flex h-24 w-24 -rotate-6 items-center justify-center rounded-full border-2 border-ink bg-pink">
        <MapIcon icon={next ? area.icon : stop.icon} size={52} />
      </span>
      <h2 className="m-0 text-xl font-extrabold">{next ? `Xong khu ${area.name}` : `Bạn đã nhận dấu mộc ${stop.name} 🎉`}</h2>
      <p className="m-0 text-sm">
        {next ? `Bạn đã xong ${doneCount(city)}/${areas.length} khu. Tiếp theo là ${next.theme.toLowerCase()} ở ${next.name}.` : `Bạn đã học đủ ${areas.length} khu.`}
      </p>
      <button
        onClick={async () => {
          if (next) await setSetting(`ja.mapArea.${city}`, next.id)
          navigate(next ? `/ja/map/${city}` : '/ja/map')
        }}
        className="inline-flex items-center gap-3 rounded-full bg-ink py-3 pl-6 pr-3 text-sm font-bold text-white hover:bg-[#2a2a2a]"
      >
        {next ? `Đi tiếp tới ${next.name}` : 'Về bản đồ Nhật Bản'} <ArrowDot />
      </button>
      <button onClick={onAgain} className="rounded-full px-4 py-2 text-sm font-bold hover:bg-white/60">
        Nhập vai lại
      </button>
    </section>
  )
}
