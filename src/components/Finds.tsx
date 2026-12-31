import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { db, type Card as SrsCard, type Find, type Lang } from '../lib/db'
import { deleteFind, findCardId, restoreFind, useFinds } from '../lib/corner'
import { nextReview } from '../lib/en'
import { useCardMap } from '../lib/hooks'
import { isDue, review, type Grade } from '../lib/srs'
import { ErrorText, Field, MoreButton, Pill, PlusIcon, Undo } from './corner-parts'
import { FuriToggle, useFuri } from './topics'
import { ArrowDot, Card, SpeakButton } from './ui'
import { PinyinToggle, useZhPrefs } from './zh'

const VI = {
  title: 'Từ và câu bên ngoài',
  sub: 'Từ, câu bạn gặp khi xem phim, nói chuyện, đi chơi.',
  all: 'Tất cả',
  words: 'Từ',
  sentences: 'Câu',
  word: 'Từ',
  sentence: 'Câu',
  add: 'Thêm từ hoặc câu',
  newWord: 'Ghi từ mới',
  newSentence: 'Ghi câu mới',
  editing: 'Sửa',
  meaning: 'Nghĩa',
  source: 'Gặp ở đâu (không bắt buộc)',
  sourceHint: 'Phim, bạn bè, biển hiệu',
  need: 'Điền ít nhất từ hoặc câu và nghĩa nhé.',
  save: 'Lưu',
  cancel: 'Hủy',
  edit: 'Sửa',
  del: 'Xóa',
  more: 'Thao tác khác',
  deleted: 'Đã xóa.',
  undo: 'Hoàn tác',
  review: 'Ôn bằng flashcard',
  find: 'Tìm từ, câu hoặc nghĩa',
  empty: 'Chưa có gì ở mục này.',
  kind: 'Loại',
  show: 'Lọc',
  listen: 'Nghe',
}
const EN: typeof VI = {
  title: 'Found outside class',
  sub: 'Phrases and sentences you pick up from films, friends and travel.',
  all: 'All',
  words: 'Phrases',
  sentences: 'Sentences',
  word: 'Phrase',
  sentence: 'Sentence',
  add: 'Add a phrase or sentence',
  newWord: 'New phrase',
  newSentence: 'New sentence',
  editing: 'Edit',
  meaning: 'Meaning',
  source: 'Where you found it (optional)',
  sourceHint: 'A film, a friend, a sign',
  need: 'Fill in at least the phrase or sentence and its meaning.',
  save: 'Save',
  cancel: 'Cancel',
  edit: 'Edit',
  del: 'Delete',
  more: 'More actions',
  deleted: 'Deleted.',
  undo: 'Undo',
  review: 'Review as flashcards',
  find: 'Search phrases or meanings',
  empty: 'Nothing here yet.',
  kind: 'Type',
  show: 'Filter',
  listen: 'Listen',
}
const SETUP: Record<Lang, { reading?: string; word: string; wordReading?: string; sentence: string; sentenceReading?: string; font: string; voice: 'ja-JP' | 'zh-CN' | 'en-US' }> = {
  ja: { reading: 'Cách đọc (hiragana)', word: '推し', wordReading: 'おし', sentence: '袋はご利用ですか。', sentenceReading: 'ふくろはごりようですか。', font: 'font-jp', voice: 'ja-JP' },
  zh: { reading: 'Pinyin', word: '靠谱', wordReading: 'kàopǔ', sentence: '慢慢来，不着急。', sentenceReading: 'Mànmàn lái, bù zhāojí.', font: 'font-zh', voice: 'zh-CN' },
  en: { word: 'to wing it', sentence: 'It completely slipped my mind.', font: '', voice: 'en-US' },
}

type Filter = 'all' | Find['kind']
const BLANK = { text: '', reading: '', meaning: '', source: '' }

