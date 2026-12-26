import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams, useSearchParams } from 'react-router'
import { BackLink, Bar, Card, LANG_COLOR, PillLink, Ruby, SpeakButton } from '../components/ui'
import { useCardMap, useEdits, useKnownKanji, useSetting } from '../lib/hooks'
import { applyEdit, exampleOf, flags, getLesson, kanji as kanjiDb, lessons, wordClass, wordForms, POS_TEXT, type Word } from '../lib/ja'
import { lessonProgress, setLessonFlag, useCurrentLesson, useLessonFlags } from '../lib/progress'
import { db, logActivity, setSetting } from '../lib/db'
import { JaGrammarTab } from '../components/JaGrammar'
import { UseWords } from '../components/UseWords'
import { kanjiTarget, type UseTarget } from '../lib/use-targets'
import { jitaOf } from '../lib/topics'
import { toVerb } from '../lib/conjugate'

const TABS = [
  { id: 'kanji', name: '1 · Kanji', short: 'Kanji', color: LANG_COLOR.ja },
  { id: 'vocab', name: '2 · Từ vựng', short: 'Từ vựng', color: LANG_COLOR.mix },
  { id: 'grammar', name: '3 · Ngữ pháp + Đọc hiểu', short: 'Ngữ pháp', color: LANG_COLOR.zh },
] as const
type Tab = (typeof TABS)[number]['id']

