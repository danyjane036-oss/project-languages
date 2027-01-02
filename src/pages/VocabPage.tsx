import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toHiragana } from 'wanakana'
import { ArrowDot, BackLink, Bar, Card, LANG_COLOR, Ruby, SpeakButton } from '../components/ui'
import { Blob } from '../components/Mascot'
import { Finds } from '../components/Finds'
import { db, type Card as SrsCard } from '../lib/db'
import { allDecks, deckName, loadDeck, zhDecks, type Item } from '../lib/decks'
import { FuriToggle, useFuri } from '../components/topics'
import { HanziColored, Pinyin, ExtraToggle, ToneColorToggle, ExtraTag, useZhPrefs } from '../components/zh'
import { TONE_COLOR, checkPinyin, mark, playSyllable, playWord, speakZh, toneOf } from '../lib/zh'
import { useCardMap, useEdits, useSetting } from '../lib/hooks'
import { newCard, previewLabel, review, type Grade } from '../lib/srs'
import { speak } from '../lib/speech'
import { setSetting } from '../lib/db'

type Mode = 'flip' | 'type' | 'listen' | 'tone'
type Dir = 'ja-vi' | 'vi-ja'

const MODES: { id: Mode; name: string; hint: string }[] = [
  { id: 'flip', name: 'Lật thẻ', hint: 'Space để lật, phím 1–4 để chấm' },
  { id: 'type', name: 'Gõ cách đọc', hint: 'Gõ romaji, tự đổi sang kana' },
  { id: 'listen', name: 'Nghe chọn từ', hint: 'Nghe rồi chọn từ đúng (phím 1–4)' },
]
const ZH_MODES: { id: Mode; name: string; hint: string }[] = [
  { id: 'flip', name: 'Lật thẻ', hint: 'Space để lật, phím 1–4 để chấm' },
  { id: 'type', name: 'Gõ pinyin', hint: 'Gõ pinyin kèm số thanh, vd: ni3hao3' },
  { id: 'listen', name: 'Nghe chọn từ', hint: 'Nghe rồi chọn từ đúng (phím 1–4)' },
  { id: 'tone', name: 'Chọn thanh', hint: 'Chọn thanh điệu cho từng âm tiết' },
]

const GRADES: { g: Grade; name: string; bg: string; key: string }[] = [
  { g: 'again', name: 'Quên', bg: '#FFB5C1', key: '1' },
  { g: 'hard', name: 'Khó', bg: '#F2EDE7', key: '2' },
  { g: 'good', name: 'Nhớ', bg: '#B7E1D1', key: '3' },
  { g: 'easy', name: 'Dễ', bg: '#A9D3FF', key: '4' },
]

const norm = (s: string) => toHiragana(s.replace(/[\s・.\-～〜]/g, '')).trim()

function shuffle<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

export default function VocabPage() {
  const [params, setParams] = useSearchParams()
  const deck = params.get('deck')
  const lang = params.get('lang') === 'zh' || deck?.startsWith('z') ? 'zh' : 'ja'
  return deck ? (
    <Session key={deck} deck={deck} onExit={() => setParams(lang === 'zh' ? { lang } : {})} />
  ) : (
    <DeckPicker lang={lang} />
  )
}