/** Từ và câu tự ghi của một ngoại ngữ. Đặt `key={lang}` khi trang đổi ngôn ngữ. */
export function Finds({ lang }: { lang: Lang }) {
  const t = lang === 'en' ? EN : VI
  const s = SETUP[lang]
  const finds = useFinds(lang)
  const { furi } = useFuri()
  const { pinyin } = useZhPrefs()
  const hanCards = useCardMap('kanji')
  const mode = lang === 'ja' ? furi : lang === 'zh' ? pinyin : 'none'
  // "Chỉ chữ chưa học": ẩn cách đọc khi mọi chữ Hán trong từ/câu đều đã học
  const showReading = (text: string) => {
    if (mode !== 'smart') return mode === 'all'
    const han = text.match(/\p{Script=Han}/gu)
    return !han || han.some((ch) => !hanCards?.get(`${lang === 'ja' ? 'k' : 'h'}:${ch}`)?.reps)
  }
  const [filter, setFilter] = useState<Filter>('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [gone, setGone] = useState<{ find: Find; card?: SrsCard } | null>(null)
  const [reviewing, setReviewing] = useState(false)
  const [kind, setKind] = useState<Find['kind']>('word')
  const [v, setV] = useState(BLANK)
  const [editing, setEditing] = useState<string | null>(null)
  const [need, setNeed] = useState(false)
  const [formOpen, setFormOpen] = useState(false) // chỉ dùng trên điện thoại; màn to luôn hiện ô ghi
  const formRef = useRef<HTMLFormElement>(null)

  const list = finds ?? []
  const needle = q.trim().toLowerCase()
  const shown = list.filter(
    (f) => (filter === 'all' || f.kind === filter) && (!needle || [f.text, f.reading, f.meaning, f.source].join(' ').toLowerCase().includes(needle)),
  )
  const word = kind === 'word'
  const set = (k: keyof typeof BLANK) => (x: string) => {
    setV((o) => ({ ...o, [k]: x }))
    setNeed(false)
  }
  const close = () => {
    setV(BLANK)
    setEditing(null)
    setNeed(false)
    setFormOpen(false)
  }
  const save = async () => {
    const row = { kind, text: v.text.trim(), reading: v.reading.trim(), meaning: v.meaning.trim(), source: v.source.trim() }
    if (!row.text || !row.meaning) return setNeed(true)
    if (editing) await db.finds.update(editing, row)
    else {
      await db.finds.add({ id: crypto.randomUUID(), lang, at: Date.now(), ...row })
      setFilter('all')
      setQ('')
    }
    setGone(null)
    close()
  }
  const startEdit = (f: Find) => {
    setKind(f.kind)
    setV({ text: f.text, reading: f.reading, meaning: f.meaning, source: f.source })
    setEditing(f.id)
    setNeed(false)
    setFormOpen(true)
    setOpen(null)
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ block: 'nearest' }))
  }

  const reviewCls = 'inline-flex min-h-11 items-center gap-2.5 rounded-full border-2 border-line bg-white py-1.5 pl-5 pr-2 text-sm font-bold no-underline hover:border-ink'
  return (
    <Card className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-[1_1_280px] flex-col">
          <h2 className="m-0 text-xl font-extrabold">{t.title}</h2>
          <span className="text-sm text-muted">{t.sub}</span>
        </div>
        {list.length > 0 &&
          !reviewing &&
          (lang === 'en' ? (
            <button type="button" className={reviewCls} onClick={() => setReviewing(true)}>
              {t.review} <ArrowDot />
            </button>
          ) : (
            <Link to={`/vocab?deck=${lang === 'zh' ? 'zmine' : 'mine'}`} className={reviewCls}>
              {t.review} <ArrowDot />
            </Link>
          ))}
      </div>

      {reviewing ? (
        <EnglishReview finds={list} onExit={() => setReviewing(false)} />
      ) : (
        <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
          {!formOpen && (
            <Pill tone="dark" className="w-full md:hidden" onClick={() => setFormOpen(true)}>
              <PlusIcon /> {t.add}
            </Pill>
          )}
          <form
            ref={formRef}
            className={`flex min-w-0 flex-[1_1_min(100%,340px)] scroll-m-4 flex-col gap-3.5 rounded-[22px] bg-sand p-4 sm:p-5 ${formOpen ? '' : 'max-md:hidden'}`}
            onSubmit={(e) => {
              e.preventDefault()
              void save()
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <h3 className="m-0 text-lg font-extrabold">{editing ? t.editing : word ? t.newWord : t.newSentence}</h3>
              <Seg
                className="bg-white"
                label={t.kind}
                value={kind}
                onChange={setKind}
                items={[
                  { id: 'word', name: t.word },
                  { id: 'sentence', name: t.sentence },
                ]}
              />
            </div>
            <Field label={word ? t.word : t.sentence} lang={s.voice} value={v.text} placeholder={word ? s.word : s.sentence} className={`${s.font} !text-lg`} onChange={set('text')} />
            {s.reading && <Field label={s.reading} value={v.reading} placeholder={word ? s.wordReading : s.sentenceReading} className={lang === 'ja' ? 'font-jp' : ''} onChange={set('reading')} />}
            <Field label={t.meaning} value={v.meaning} onChange={set('meaning')} />
            <Field label={t.source} value={v.source} placeholder={t.sourceHint} onChange={set('source')} />
            {need && <ErrorText>{t.need}</ErrorText>}
            <div className="flex flex-wrap gap-2">
              <Pill tone="dark" submit>
                {t.save}
              </Pill>
              <Pill className={editing ? '' : 'md:hidden'} onClick={close}>
                {t.cancel}
              </Pill>
            </div>
          </form>

          <div className="flex min-w-0 flex-[999_1_min(100%,420px)] flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <Seg
                className="bg-sand"
                label={t.show}
                value={filter}
                onChange={setFilter}
                items={[
                  { id: 'all', name: t.all, count: list.length },
                  { id: 'word', name: t.words, count: list.filter((f) => f.kind === 'word').length },
                  { id: 'sentence', name: t.sentences, count: list.filter((f) => f.kind === 'sentence').length },
                ]}
              />
              {lang === 'ja' && <FuriToggle />}
              {lang === 'zh' && <PinyinToggle />}
            </div>
            {list.length > 0 && (
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label={t.find}
                placeholder={t.find}
                className="w-full rounded-full border-2 border-line bg-white px-5 py-2.5 text-base font-semibold outline-none placeholder:text-[#6B655F] focus:border-ink"
              />
            )}
            {gone && (
              <Undo
                text={t.deleted}
                action={t.undo}
                onClick={async () => {
                  await restoreFind(gone.find, gone.card)
                  setGone(null)
                }}
              />
            )}
            {finds && !shown.length && <p className="m-0 text-sm text-muted">{t.empty}</p>}
            <ul className="m-0 flex max-h-[640px] list-none flex-col overflow-y-auto p-0">
              {shown.map((f) => (
                <li key={f.id} className="flex flex-col gap-2 border-t-2 border-[#ECE6DF] py-3">
                  <div className="flex items-start gap-2">
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5 [overflow-wrap:anywhere]">
                      <span className="flex flex-wrap items-baseline gap-x-3">
                        <b lang={s.voice} className={`text-xl font-bold ${s.font}`}>
                          {f.text}
                        </b>
                        {f.reading && showReading(f.text) && <span className={`text-sm text-muted ${lang === 'ja' ? 'font-jp' : ''}`}>{f.reading}</span>}
                      </span>
                      <span>{f.meaning}</span>
                      {f.source && <span className="text-xs text-[#5C5751]">{f.source}</span>}
                    </div>
                    <span className="flex h-11 items-center">
                      <SpeakButton text={f.text} lang={s.voice} label={`${t.listen}: ${f.text}`} />
                    </span>
                    <MoreButton open={open === f.id} label={`${t.more}: ${f.text}`} onClick={() => setOpen((o) => (o === f.id ? null : f.id))} />
                  </div>
                  {open === f.id && (
                    <div className="flex flex-wrap gap-2">
                      <Pill onClick={() => startEdit(f)}>{t.edit}</Pill>
                      <Pill
                        tone="pink"
                        onClick={async () => {
                          setGone({ find: f, card: await deleteFind(f) })
                          setOpen(null)
                          if (editing === f.id) close()
                        }}
                      >
                        {t.del}
                      </Pill>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Card>
  )
}

function Seg<T extends string>({ items, value, onChange, label, className }: { items: { id: T; name: string; count?: number }[]; value: T; onChange: (v: T) => void; label: string; className: string }) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap self-start rounded-full p-1 ${className}`}>
      {items.map((i) => (
        <button
          key={i.id}
          type="button"
          aria-pressed={value === i.id}
          onClick={() => onChange(i.id)}
          className={`min-h-10 rounded-full px-4 py-1.5 text-sm font-bold ${value === i.id ? 'bg-ink text-white' : 'hover:bg-line'}`}
        >
          {i.name}
          {i.count != null && <span className={`ml-1.5 ${value === i.id ? 'text-[#bbb]' : 'text-muted'}`}>{i.count}</span>}
        </button>
      ))}
    </div>
  )
}

const GRADES: { g: Grade; name: string; bg: string }[] = [
  { g: 'again', name: 'Again', bg: '#FFB5C1' },
  { g: 'hard', name: 'Hard', bg: '#F2EDE7' },
  { g: 'good', name: 'Good', bg: '#B7E1D1' },
  { g: 'easy', name: 'Easy', bg: '#A9D3FF' },
]

/** Lật thẻ cho phần tiếng Anh (tiếng Nhật, Trung dùng trang flashcard chung ở /vocab). */
function EnglishReview({ finds, onExit }: { finds: Find[]; onExit: () => void }) {
  const cards = useCardMap('vocab')
  const [queue, setQueue] = useState<Find[] | null>(null)
  const [pos, setPos] = useState(0)
  const [shown, setShown] = useState(false)
  const busy = useRef(false)

  // chốt danh sách lúc bắt đầu, để chấm một thẻ không làm xáo lại
  useEffect(() => {
    if (!cards || queue) return
    setQueue(finds.filter((f) => !cards.get(findCardId(f))?.reps || isDue(cards.get(findCardId(f)))))
  }, [cards, queue, finds])

  if (!cards || !queue) return null
  const f = queue[pos] as Find | undefined
  const box = (children: ReactNode) => <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-[22px] bg-sand px-5 py-7 text-center">{children}</div>
  const back = (
    <Pill className="self-center" onClick={onExit}>
      Back to the list
    </Pill>
  )
  if (!f)
    return (
      <div className="flex flex-col gap-4">
        {box(
          <>
            <span className="text-xl font-extrabold">{queue.length ? 'Set finished' : 'Nothing is due right now'}</span>
            <span className="font-semibold">Each one comes back when it is due.</span>
            <Pill
              onClick={() => {
                setQueue(finds)
                setPos(0)
              }}
            >
              Go through all {finds.length}
            </Pill>
          </>,
        )}
        {back}
      </div>
    )
  const card = cards.get(findCardId(f))
  const grade = async (g: Grade) => {
    if (busy.current) return
    busy.current = true
    try {
      await review(findCardId(f), 'en', 'vocab', g)
      if (g === 'again') setQueue([...queue, f])
      setPos(pos + 1)
      setShown(false)
    } finally {
      busy.current = false
    }
  }
  return (
    <div className="flex flex-col gap-4">
      {box(
        <>
          <span className="text-sm font-bold text-muted">
            {pos + 1} of {queue.length}
          </span>
          <span className="max-w-full text-3xl font-extrabold [overflow-wrap:anywhere]">{f.text}</span>
          <SpeakButton text={f.text} lang="en-US" label="Listen" />
          {shown && (
            <>
              <span className="text-lg font-bold">{f.meaning}</span>
              {f.source && <span className="text-sm text-muted">{f.source}</span>}
            </>
          )}
        </>,
      )}
      {shown ? (
        <div className="grid grid-cols-4 gap-2">
          {GRADES.map((g) => (
            <button key={g.g} type="button" onClick={() => void grade(g.g)} className="flex min-h-14 flex-col items-center justify-center rounded-2xl px-1 py-2 font-extrabold" style={{ background: g.bg }}>
              {g.name}
              <span className="text-2xs font-bold text-muted">{nextReview(card, g.g)}</span>
            </button>
          ))}
        </div>
      ) : (
        <Pill tone="dark" className="self-center" onClick={() => setShown(true)}>
          Flip the card
        </Pill>
      )}
      {back}
    </div>
  )
}
