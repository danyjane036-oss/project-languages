import { radicalOf, radicalPath } from '../../lib/radicals'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import HanziWriter from 'hanzi-writer'
import { ArrowDot, BackLink, Card } from '../../components/ui'
import { HanziColored, Pinyin, PinyinOptions, PlayButton, ExtraTag, useZhPrefs } from '../../components/zh'
import { PhotoSection } from '../../components/PhotoSection'
import { db } from '../../lib/db'
import { previewLabel, review, type Grade } from '../../lib/srs'
import { hanzi, lessonName, playSyllable, zhLesson, zhWordClass, zhWords } from '../../lib/zh'
import { POS_TEXT } from '../../lib/ja'
import { kanji as jaKanji } from '../../lib/ja'

const GRADES: { g: Grade; name: string; bg: string }[] = [
  { g: 'again', name: 'Quên', bg: '#FFB5C1' },
  { g: 'hard', name: 'Khó', bg: '#F2EDE7' },
  { g: 'good', name: 'Nhớ', bg: '#B7E1D1' },
  { g: 'easy', name: 'Dễ', bg: '#A9D3FF' },
]

interface StrokeData {
  strokes: string[]
  medians: number[][][]
  radStrokes?: number[]
}

const loadData = (ch: string): Promise<StrokeData> => fetch(`/zh/strokes/${encodeURIComponent(ch)}.json`).then((r) => r.json())