function DeckPicker({ lang }: { lang: 'ja' | 'zh' }) {
  const cards = useCardMap()
  const showExtra = useSetting<boolean>('zh.showExtra', true)
  const decks = useMemo(() => (lang === 'zh' ? zhDecks(showExtra) : allDecks()), [lang, showExtra])
  const now = Date.now()
  const due = cards ? [...cards.values()].filter((c) => c.lang === lang && c.kind !== 'writing' && c.state !== 'new' && c.due <= now).length : 0
  const starred = cards ? [...cards.values()].filter((c) => c.lang === lang && c.starred).length : 0
  const zh = lang === 'zh'
  const groups = [...new Set(decks.map((d) => d.group))]
  const videoCount = useVideoWordCount()
  const tabKey = zh ? 'vocab.zhGroup' : 'vocab.group'
  const saved = useSetting<string>(tabKey, groups[0])
  const group = groups.includes(saved) ? saved : groups[0]
  const shown = decks.filter((d) => d.group === group)
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[999_1_520px] items-center gap-6 px-6 py-6 sm:px-9 sm:py-8">
          <span className="shrink-0 max-sm:hidden">
            <Blob color={LANG_COLOR.mix} size={84} />
          </span>
          <div className="flex flex-col gap-2">
            <span className="lbl">Flashcard</span>
            <h1 className="m-0 text-3xl font-extrabold sm:text-4xl">{zh ? 'Tiếng Trung · HSK 1–4' : 'Từ vựng & Kanji'}</h1>
            <p className="m-0 text-muted">
              {zh
                ? '4 cách học: lật thẻ · gõ pinyin · nghe chọn từ · chọn thanh điệu.'
                : '3 cách học: lật thẻ · gõ cách đọc · nghe chọn từ.'}{' '}
              Thẻ được lặp lại ngắt quãng theo mức bạn tự chấm.
            </p>
            <div className="mt-1 flex rounded-full bg-sand p-1 self-start">
              <Link to="/vocab" className={`rounded-full px-4 py-1.5 text-sm font-bold no-underline ${!zh ? 'bg-ink text-white' : ''}`}>
                日本語
              </Link>
              <Link to="/vocab?lang=zh" className={`rounded-full px-4 py-1.5 text-sm font-bold no-underline ${zh ? 'bg-ink text-white' : ''}`}>
                中文
              </Link>
              <Link to="/en/vocabulary" className="rounded-full px-4 py-1.5 text-sm font-bold no-underline">
                English
              </Link>
            </div>
            {zh && <ExtraToggle />}
          </div>
        </Card>
        <div className="flex flex-[1_1_300px] flex-col gap-5">
          <Link to={`/vocab?deck=${zh ? 'zdue' : 'due'}`} className="card flex items-center gap-4 !bg-sun px-6 py-5 no-underline">
            <span className="text-4xl font-extrabold">{due}</span>
            <span className="flex-1 font-extrabold">thẻ đến hạn ôn</span>
            <ArrowDot />
          </Link>
          <div className="flex gap-5">
            <Link to={`/vocab?deck=${zh ? 'zstar' : 'star'}`} className="card flex flex-1 flex-col px-5 py-4 no-underline">
              <span className="text-2xl font-extrabold">★ {starred}</span>
              <span className="text-sm font-bold text-muted">đánh dấu sao</span>
            </Link>
            {!zh && (
              <Link to="/vocab?deck=video" className="card flex flex-1 flex-col px-5 py-4 no-underline">
                <span className="text-2xl font-extrabold">{videoCount ?? 0}</span>
                <span className="text-sm font-bold text-muted">từ lưu từ video</span>
              </Link>
            )}
          </div>
        </div>
      </div>
      <Finds key={lang} lang={lang} />
      <Card className="flex flex-col gap-4 px-4 py-5 sm:px-8 sm:py-6">
        <div
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
          role="tablist"
          aria-label="Nhóm bộ thẻ"
        >
          {groups.map((g) => (
            <button
              key={g}
              role="tab"
              aria-selected={group === g}
              onClick={() => {
                setSetting(tabKey, g)
                setExpanded(false)
              }}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold ${
                group === g ? 'bg-ink text-white' : 'bg-sand hover:bg-line'
              }`}
            >
              {g}
              <span className={group === g ? 'text-[#bbb]' : 'text-muted'}>{decks.filter((d) => d.group === g).length}</span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
          {shown.map((d, i) => (
            <DeckTile
              key={d.id}
              id={d.id}
              name={d.name}
              count={d.count}
              cards={cards}
              color={zh ? LANG_COLOR.zh : d.id.startsWith('l:') ? LANG_COLOR.mix : LANG_COLOR.ja}
              className={!expanded && i >= COLLAPSED ? 'max-sm:hidden' : ''}
            />
          ))}
        </div>
        {shown.length > COLLAPSED && (
          <button
            onClick={() => setExpanded((x) => !x)}
            aria-expanded={expanded}
            className="self-center rounded-full border-2 border-line px-5 py-2.5 text-sm font-bold hover:border-ink sm:hidden"
          >
            {expanded ? 'Thu gọn' : `Xem tất cả ${shown.length} bộ`}
          </button>
        )}
      </Card>
    </>
  )
}

function useVideoWordCount() {
  const [n, setN] = useState<number>()
  useEffect(() => {
    db.videos.toArray().then((vs) => setN(new Set(vs.flatMap((v) => v.words.map((w) => w.word))).size))
  }, [])
  return n
}

const COLLAPSED = 6

function DeckTile({
  id,
  name,
  count,
  cards,
  color,
  className = '',
}: {
  id: string
  name: string
  count: number
  cards?: Map<string, SrsCard>
  color: string
  className?: string
}) {
  const edits = useEdits()
  const [learned, setLearned] = useState<number | null>(null)
  useEffect(() => {
    if (!cards || !edits) return
    loadDeck(id, edits, cards).then((items) => setLearned(items.filter((i) => (cards.get(i.cardId)?.reps ?? 0) > 0).length))
  }, [id, cards, edits])
  const cut = name.indexOf(' · ')
  const head = cut > 0 ? name.slice(0, cut) : name
  const sub = cut > 0 ? name.slice(cut + 3) : ''
  const done = learned != null && count > 0 && learned >= count
  return (
    <Link
      to={`/vocab?deck=${encodeURIComponent(id)}`}
      className={`flex aspect-square flex-col justify-between gap-2 rounded-[22px] border-2 p-4 no-underline transition-transform hover:-translate-y-0.5 hover:border-ink ${
        done ? 'border-transparent' : 'border-line bg-white'
      } ${className}`}
      style={done ? { background: color } : undefined}
    >
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-xl font-extrabold leading-tight">{head}</span>
        {sub && <span className="line-clamp-2 text-xs font-bold leading-snug text-muted">{sub}</span>}
      </span>
      <span className="flex flex-col gap-1.5">
        <Bar pct={learned != null && count ? (learned / count) * 100 : 0} color={done ? '#111' : color} />
        <span className="text-xs font-bold text-muted">
          {learned ?? 0}/{count} đã học
        </span>
      </span>
    </Link>
  )
}

function Session({ deck, onExit }: { deck: string; onExit: () => void }) {
  const edits = useEdits()
  const cards = useCardMap()
  const lang: 'ja' | 'zh' = deck.startsWith('z') ? 'zh' : 'ja'
  const zh = lang === 'zh'
  const { toneColor } = useZhPrefs()
  const { furi, known } = useFuri()
  const savedMode = useSetting<Mode>(zh ? 'vocab.zhMode' : 'vocab.mode', 'flip')
  const mode: Mode = !zh && savedMode === 'tone' ? 'flip' : savedMode
  const [tones, setTones] = useState<number[]>([])
  const dir = useSetting<Dir>('vocab.dir', 'ja-vi')
  const autoSpeak = useSetting<boolean>('vocab.autoSpeak', true)
  const [all, setAll] = useState<Item[] | null>(null)
  const [queue, setQueue] = useState<Item[] | null>(null)
  const [cram, setCram] = useState(false)
  const [pos, setPos] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [typed, setTyped] = useState('')
  const [picked, setPicked] = useState<number | null>(null)
  const [stats, setStats] = useState({ done: 0, again: 0 })
  const inputRef = useRef<HTMLInputElement>(null)

  // Nạp bộ thẻ một lần (khi đã có dữ liệu thẻ + sửa đổi)
  const loaded = useRef(false)
  useEffect(() => {
    if (!cards || !edits || loaded.current) return
    loaded.current = true
    loadDeck(deck, edits, cards).then((items) => {
      setAll(items)
      const now = Date.now()
      const pending = items.filter((i) => {
        const c = cards.get(i.cardId)
        return !c || c.reps === 0 || c.state === 'new' || c.due <= now
      })
      setQueue(['due', 'star', 'zdue', 'zstar'].includes(deck) ? items : shuffle(pending))
    })
  }, [cards, edits, deck])

  const item = queue?.[pos]
  const card = item ? cards?.get(item.cardId) : undefined
  // Mẫu ngữ pháp: luôn lật thẻ. Từ và câu tự ghi: chỉ gõ được khi có hiragana, không có thanh điệu từng chữ, và cần vài thẻ khác để nghe chọn
  const effMode: Mode =
    item?.kind === 'grammar' || (item?.own && (mode === 'tone' || (mode === 'type' && (zh || item.own === 'sentence' || !item.readings.length)) || (mode === 'listen' && (all?.length ?? 0) < 2)))
      ? 'flip'
      : mode

  const options = useMemo(() => {
    if (!item || !all || effMode !== 'listen') return []
    const pool = shuffle(all.filter((i) => i.kind !== 'grammar' && i.cardId !== item.cardId && i.front !== item.front)).slice(0, 3)
    return shuffle([item, ...pool])
  }, [item, all, effMode])

  const sylls = item?.num ? item.num.split(/\s+/).filter((x) => x !== 'r5') : []
  const correct =
    effMode === 'type'
      ? !!item && (item.lang === 'zh' ? !!item.num && checkPinyin(typed, item.num) : item.readings.some((r) => norm(r) === norm(typed)))
      : effMode === 'listen'
        ? picked != null && options[picked]?.cardId === item?.cardId
        : effMode === 'tone'
          ? sylls.every((sy, k) => tones[k] === toneOf(sy.replace(/r(\d)$/, '$1')))
          : null

  const playItem = useCallback(() => {
    if (!item) return
    if (item.kind === 'grammar') {
      if (item.example) speak(item.example.ja)
    } else if (item.own) {
      if (item.lang === 'zh') speakZh(item.front)
      else speak(item.own === 'word' && item.reading ? item.reading : item.front)
    } else if (item.lang === 'zh') {
      if (item.kind === 'kanji') playSyllable(item.num ?? '')
      else playWord({ hanzi: item.front, num: item.num ?? '', audio: item.audio })
    } else speak(item.kind === 'kanji' ? item.reading : item.reading || item.front)
  }, [item])

  useEffect(() => {
    setRevealed(false)
    setTyped('')
    setPicked(null)
    setTones([])
    if (!item) return
    if (effMode === 'listen') playItem()
    else if (effMode === 'type') setTimeout(() => inputRef.current?.focus(), 30)
  }, [item, effMode, playItem])

  useEffect(() => {
    if (revealed && autoSpeak && item && effMode !== 'listen') playItem()
  }, [revealed, autoSpeak, item, effMode, playItem])

  const grade = useCallback(
    async (g: Grade) => {
      if (!item || !queue) return
      await review(item.cardId, item.lang, item.kind, g)
      setStats((s) => ({ done: s.done + 1, again: s.again + (g === 'again' ? 1 : 0) }))
      // thẻ "Quên" quay lại cuối hàng đợi trong phiên này
      if (g === 'again') setQueue([...queue, item])
      setPos((p) => p + 1)
    },
    [item, queue],
  )

  const toggleStar = async () => {
    if (!item) return
    const c = (await db.cards.get(item.cardId)) ?? newCard(item.cardId, item.lang, item.kind)
    await db.cards.put({ ...c, starred: !c.starred })
  }

  // phím tắt
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!item) return
      const inInput = (e.target as HTMLElement)?.tagName === 'INPUT'
      if (!revealed) {
        if (effMode === 'flip' && (e.code === 'Space' || e.key === 'Enter')) {
          e.preventDefault()
          setRevealed(true)
        }
        if (effMode === 'listen' && ['1', '2', '3', '4'].includes(e.key)) {
          setPicked(Number(e.key) - 1)
          setRevealed(true)
        }
        if (effMode === 'listen' && e.code === 'Space') {
          e.preventDefault()
          playItem()
        }
        return
      }
      if (inInput && e.key !== 'Enter') return
      if (e.key === 'Enter' && effMode !== 'flip') {
        e.preventDefault()
        grade(correct ? 'good' : 'again')
        return
      }
      const g = GRADES.find((x) => x.key === e.key)
      if (g) grade(g.g)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item, revealed, effMode, grade, correct, playItem])

  const header = (
    <Card className="flex flex-wrap items-center justify-between gap-4 px-7 py-5">
      <div className="flex flex-col gap-1">
        <BackLink to={zh ? '/vocab?lang=zh' : '/vocab'}>Tất cả bộ thẻ</BackLink>
        <span className="text-2xl font-extrabold">{deckName(deck)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-sand p-1" role="tablist" aria-label="Cách học">
          {(zh ? ZH_MODES : MODES).map((m) => (
            <button
              key={m.id}
              role="tab"
              aria-selected={mode === m.id}
              title={m.hint}
              onClick={() => setSetting(zh ? 'vocab.zhMode' : 'vocab.mode', m.id)}
              className={`rounded-full px-4 py-2 text-sm font-bold ${mode === m.id ? 'bg-ink text-white' : ''}`}
            >
              {m.name}
            </button>
          ))}
        </div>
        {mode === 'flip' && (
          <button
            onClick={() => setSetting('vocab.dir', dir === 'ja-vi' ? 'vi-ja' : 'ja-vi')}
            className="rounded-full border-2 border-line px-4 py-2 text-sm font-bold"
          >
            {dir === 'ja-vi' ? (zh ? 'Trung → Việt' : 'Nhật → Việt') : zh ? 'Việt → Trung' : 'Việt → Nhật'} ⇄
          </button>
        )}
        <label className="flex items-center gap-2 rounded-full border-2 border-line px-3 py-2 text-sm font-bold">
          <input type="checkbox" checked={autoSpeak} onChange={(e) => setSetting('vocab.autoSpeak', e.target.checked)} />
          Tự đọc
        </label>
        {zh ? <ToneColorToggle /> : <FuriToggle />}
      </div>
    </Card>
  )

  if (!queue || !all) return <>{header}<Card className="px-8 py-10 text-muted">Đang tải…</Card></>

  if (!item) {
    const nothing = queue.length === 0
    return (
      <>
        {header}
        <Card className="flex flex-col items-center gap-5 px-8 py-12 text-center">
          <Blob color={LANG_COLOR.zh} size={90} />
          <h2 className="m-0 text-3xl font-extrabold">{nothing ? 'Không có thẻ nào cần học lúc này' : 'Xong phiên học! 🌸'}</h2>
          {!nothing && (
            <p className="m-0 text-muted">
              {stats.done} lượt chấm · {stats.again} lần quên · +{stats.done - stats.again} điểm hoa
            </p>
          )}
          {nothing && <p className="m-0 text-muted">Các thẻ trong bộ này đều chưa đến hạn ôn.</p>}
          <div className="flex flex-wrap justify-center gap-3">
            {all.length > 0 && (
              <button
                onClick={() => {
                  setCram(true)
                  setQueue(shuffle(all))
                  setPos(0)
                }}
                className="rounded-full border-2 border-ink px-5 py-3 font-bold"
              >
                Ôn lại toàn bộ {all.length} thẻ
              </button>
            )}
            <button onClick={onExit} className="rounded-full bg-ink px-5 py-3 font-bold text-white">
              Chọn bộ khác
            </button>
          </div>
        </Card>
      </>
    )
  }

  const front = dir === 'vi-ja' && effMode === 'flip'
  return (
    <>
      {header}
      <div className="flex items-center gap-4 px-2">
        <div className="flex-1">
          <Bar pct={(pos / queue.length) * 100} color={LANG_COLOR.ja} />
        </div>
        <span className="text-sm font-extrabold">
          {pos + 1}/{queue.length} {cram && '· ôn toàn bộ'}
        </span>
      </div>
      <Card className="relative mx-auto flex w-full max-w-[820px] flex-col items-center gap-5 px-8 py-10 text-center">
        <button
          onClick={toggleStar}
          aria-label="Đánh dấu sao"
          className={`absolute right-5 top-5 text-2xl ${card?.starred ? 'text-[#E8A400]' : 'text-line'}`}
        >
          ★
        </button>
        <span className="text-xs font-extrabold text-muted">
          {item.kind === 'grammar' ? 'NGỮ PHÁP' : item.kind === 'kanji' ? (zh ? 'CHỮ HÁN' : 'KANJI') : item.own === 'sentence' ? 'CÂU' : 'TỪ VỰNG'} · {!card || card.reps === 0 ? 'thẻ mới' : `đã ôn ${card.reps} lần`}
        </span>

        {/* MẶT TRƯỚC */}
        {effMode === 'listen' && !revealed ? (
          <button onClick={playItem} className="flex h-32 w-32 items-center justify-center rounded-full bg-sky text-5xl" aria-label="Nghe lại">
            🔊
          </button>
        ) : front && !revealed ? (
          <span className="text-3xl font-extrabold">{item.meaning}</span>
        ) : (
          <span className={`${zh ? 'font-zh' : 'font-jp'} font-bold leading-tight ${item.own === 'sentence' || item.kind === 'grammar' ? 'text-3xl sm:text-5xl' : item.front.length > 6 ? 'text-5xl' : 'text-7xl'}`}>
            {zh && revealed && item.num ? <HanziColored hanzi={item.front} num={item.num} color={toneColor} /> : item.front}
          </span>
        )}
        {effMode === 'type' && !revealed && (
          <span className="text-muted">
            {zh
              ? `${item.meaning} — gõ pinyin kèm số thanh (vd: ni3hao3, thanh nhẹ bỏ số)`
              : item.kind === 'kanji'
                ? `${item.hanviet} — gõ một âm On hoặc Kun`
                : item.meaning}
          </span>
        )}
        {effMode === 'tone' && (
          <div className="flex flex-col items-center gap-3">
            <span className="text-muted">{item.meaning} — chọn thanh cho từng âm tiết</span>
            <div className="flex flex-wrap justify-center gap-4">
              {sylls.map((sy, k) => {
                const right = toneOf(sy.replace(/r(\d)$/, '$1'))
                return (
                  <div key={k} className="flex flex-col items-center gap-1.5">
                    <span className="font-zh text-2xl">{[...item.front][k]}</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((t) => {
                        const sel = tones[k] === t
                        const st = revealed ? (t === right ? 'ring-2 ring-[#3FA37E]' : sel ? 'opacity-100 line-through' : 'opacity-40') : sel ? 'ring-2 ring-ink' : ''
                        return (
                          <button
                            key={t}
                            disabled={revealed}
                            onClick={() => setTones((a) => Object.assign([...a], { [k]: t }))}
                            className={`h-10 w-10 rounded-xl bg-white text-sm font-extrabold ${st}`}
                            style={{ color: TONE_COLOR[t], border: `2px solid ${TONE_COLOR[t]}33` }}
                            title={t === 5 ? 'thanh nhẹ' : `thanh ${t}`}
                          >
                            {t === 5 ? '·' : mark(`a${t}`)}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
            {!revealed && (
              <button
                disabled={tones.filter((x) => x).length < sylls.length}
                onClick={() => setRevealed(true)}
                className="rounded-full bg-ink px-6 py-3 font-bold text-white disabled:opacity-40"
              >
                Kiểm tra
              </button>
            )}
          </div>
        )}

        {/* TƯƠNG TÁC */}
        {effMode === 'type' && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!revealed) setRevealed(true)
            }}
            className="flex w-full max-w-[420px] gap-2"
          >
            <input
              ref={inputRef}
              value={typed}
              disabled={revealed}
              onChange={(e) => setTyped(zh ? e.target.value : toHiragana(e.target.value, { IMEMode: true }))}
              placeholder={zh ? 'gõ pinyin… (vd: zhong1guo2)' : 'gõ romaji… (vd: taberu)'}
              aria-label="Cách đọc"
              className={`flex-1 rounded-full border-2 px-5 py-3 text-center font-jp text-xl outline-none ${
                revealed ? (correct ? 'border-[#3FA37E] bg-[#E6F6EF]' : 'border-[#E05A6F] bg-[#FDECEF]') : 'border-line focus:border-ink'
              }`}
            />
            {!revealed && <button className="rounded-full bg-ink px-5 font-bold text-white">Kiểm tra</button>}
          </form>
        )}
        {effMode === 'listen' && (
          <div className="grid w-full max-w-[640px] grid-cols-2 gap-3">
            {options.map((o, i) => {
              const isAns = o.cardId === item.cardId
              const state = revealed ? (isAns ? 'bg-mint border-mint' : picked === i ? 'bg-pink border-pink' : 'border-line opacity-60') : 'border-line hover:border-ink'
              return (
                <button
                  key={o.cardId + i}
                  disabled={revealed}
                  onClick={() => {
                    setPicked(i)
                    setRevealed(true)
                  }}
                  className={`flex items-center gap-3 rounded-[20px] border-2 bg-white px-4 py-4 text-left ${state}`}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sand text-sm font-extrabold">{i + 1}</span>
                  <span className={`${zh ? 'font-zh' : 'font-jp'} text-2xl font-bold min-w-0 [overflow-wrap:anywhere]`}>{o.front}</span>
                </button>
              )
            })}
          </div>
        )}
        {effMode === 'flip' && !revealed && (
          <button onClick={() => setRevealed(true)} className="rounded-full bg-ink px-8 py-3 font-bold text-white">
            Lật thẻ <span className="ml-1 text-xs opacity-70">(Space)</span>
          </button>
        )}

        {/* MẶT SAU */}
        {revealed && (
          <div className="flex w-full flex-col items-center gap-3 border-t-2 border-dashed border-line pt-5">
            {front && (
              <span className={`${zh ? 'font-zh' : 'font-jp'} font-bold ${item.kind === 'grammar' ? 'text-3xl sm:text-5xl' : 'text-6xl'}`}>
                {zh && item.num ? <HanziColored hanzi={item.front} num={item.num} color={toneColor} /> : item.front}
              </span>
            )}
            {zh ? (
              <div className="flex items-center gap-2">
                <button onClick={playItem} aria-label="Nghe" className="flex h-9 w-9 items-center justify-center rounded-full bg-sand">
                  🔊
                </button>
                {item.num ? (
                  <Pinyin num={item.num} color={toneColor} className="text-3xl font-extrabold" />
                ) : (
                  <span className="text-2xl font-extrabold">{item.reading}</span>
                )}
              </div>
            ) : item.kind === 'grammar' ? null : (
              <div className="flex items-center gap-2">
                <SpeakButton text={item.own === 'sentence' ? item.front : item.reading || item.front} />
                <span className="font-jp text-2xl">{item.kind === 'kanji' ? item.sub : item.reading !== item.front ? item.reading : ''}</span>
              </div>
            )}
            {item.hanviet && <span className="text-sm font-extrabold tracking-wide">{item.hanviet}</span>}
            {!front && <span className="text-2xl font-extrabold">{item.meaning}</span>}
            {(item.kind !== 'kanji' || zh) && (item.sub || item.extra) && (
              <span className="flex items-center gap-1.5 text-xs font-bold text-muted">
                {item.sub}
                <ExtraTag extra={item.extra} />
              </span>
            )}
            {item.example && (
              <div className="mt-1 flex max-w-[640px] items-start gap-2 rounded-2xl bg-paper px-4 py-3 text-left">
                <SpeakButton text={item.example.ja} />
                <div className="flex flex-col">
                  <span className="text-lg leading-loose">
                    <Ruby text={item.example.ja} mode={furi} known={known} />
                  </span>
                  <span className="text-sm text-muted">{item.example.vi}</span>
                </div>
              </div>
            )}
            {effMode !== 'flip' && (
              <span className={`text-sm font-extrabold ${correct ? 'text-[#2E7D5F]' : 'text-[#C0384E]'}`}>
                {correct ? '✓ Đúng rồi! Enter để chấm “Nhớ”' : '✕ Chưa đúng. Enter để chấm “Quên”'}
              </span>
            )}
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {GRADES.map((g) => (
                <button
                  key={g.g}
                  onClick={() => grade(g.g)}
                  className={`flex min-w-[96px] flex-col items-center rounded-2xl px-4 py-2 font-extrabold ${
                    effMode !== 'flip' && ((correct && g.g === 'good') || (!correct && g.g === 'again')) ? 'ring-2 ring-ink' : ''
                  }`}
                  style={{ background: g.bg }}
                >
                  {g.name}
                  <span className="text-2xs font-bold opacity-70">
                    {g.key} · {previewLabel(card, g.g)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>
    </>
  )
}
