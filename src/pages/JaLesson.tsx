import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router'
import { ArrowDot, BackLink, Bar, Card, LANG_COLOR, PillLink, Ruby, SpeakButton } from '../components/ui'
import { useCardMap, useEdits, useKnownKanji, useSetting } from '../lib/hooks'
import { applyEdit, exampleOf, flags, getLesson, kanji as kanjiDb, lessons, writing, type Word } from '../lib/ja'
import { lessonProgress, setLessonFlag, useCurrentLesson, useLessonFlags } from '../lib/progress'
import { db, logActivity, setSetting } from '../lib/db'
import { JaGrammarTab } from '../components/JaGrammar'
import { UseWords } from '../components/UseWords'
import { kanjiTarget, type UseTarget } from '../lib/use-targets'

const TABS = [
  { id: 'kanji', name: '1 · Kanji', color: LANG_COLOR.ja },
  { id: 'vocab', name: '2 · Từ vựng', color: LANG_COLOR.mix },
  { id: 'grammar', name: '3 · Ngữ pháp + Đọc hiểu', color: LANG_COLOR.zh },
  { id: 'writing', name: '4 · Luyện viết', color: LANG_COLOR.en },
] as const
type Tab = (typeof TABS)[number]['id']

const TYPE_NAME: Record<string, string> = {
  vj: 'Dịch Việt → Nhật',
  jv: 'Dịch Nhật → Việt',
  star: 'Xếp câu ★',
  make: 'Đặt câu',
  diary: 'Nhật ký',
}

export default function JaLesson() {
  const { level = 'N4', num = '15' } = useParams()
  const key = `${level}:${parseInt(num, 10)}`
  const lesson = getLesson(key)
  const cards = useCardMap()
  const flagsMap = useLessonFlags()
  const current = useCurrentLesson()
  const [tab, setTab] = useState<Tab>(lesson && lesson.kanji.length === 0 ? 'vocab' : 'kanji')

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
      <Card className="flex flex-col gap-5 px-8 py-7">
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
            <h1 className="m-0 text-[40px] font-extrabold leading-tight">
              {level} · Bài {lesson.number}
            </h1>
            <span className="text-muted">
              {lesson.kanji.length} kanji · {lesson.words.length} từ vựng · {writing.filter((w) => w.lesson === key).length} bài luyện
              viết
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
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-col gap-2 rounded-[20px] border-2 px-4 py-3 text-left ${
                tab === t.id ? 'border-ink bg-white' : 'border-transparent bg-sand hover:border-line'
              }`}
            >
              <span className="text-sm font-extrabold">{t.name}</span>
              <Bar pct={pctOf(t.id)} color={t.color} />
              <span className="text-[11px] font-bold text-muted">{Math.round(pctOf(t.id))}%</span>
            </button>
          ))}
        </div>
      </Card>

      {tab === 'kanji' && <KanjiTab kanji={lesson.kanji} lessonKey={key} learned={(k) => (cards?.get(`k:${k}`)?.reps ?? 0) > 0} />}
      {tab === 'vocab' && <VocabTab words={lesson.words} lessonKey={key} />}
      {tab === 'grammar' && (
        <JaGrammarTab
          lessonKey={key}
          done={!!flag?.grammarDone}
          onToggle={async (v) => {
            await setLessonFlag(`ja:${key}`, { grammarDone: v })
            if (v) await logActivity('ja', 'lesson', 1, 10)
          }}
        />
      )}
      {tab === 'writing' && (
        <WritingTab
          lessonKey={key}
          done={!!flag?.writingDone}
          onToggle={async (v) => {
            await setLessonFlag(`ja:${key}`, { writingDone: v })
            if (v) await logActivity('ja', 'lesson', 1, 10)
          }}
        />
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
    <Card className="flex flex-col gap-5 px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="lbl">Kanji của bài</span>
          <span className="text-sm text-muted">
            Viết tay ra giấy rồi tải ảnh lên trong trang của từng chữ. Học thuộc bằng flashcard để tính tiến độ.
          </span>
        </div>
        <PillLink to={`/vocab?deck=lk:${lessonKey}`}>Flashcard kanji</PillLink>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3">
        {kanji.map((k) => {
          const info = kanjiDb[k]
          return (
            <Link
              key={k}
              to={`/ja/kanji/${encodeURIComponent(k)}`}
              className={`flex gap-3 rounded-[20px] border-2 p-4 no-underline ${
                learned(k) ? 'border-transparent bg-[#FFE9ED]' : 'border-line bg-white hover:border-ink'
              }`}
            >
              <span className="font-jp text-[44px] leading-none">{k}</span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-extrabold">{info?.hanviet}</span>
                <span className="truncate font-jp text-xs text-muted">{info?.on.join('・')}</span>
                <span className="truncate font-jp text-xs text-muted">{info?.kun.join('・')}</span>
                <span className="mt-1 text-[11px] font-bold">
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
        {list.map((w) => {
          const ex = exampleOf(w.word)
          const fl = flags[w.word]
          const c = cards?.get(`v:${w.id}`)
          return (
            <div key={w.id} className="grid grid-cols-[minmax(150px,1.1fr)_minmax(150px,1.6fr)_auto] items-start gap-4 border-b border-[#ECE6DF] py-3.5">
              <div className="flex items-start gap-2">
                <SpeakButton text={w.reading || w.word} />
                <div className="flex flex-col">
                  <span className="font-jp text-xl font-bold">{w.word}</span>
                  {w.reading && w.reading !== w.word && <span className="font-jp text-sm text-muted">{w.reading}</span>}
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-semibold">{w.meaning}</span>
                <span className="text-xs font-bold text-muted">
                  {[w.hanviet, w.type, w.group && `nhóm ${w.group}`].filter(Boolean).join(' · ')}
                </span>
                {showEx && ex && (
                  <div className="mt-1 flex items-start gap-2 rounded-2xl bg-paper px-3 py-2">
                    <SpeakButton text={ex.ja} />
                    <div className="flex flex-col">
                      <span className="text-[17px] leading-loose">
                        <Ruby text={ex.ja} mode={furi} known={known} highlight={w.word.replace(/[（(].*?[)）]/g, '').slice(0, 2)} />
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
                className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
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

function DoneToggle({ done, onToggle, label }: { done: boolean; onToggle: (v: boolean) => void; label: string }) {
  return (
    <button
      onClick={() => onToggle(!done)}
      className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold ${
        done ? 'bg-mint' : 'border-2 border-ink'
      }`}
    >
      <span className={`flex h-5 w-5 items-center justify-center rounded-full ${done ? 'bg-ink text-white' : 'border-2 border-ink'}`}>
        {done ? '✓' : ''}
      </span>
      {label}
    </button>
  )
}