/** Hoạt hình thứ tự nét (chỉ xem, không viết trên màn hình). */
function StrokeAnimation({ ch }: { ch: string }) {
  const box = useRef<HTMLDivElement>(null)
  const writer = useRef<HanziWriter | null>(null)
  const [speed, setSpeed] = useState(1)

  useEffect(() => {
    if (!box.current) return
    box.current.innerHTML = ''
    writer.current = HanziWriter.create(box.current, ch, {
      width: 260,
      height: 260,
      padding: 10,
      showOutline: true,
      strokeColor: '#111111',
      outlineColor: '#E9E2DA',
      radicalColor: '#D9455F',
      strokeAnimationSpeed: speed,
      delayBetweenStrokes: 250 / speed,
      charDataLoader: (c, done) => {
        loadData(c).then(done)
      },
    })
    writer.current.animateCharacter()
    return () => {
      writer.current?.pauseAnimation()
      writer.current = null
    }
  }, [ch, speed])

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        ref={box}
        className="rounded-[22px] border-2 border-line bg-white"
        style={{
          width: 264,
          height: 264,
          backgroundImage:
            'linear-gradient(#F0E9E1 1px, transparent 1px), linear-gradient(90deg, #F0E9E1 1px, transparent 1px), linear-gradient(45deg, transparent 49.6%, #F4EEE7 49.6%, #F4EEE7 50.4%, transparent 50.4%), linear-gradient(-45deg, transparent 49.6%, #F4EEE7 49.6%, #F4EEE7 50.4%, transparent 50.4%)',
          backgroundSize: '100% 50%, 50% 100%, 100% 100%, 100% 100%',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      />
      <div className="flex flex-wrap justify-center gap-2">
        <button onClick={() => writer.current?.animateCharacter()} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-white">
          ▶ Xem lại
        </button>
        <button onClick={() => writer.current?.loopCharacterAnimation()} className="rounded-full bg-sand px-4 py-2 text-sm font-bold">
          Lặp lại
        </button>
        <div className="flex rounded-full bg-sand p-1">
          {[0.5, 1, 2].map((s) => (
            <button key={s} onClick={() => setSpeed(s)} className={`rounded-full px-3 py-1 text-sm font-bold ${speed === s ? 'bg-white' : ''}`}>
              {s}×
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Từng bước: nét thứ n được tô đỏ, các nét trước tô đen. */
function StrokeSteps({ ch }: { ch: string }) {
  const [data, setData] = useState<StrokeData | null>(null)
  useEffect(() => {
    let ok = true
    loadData(ch).then((d) => ok && setData(d))
    return () => {
      ok = false
    }
  }, [ch])
  if (!data) return null
  return (
    <div className="flex flex-wrap gap-2">
      {data.strokes.map((_, i) => (
        <div key={i} className="flex flex-col items-center gap-0.5">
          <svg width="64" height="64" viewBox="0 0 1024 1024" className="rounded-xl border-2 border-line bg-white">
            <g transform="translate(0, 900) scale(1, -1)">
              {data.strokes.map((d, j) => (
                <path key={j} d={d} fill={j < i ? '#111' : j === i ? '#D9455F' : '#ECE5DD'} />
              ))}
            </g>
          </svg>
          <span className="text-2xs font-bold text-muted">{i + 1}</span>
        </div>
      ))}
    </div>
  )
}

export default function HanziPage() {
  const { char = '' } = useParams()
  const ch = decodeURIComponent(char)
  const h = hanzi[ch]
  const { pinyin, toneColor } = useZhPrefs()
  const card = useLiveQuery(() => db.cards.get(`h:${ch}`), [ch])
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => setMsg(null), [ch])

  if (!h)
    return (
      <Card className="flex flex-col items-start gap-4 px-8 py-10">
        <BackLink to="/zh">Về trang tiếng Trung</BackLink>
        <h1 className="m-0 text-3xl font-extrabold">Chưa có dữ liệu cho chữ “{ch}”</h1>
      </Card>
    )

  const lesson = zhLesson(h.lesson)!
  const rad = radicalOf.get(ch)
  const i = lesson.chars.indexOf(ch)
  const prev = lesson.chars[i - 1]
  const next = lesson.chars[i + 1]
  const words = zhWords.filter((w) => w.hanzi.includes(ch))
  const jaInfo = h.ja ? jaKanji[h.ja] : undefined
  // Chữ viết y hệt kanji tiếng Nhật: không cần hướng dẫn viết, có nút dẫn sang chữ kanji
  const learnedJa = h.jaSame || jaKanji[ch] ? { inList: !!jaKanji[ch], level: jaKanji[ch]?.level } : undefined
  const kanjiLink = learnedJa ? (
    learnedJa.inList ? (
      <Link
        to={`/ja/kanji/${encodeURIComponent(ch)}`}
        className="inline-flex items-center gap-2 rounded-full bg-pink py-1.5 pl-3 pr-1.5 text-sm font-bold text-[#4A2830] no-underline"
      >
        <span className="font-jp text-lg leading-none">{ch}</span> Kanji {learnedJa.level} <ArrowDot small />
      </Link>
    ) : (
      <a
        href={`https://jisho.org/search/${encodeURIComponent(ch)}%23kanji`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 rounded-full bg-pink py-1.5 pl-3 pr-3 text-sm font-bold text-[#4A2830] no-underline"
      >
        <span className="font-jp text-lg leading-none">{ch}</span> Kanji (Jisho) ↗
      </a>
    )
  ) : null

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink to={`/zh/lesson/${lesson.n}`}>
          {lessonName(lesson.n)} · {lesson.title}
        </BackLink>
        <div className="flex gap-2 text-sm font-bold">
          {prev && (
            <Link to={`/zh/hanzi/${encodeURIComponent(prev)}`} className="card px-4 py-2 no-underline">
              ← <span className="font-zh">{prev}</span>
            </Link>
          )}
          {next && (
            <Link to={`/zh/hanzi/${encodeURIComponent(next)}`} className="card px-4 py-2 no-underline">
              <span className="font-zh">{next}</span> →
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[1_1_320px] flex-col items-center gap-3 self-start !bg-mint px-8 py-8">
          <HanziColored hanzi={ch} num={h.num} color={toneColor} className="text-[130px] leading-none" />
          <div className="flex items-center gap-2">
            <button onClick={() => playSyllable(h.num)} aria-label="Nghe" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/70">
              🔊
            </button>
            <Pinyin num={h.num} color={toneColor} className="text-3xl font-extrabold" />
          </div>
          <span className="flex items-center gap-2 text-2xl font-extrabold tracking-wide">
            {h.hanviet}
            <ExtraTag extra={h.extra} />
          </span>
          <span className="text-sm font-bold text-[#24423A]">
            {h.strokes ? `${h.strokes} nét` : ''}
            {h.trad ? ` · phồn thể ${h.trad}` : ''}
            {rad ? (
              <>
                {' · '}
                <Link to={radicalPath(rad)} className="font-extrabold">
                  bộ {rad.hv} (<span className="font-zh">{rad.r}</span>)
                </Link>
              </>
            ) : h.radical ? (
              ` · bộ ${h.radical}`
            ) : (
              ''
            )}
          </span>
          {kanjiLink}
        </Card>
        <Card className="flex flex-[2_1_480px] flex-col gap-4 px-8 py-7">
          <div className="flex flex-wrap items-start gap-6">
            {/* chữ trong bài tự thêm chưa có dữ liệu nét */}
            {!learnedJa && h.strokes != null && <StrokeAnimation ch={ch} />}
            <div className="flex min-w-[220px] flex-1 flex-col gap-3">
              <span className="lbl">So với tiếng Nhật</span>
              {h.ja ? (
                <div className="flex items-center gap-4 rounded-2xl bg-paper px-4 py-3">
                  <span className="font-jp text-5xl">{h.ja}</span>
                  <span className="flex flex-col text-sm">
                    <b>{h.jaSame ? 'Viết giống hệt kanji' : 'Kanji tương ứng (khác dạng)'}</b>
                    {jaInfo ? (
                      <span className="text-muted">Có trong danh sách kanji {jaInfo.level} của bạn — {jaInfo.hanviet}</span>
                    ) : (
                      <span className="text-muted">Chữ thường dùng trong tiếng Nhật</span>
                    )}
                  </span>
                </div>
              ) : (
                <span className="text-sm text-muted">{h.strokes == null ? 'Chữ trong bài tự thêm, chưa có phần so sánh với kanji và thứ tự nét.' : 'Chữ này không có trong kanji thường dùng của tiếng Nhật.'}</span>
              )}
              {learnedJa ? (
                <div className="flex flex-col items-start gap-2 rounded-2xl bg-paper px-4 py-3 text-sm">
                  <span>
                    {learnedJa.inList
                      ? `Chữ này viết giống hệt kanji ${learnedJa.level} bạn đã học, nên không cần luyện viết lại.`
                      : 'Chữ này viết giống hệt kanji tiếng Nhật, nên không cần luyện viết lại. Chữ chưa có trong danh sách kanji của bạn, nút bên dưới mở trang Jisho.'}
                  </span>
                  {kanjiLink}
                </div>
              ) : (
                h.strokes != null && (
                  <>
                    <span className="lbl mt-2">Thứ tự nét</span>
                    <StrokeSteps ch={ch} />
                  </>
                )
              )}
            </div>
          </div>
        </Card>
      </div>

      <Card className="flex flex-col gap-3 px-8 py-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="lbl">Từ HSK 1–4 có chữ này</span>
          <PinyinOptions />
        </div>
        {words.map((w) => (
          <div key={w.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#ECE6DF] py-2">
            <PlayButton word={w} />
            <HanziColored hanzi={w.hanzi} num={w.num} color={toneColor} className="text-xl font-bold sm:min-w-[90px]" />
            {pinyin !== 'none' && <Pinyin num={w.num} color={toneColor} className="text-sm font-bold sm:min-w-[110px]" />}
            <span className="text-sm max-sm:basis-full max-sm:pl-12">
              {zhWordClass(w).map((c) => (
                <b key={c.label} className={`mr-1.5 ${POS_TEXT[c.pos]}`}>
                  {c.label}
                </b>
              ))}
              {w.vi}
            </span>
            <ExtraTag extra={w.extra} />
          </div>
        ))}
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl bg-sand px-4 py-3">
          <span className="mr-2 text-sm font-extrabold">{msg ?? (card?.reps ? `Đã ôn ${card.reps} lần · Tự đánh giá:` : 'Bạn đã nhớ chữ này chưa?')}</span>
          {GRADES.map((g) => (
            <button
              key={g.g}
              onClick={async () => {
                const c = await review(`h:${ch}`, 'zh', 'kanji', g.g)
                setMsg(`Đã lưu · ôn lại sau ${c.interval ? `${c.interval} ngày` : '5 phút'}`)
              }}
              className="flex flex-col items-center rounded-2xl px-4 py-1.5 text-sm font-extrabold"
              style={{ background: g.bg }}
            >
              {g.name}
              <span className="text-3xs font-bold opacity-70">{previewLabel(card, g.g)}</span>
            </button>
          ))}
        </div>
      </Card>

      <PhotoSection photoKey={`zh:${ch}`} lang="zh" />
    </>
  )
}