export default function JaLesson() {
  const { level = 'N4', num = '15' } = useParams()
  const key = `${level}:${parseInt(num, 10)}`
  const lesson = getLesson(key)
  const cards = useCardMap()
  const flagsMap = useLessonFlags()
  const current = useCurrentLesson()
  const [params] = useSearchParams()
  const [tab, setTab] = useState<Tab>(
    params.get('tab') === 'grammar' ? 'grammar' : lesson && lesson.kanji.length === 0 ? 'vocab' : 'kanji',
  )

  if (!lesson) {
    return (
      <Card className="flex flex-col items-start gap-4 px-8 py-10">
        <BackLink to="/ja">Về trang tiếng Nhật</BackLink>
        <h1 className="m-0 text-3xl font-extrabold">Chưa có dữ liệu cho {key.replace(':', ' · Bài ')}</h1>
      </Card>
    )
  }

  const flag = flagsMap?.get(`ja:${key}`)
  const p = cards ? lessonProgress(lesson, cards, flag) : undefined
  const idx = lessons.findIndex((l) => l.key === key)
  const prev = lessons[idx - 1]?.level === level ? lessons[idx - 1] : undefined
  const next = lessons[idx + 1]?.level === level ? lessons[idx + 1] : undefined
  const pctOf = (t: Tab) => (p ? p[t] * 100 : 0)

  return (
    <>
      <Card className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackLink to="/ja">日本語 · {level}</BackLink>
          <div className="flex items-center gap-2 text-sm font-bold">
            {prev && (
              <Link to={`/ja/lesson/${level}/${prev.number}`} className="rounded-full px-3 py-2 no-underline hover:bg-sand">
                ← Bài {prev.number}
              </Link>
            )}
            {next && (
              <Link to={`/ja/lesson/${level}/${next.number}`} className="rounded-full px-3 py-2 no-underline hover:bg-sand">
                Bài {next.number} →
              </Link>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 text-3xl font-extrabold leading-tight sm:text-[40px]">
              {level} · Bài {lesson.number}
            </h1>
            <span className="text-muted">
              {lesson.kanji.length} kanji · {lesson.words.length} từ vựng
            </span>
          </div>
          {current?.key === key ? (
            <span className="rounded-full bg-sun px-4 py-2 text-sm font-extrabold">Bài đang học</span>
          ) : (
            <button
              onClick={() => setSetting('ja.currentLesson', key)}
              className="rounded-full border-2 border-ink px-4 py-2 text-sm font-extrabold"
            >
              Đặt làm bài đang học
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3" role="tablist" aria-label="Chặng học">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-col justify-between gap-2 rounded-[20px] border-2 px-3 py-3 text-left sm:px-4 ${
                tab === t.id ? 'border-ink bg-white' : 'border-transparent bg-sand hover:border-line'
              }`}
            >
              <span className="text-sm font-extrabold">
                <span className="sm:hidden">{t.short}</span>
                <span className="max-sm:hidden">{t.name}</span>
              </span>
              <Bar pct={pctOf(t.id)} color={t.color} />
              <span className="text-2xs font-bold text-muted">{Math.round(pctOf(t.id))}%</span>
            </button>
          ))}
        </div>
      </Card>

      {tab === 'kanji' && <KanjiTab kanji={lesson.kanji} lessonKey={key} learned={(k) => (cards?.get(`k:${k}`)?.reps ?? 0) > 0} />}
      {tab === 'vocab' && <VocabTab words={lesson.words} lessonKey={key} />}
      {tab === 'grammar' && (
        <div className="text-grammar flex flex-col gap-5">
          <JaGrammarTab
            lessonKey={key}
            done={!!flag?.grammarDone}
            onToggle={async (v) => {
              await setLessonFlag(`ja:${key}`, { grammarDone: v })
              if (v) await logActivity('ja', 'lesson', 1, 10)
            }}
          />
        </div>
      )}
    </>
  )
}

/** Nút chuyển "Học · Đặt câu" trong tab Kanji và Từ vựng */
function SubSwitch({ value, onChange, label, n }: { value: 'learn' | 'use'; onChange: (v: 'learn' | 'use') => void; label: string; n: number }) {
  return (
    <div className="flex self-start rounded-full bg-sand p-1" role="tablist" aria-label={label}>
      {(
        [
          ['learn', 'Học', n],
          ['use', 'Đặt câu', null],
        ] as const
      ).map(([id, name, count]) => (
        <button
          key={id}
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={`rounded-full px-4 py-2 text-sm font-bold ${value === id ? 'bg-ink text-white' : ''}`}
        >
          {name} {count != null && <span className="opacity-60">{count}</span>}
        </button>
      ))}
    </div>
  )
}

function KanjiTab({ kanji, lessonKey, learned }: { kanji: string[]; lessonKey: string; learned: (k: string) => boolean }) {
  const photos = useCardPhotoCounts()
  const [sub, setSub] = useState<'learn' | 'use'>('learn')
  const targets = useMemo(() => kanji.map(kanjiTarget), [kanji])
  if (kanji.length && sub === 'use')
    return (
      <>
        <SubSwitch value={sub} onChange={setSub} label="Kanji: học hoặc đặt câu" n={kanji.length} />
        <UseWords key={lessonKey} targets={targets} title="Đặt câu với kanji của bài" />
      </>
    )
  if (!kanji.length)
    return (
      <Card className="px-8 py-8 text-muted">
        Bài này chưa có nhóm kanji riêng. Kanji N5 được xếp theo nhóm ở trang tổng quan tiếng Nhật.
      </Card>
    )
  return (
    <>
    <SubSwitch value={sub} onChange={setSub} label="Kanji: học hoặc đặt câu" n={kanji.length} />
    <Card className="flex flex-col gap-5 px-4 py-6 sm:px-8 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="lbl">Kanji của bài</span>
          <span className="text-sm text-muted">
            Viết tay ra giấy rồi tải ảnh lên trong trang của từng chữ. Học thuộc bằng flashcard để tính tiến độ.
          </span>
        </div>
        <PillLink to={`/vocab?deck=lk:${lessonKey}`}>Flashcard kanji</PillLink>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
        {kanji.map((k) => {
          const info = kanjiDb[k]
          return (
            <Link
              key={k}
              to={`/ja/kanji/${encodeURIComponent(k)}`}
              className={`flex gap-3 rounded-[20px] border-2 p-3 no-underline max-sm:flex-col sm:p-4 ${
                learned(k) ? 'border-transparent bg-[#FFE9ED]' : 'border-line bg-white hover:border-ink'
              }`}
            >
              <span className="font-jp text-[44px] leading-none">{k}</span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-extrabold">{info?.hanviet}</span>
                <span className="truncate font-jp text-xs text-muted">{info?.on.join('・')}</span>
                <span className="truncate font-jp text-xs text-muted">{info?.kun.join('・')}</span>
                <span className="mt-1 text-2xs font-bold">
                  {learned(k) ? '✓ đã học' : 'chưa học'}
                  {photos?.get(k) ? ` · ${photos.get(k)} ảnh` : ''}
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </Card>
    </>
  )
}

function useCardPhotoCounts() {
  return useLiveQuery(async () => {
    const m = new Map<string, number>()
    await db.photos.each((p) => m.set(p.kanji, (m.get(p.kanji) ?? 0) + 1))
    return m
  }, [])
}

/** Cột "Loại từ": chữ theo màu loại từ, động từ kèm nhóm, tính từ kèm đuôi い/な. */
function WordClassCell({ w }: { w: Word }) {
  const c = wordClass(w)
  const jt = c.pos === 'v' ? jitaOf(toVerb(w.word, w.reading, w.group)?.word ?? w.word) : undefined
  return (
    <div className={`order-3 col-span-2 flex flex-wrap items-baseline gap-x-1.5 text-sm font-extrabold sm:order-none sm:col-span-1 sm:flex-col sm:pt-1 ${POS_TEXT[c.pos]}`}>
      <span>
        {c.label}
        {jt && <span className="font-bold"> · {jt === 'ji' ? 'tự' : 'tha'}</span>}
      </span>
      {c.sub && <span className="text-xs">{c.sub}</span>}
    </div>
  )
}

function VocabTab({ words, lessonKey }: { words: Word[]; lessonKey: string }) {
  const edits = useEdits()
  const known = useKnownKanji()
  const cards = useCardMap('vocab')
  const furi = useSetting<'all' | 'smart' | 'none'>('ja.furigana', 'smart')
  const [showEx, setShowEx] = useState(true)
  const [sub, setSub] = useState<'learn' | 'use'>('learn')
  const list = useMemo(() => (edits ? words.map((w) => applyEdit(w, edits)) : words), [words, edits])
  const targets = useMemo<UseTarget[]>(
    () =>
      list.map((w) => ({
        id: `use:v:${w.id}`,
        head: w.word,
        reading: w.reading,
        meaning: w.meaning,
        hanviet: w.hanviet,
        must: [w.word, w.reading].filter(Boolean),
        example: exampleOf(w.word),
      })),
    [list],
  )

  if (sub === 'use')
    return (
      <>
        <SubSwitch value={sub} onChange={setSub} label="Từ vựng: học hoặc đặt câu" n={list.length} />
        <UseWords key={lessonKey} targets={targets} title={`Đặt câu với từ vựng · ${lessonKey.replace(':', ' · Bài ')}`} />
      </>
    )

  return (
    <>
    <SubSwitch value={sub} onChange={setSub} label="Từ vựng: học hoặc đặt câu" n={list.length} />
    <Card className="flex flex-col gap-5 px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="lbl">Từ vựng · {list.length} từ</span>
          <span className="text-sm text-muted">Câu ví dụ đang có cho một phần từ; mình sẽ bổ sung dần.</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Furigana"
            value={furi}
            onChange={(e) => setSetting('ja.furigana', e.target.value)}
            className="rounded-full border-2 border-line bg-white px-3 py-2 text-sm font-bold"
          >
            <option value="smart">Furigana thông minh</option>
            <option value="all">Luôn hiện furigana</option>
            <option value="none">Ẩn furigana</option>
          </select>
          <button onClick={() => setShowEx((x) => !x)} className="rounded-full border-2 border-line px-3 py-2 text-sm font-bold">
            {showEx ? 'Ẩn ví dụ' : 'Hiện ví dụ'}
          </button>
          <PillLink to={`/vocab?deck=l:${lessonKey}`}>Học flashcard</PillLink>
        </div>
      </div>
      <div className="flex flex-col">
        <div className="hidden grid-cols-[minmax(150px,1fr)_96px_minmax(200px,2fr)_auto] gap-x-4 border-b-2 border-line pb-2 text-xs font-extrabold text-muted sm:grid">
          <span>Từ</span>
          <span>Loại từ</span>
          <span>Nghĩa</span>
          <span>Trạng thái</span>
        </div>
        {list.map((w) => {
          const ex = exampleOf(w.word)
          const fl = flags[w.word]
          const c = cards?.get(`v:${w.id}`)
          return (
            <div key={w.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 border-b border-[#ECE6DF] py-3.5 sm:grid-cols-[minmax(150px,1fr)_96px_minmax(200px,2fr)_auto]">
              <div className="order-1 flex items-start gap-2 sm:order-none">
                <SpeakButton text={w.reading || w.word} />
                <div className="flex flex-col">
                  <span className="font-jp text-xl font-bold">{w.word}</span>
                  {w.reading && w.reading !== w.word && <span className="font-jp text-sm text-muted">{w.reading}</span>}
                </div>
              </div>
              <WordClassCell w={w} />
              <div className="order-4 col-span-2 flex flex-col gap-1 sm:order-none sm:col-span-1">
                <span className="font-semibold">{w.meaning}</span>
                {w.hanviet && <span className="text-xs font-bold text-muted">{w.hanviet}</span>}
                {showEx && ex && (
                  <div className="mt-1 flex items-start gap-2 rounded-2xl bg-paper px-3 py-2">
                    <SpeakButton text={ex.ja} />
                    <div className="flex flex-col">
                      <span className="text-lg leading-loose">
                        <Ruby text={ex.ja} mode={furi} known={known} words={wordForms(w)} />
                      </span>
                      <span className="text-sm text-muted">{ex.vi}</span>
                    </div>
                  </div>
                )}
                {fl && !edits?.get(w.id) && (
                  <div className="mt-1 flex flex-wrap items-center gap-2 rounded-2xl bg-[#FFF3C4] px-3 py-2 text-sm">
                    <span>
                      ⚠ Có thể gõ nhầm trong file: {fl.note} Đề xuất: <b className="font-jp">{fl.suggest}</b>
                    </span>
                    <button
                      onClick={() => db.edits.put({ id: w.id, [fl.field]: fl.suggest })}
                      className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-white"
                    >
                      Sửa
                    </button>
                  </div>
                )}
              </div>
              <span
                className={`order-2 justify-self-end rounded-full px-2.5 py-1 text-2xs font-extrabold sm:order-none ${
                  !c || c.reps === 0 ? 'bg-sand text-muted' : c.state === 'review' ? 'bg-mint' : 'bg-pink'
                }`}
              >
                {!c || c.reps === 0 ? 'mới' : c.state === 'review' ? `ôn sau ${c.interval}n` : 'đang học'}
              </span>
            </div>
          )
        })}
      </div>
    </Card>
    </>
  )
}