function WritingTab({ lessonKey, done, onToggle }: { lessonKey: string; done: boolean; onToggle: (v: boolean) => void }) {
  const list = writing.filter((w) => w.lesson === lessonKey)
  const counts = list.reduce<Record<string, number>>((m, w) => ((m[w.type] = (m[w.type] ?? 0) + 1), m), {})
  return (
    <Card className="flex flex-col gap-5 px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="lbl">Luyện viết</span>
          <span className="text-sm text-muted">
            {list.length
              ? `${list.length} bài: ` + Object.entries(counts).map(([t, n]) => `${TYPE_NAME[t]} ×${n}`).join(' · ')
              : 'Bài này chưa có bài luyện viết soạn sẵn. Bạn vẫn có thể luyện chia động từ hoặc viết nhật ký.'}
          </span>
        </div>
        <PillLink to={`/ja/writing?lesson=${lessonKey}`}>{list.length ? 'Làm bài luyện viết' : 'Mở trang luyện viết'}</PillLink>
      </div>
      {list.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
          {list.map((w) => (
            <Link key={w.id} to={`/ja/writing?lesson=${lessonKey}&ex=${w.id}`} className="flex flex-col gap-1 rounded-[18px] border-2 border-line bg-white p-4 no-underline hover:border-ink">
              <span className="text-xs font-extrabold text-muted">{TYPE_NAME[w.type]}</span>
              <span className="line-clamp-2 font-jp font-semibold">{w.prompt ?? `${w.before ?? ''} ＿ ＿ ★ ＿ ${w.after ?? ''}`}</span>
            </Link>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <DoneToggle done={done} onToggle={onToggle} label="Đã xong luyện viết (+10 điểm)" />
        <Link to="/ja/writing?mode=conj" className="inline-flex items-center gap-2 text-sm font-bold no-underline">
          Luyện chia động từ <ArrowDot small />
        </Link>
      </div>
    </Card>
  )
}
