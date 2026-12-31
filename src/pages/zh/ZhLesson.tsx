import { useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { BackLink, Bar, Card, PillLink } from '../../components/ui'
import { HanziColored, Pinyin, PinyinOptions, PlayButton, ExtraToggle, ToneColorToggle, ExtraTag, ZhSentence, useKnownHanzi, useZhPrefs } from '../../components/zh'
import { db, logActivity, setSetting, type WritingAttempt } from '../../lib/db'
import { ClozeCard, EssayCard, ListeningCard, PassageCard } from '../../components/ZhSkills'
import { useCardMap, useSetting, useZhCurrentLesson } from '../../lib/hooks'
import { setLessonFlag, useLessonFlags } from '../../lib/progress'
import { review } from '../../lib/srs'
import { hanzi, lessonName, lessonView, wordsOfLesson, zhFlagKey, zhLesson, zhLessons, zhWordClass, type ZhExercise, type ZhWord, type ZhLesson as Lesson, type ZhText, type ZhReading } from '../../lib/zh'
import { ZH_STAGES, zhProgress } from './ZhOverview'
import { POS_TEXT } from '../../lib/ja'

type Tab = (typeof ZH_STAGES)[number]['key'] | 'reading' | 'listening'

/** Hai chặng luyện đoạn, chỉ có ở bài HSK 4. */
const SKILL_STAGES = [
  { key: 'reading', name: 'Đọc hiểu', color: '#B7E1D1' },
  { key: 'listening', name: 'Nghe', color: '#A9D3FF' },
] as const

export default function ZhLesson() {
  const { n = '1' } = useParams()
  const showExtra = useSetting<boolean>('zh.showExtra', true)
  const raw = zhLesson(Number(n))
  const lesson = raw && lessonView(raw, showExtra)
  const cards = useCardMap()
  const flags = useLessonFlags()
  const cur = useZhCurrentLesson()
  const [tab, setTab] = useState<Tab>('chars')

  if (!lesson)
    return (
      <Card className="flex flex-col items-start gap-4 px-8 py-10">
        <BackLink to="/zh">Về trang tiếng Trung</BackLink>
        <h1 className="m-0 text-3xl font-extrabold">Không có bài {n}</h1>
      </Card>
    )

  const flag = flags?.get(zhFlagKey(lesson.n))
  const p = cards ? zhProgress(lesson, cards, flag) : undefined
  const prev = zhLessons.find((l) => l.n === lesson.n - 1)
  const next = zhLessons.find((l) => l.n === lesson.n + 1)
  const skills = lesson.skills
  const stages: { key: Tab; name: string; color: string }[] = skills ? [...ZH_STAGES.slice(0, 3), ...SKILL_STAGES, ZH_STAGES[3]] : [...ZH_STAGES]
  const toggleWriting = async (v: boolean) => {
    await setLessonFlag(zhFlagKey(lesson.n), { writingDone: v })
    if (v) await logActivity('zh', 'lesson', 1, 10)
  }
  const pct = (k: Tab) => (k === 'reading' ? (flag?.readingDone ? 1 : 0) : k === 'listening' ? (flag?.listeningDone ? 1 : 0) : (p?.[k] ?? 0))

  return (
    <>
      <Card className="flex flex-col gap-5 px-8 py-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackLink to="/zh">中文 · HSK {lesson.level}</BackLink>
          <div className="flex items-center gap-2 text-sm font-bold">
            {prev && (
              <Link to={`/zh/lesson/${prev.n}`} className="rounded-full px-3 py-2 no-underline hover:bg-sand">
                ← {lessonName(prev.n)}
              </Link>
            )}
            {next && (
              <Link to={`/zh/lesson/${next.n}`} className="rounded-full px-3 py-2 no-underline hover:bg-sand">
                {lessonName(next.n)} →
              </Link>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-zh text-2xl font-bold text-muted">{lesson.zh}</span>
            <h1 className="m-0 text-[40px] font-extrabold leading-tight">
              {lessonName(lesson.n)} · {lesson.title}
            </h1>
            <span className="text-muted">
              {lesson.topic} · {lesson.chars.length} chữ · {lesson.words.length} từ{lesson.exercises.length ? ` · ${lesson.exercises.length} bài luyện viết` : ''}
            </span>
            {lesson.level < 4 && (
              <span className="mt-1">
                <ExtraToggle />
              </span>
            )}
          </div>
          {cur === lesson.n ? (
            <span className="rounded-full bg-sun px-4 py-2 text-sm font-extrabold">Bài đang học</span>
          ) : (
            <button onClick={() => setSetting('zh.lesson', lesson.n)} className="rounded-full border-2 border-ink px-4 py-2 text-sm font-extrabold">
              Đặt làm bài đang học
            </button>
          )}
        </div>
        <div className={`grid grid-cols-2 gap-3 ${skills ? 'md:grid-cols-3 xl:grid-cols-6' : 'md:grid-cols-4'}`} role="tablist" aria-label="Các chặng của bài">
          {stages.map((s, i) => (
            <button
              key={s.key}
              role="tab"
              aria-selected={tab === s.key}
              onClick={() => setTab(s.key)}
              className={`flex flex-col gap-2 rounded-[20px] border-2 px-4 py-3 text-left ${tab === s.key ? 'border-ink bg-white' : 'border-transparent bg-sand hover:border-line'}`}
            >
              <span className="text-sm font-extrabold">
                {i + 1} · {s.name}
              </span>
              <Bar pct={pct(s.key) * 100} color={s.color} />
              <span className="text-2xs font-bold text-muted">{Math.round(pct(s.key) * 100)}%</span>
            </button>
          ))}
        </div>
      </Card>

      {tab === 'chars' && <CharsTab n={lesson.n} chars={lesson.chars} />}
      {tab === 'words' && <WordsTab n={lesson.n} showExtra={showExtra} />}
      {tab === 'grammar' && lesson.text && <TextCard text={lesson.text} showExtra={showExtra && lesson.level < 4} />}
      {tab === 'grammar' && !lesson.text && <EmptyCard title="Bài khoá" />}
      {tab === 'grammar' && lesson.reading && <ReadingCard reading={lesson.reading} showExtra={showExtra} />}
      {tab === 'grammar' && (
        <GrammarTab
          lesson={lesson}
          done={!!flag?.grammarDone}
          onToggle={async (v) => {
            await setLessonFlag(zhFlagKey(lesson.n), { grammarDone: v })
            if (v) await logActivity('zh', 'lesson', 1, 10)
          }}
        />
      )}
      {tab === 'reading' && skills && (
        <>
          <PassageCard key={`r${lesson.n}`} passage={skills.reading} />
          <ClozeCard key={`c${lesson.n}`} cloze={skills.cloze} />
          <Done
            done={!!flag?.readingDone}
            label={flag?.readingDone ? 'Đã xong đọc hiểu' : 'Đánh dấu đã xong đọc hiểu (+10)'}
            onToggle={async (v) => {
              await setLessonFlag(zhFlagKey(lesson.n), { readingDone: v })
              if (v) await logActivity('zh', 'lesson', 1, 10)
            }}
          />
        </>
      )}
      {tab === 'listening' && skills && (
        <>
          {skills.listening.map((x, i) => (
            <ListeningCard key={`${lesson.n}-${i}`} item={x} index={i} />
          ))}
          <Done
            done={!!flag?.listeningDone}
            label={flag?.listeningDone ? 'Đã xong phần nghe' : 'Đánh dấu đã xong phần nghe (+10)'}
            onToggle={async (v) => {
              await setLessonFlag(zhFlagKey(lesson.n), { listeningDone: v })
              if (v) await logActivity('zh', 'lesson', 1, 10)
            }}
          />
        </>
      )}
      {tab === 'writing' && skills && <EssayCard key={`e${lesson.n}`} essay={skills.essay} id={`hsk4-${lesson.n}-essay`} />}
      {tab === 'writing' &&
        (lesson.exercises.length ? (
          <WritingTab lesson={lesson} done={!!flag?.writingDone} onToggle={toggleWriting} />
        ) : (
          <EmptyCard title="Luyện viết">
            <Done done={!!flag?.writingDone} onToggle={toggleWriting} label={flag?.writingDone ? 'Đã xong luyện viết' : 'Đánh dấu xong (+10)'} />
          </EmptyCard>
        ))}
    </>
  )
}

function CharsTab({ n, chars }: { n: number; chars: string[] }) {
  const cards = useCardMap('kanji')
  const { pinyin, toneColor } = useZhPrefs()
  const photos = useLiveQuery(async () => {
    const m = new Map<string, number>()
    await db.photos.where('kanji').startsWith('zh:').each((p) => m.set(p.kanji.slice(3), (m.get(p.kanji.slice(3)) ?? 0) + 1))
    return m
  }, [])
  return (
    <Card className="flex flex-col gap-5 px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="lbl">Chữ Hán mới của bài</span>
          <span className="text-sm text-muted">Bấm vào chữ để xem thứ tự nét, chữ Nhật tương ứng và tải ảnh bài viết tay.</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PinyinOptions />
          <PillLink to={`/vocab?deck=zc:${n}`}>Flashcard chữ Hán</PillLink>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
        {chars.map((c) => {
          const h = hanzi[c]
          const learned = (cards?.get(`h:${c}`)?.reps ?? 0) > 0
          return (
            <Link
              key={c}
              to={`/zh/hanzi/${encodeURIComponent(c)}`}
              className={`flex gap-3 rounded-[20px] border-2 p-4 no-underline ${learned ? 'border-transparent bg-[#E3F3EC]' : 'border-line bg-white hover:border-ink'}`}
            >
              <HanziColored hanzi={c} num={h.num} color={toneColor} className="text-[44px] leading-none" />
              <span className="flex min-w-0 flex-col gap-0.5">
                {pinyin !== 'none' && <Pinyin num={h.num} color={toneColor} className="text-sm font-extrabold" />}
                <span className="flex items-center gap-1.5 text-sm font-extrabold">
                  {h.hanviet}
                  <ExtraTag extra={h.extra} />
                </span>
                <span className="text-xs text-muted">
                  {h.ja ? (h.jaSame ? `= kanji ${h.ja}` : `kanji: ${h.ja}`) : 'không có trong kanji thường dùng'}
                </span>
                <span className="mt-1 text-2xs font-bold">
                  {learned ? '✓ đã học' : 'chưa học'}
                  {photos?.get(c) ? ` · ${photos.get(c)} ảnh` : ''}
                </span>
              </span>
            </Link>
          )
        })}
      </div>
    </Card>
  )
}

/** Cột "Loại từ": ký hiệu như bên tiếng Nhật (N, V, A, Adv…), chữ theo màu loại từ. */
function ZhClassCell({ w }: { w: ZhWord }) {
  const cls = zhWordClass(w)
  return (
    <div className="order-3 col-span-2 flex flex-wrap items-baseline gap-x-1.5 text-sm font-extrabold sm:order-none sm:col-span-1 sm:flex-col">
      {cls.map((c) => (
        <span key={c.label} className={POS_TEXT[c.pos]}>
          {c.label}
        </span>
      ))}
    </div>
  )
}

function WordsTab({ n, showExtra }: { n: number; showExtra: boolean }) {
  const words = wordsOfLesson(n, showExtra)
  const cards = useCardMap('vocab')
  const { pinyin, toneColor } = useZhPrefs()
  return (
    <Card className="flex flex-col gap-5 px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="lbl">Từ vựng · {words.length} từ</span>
          <span className="text-sm text-muted">Nút loa: ghi âm người thật (nếu thiếu thì ghép từng âm tiết đã ghi âm).</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PinyinOptions />
          <PillLink to={`/vocab?deck=zl:${n}`}>Học flashcard</PillLink>
        </div>
      </div>
      <div className="flex flex-col">
        <div className="hidden grid-cols-[minmax(170px,1fr)_96px_minmax(180px,1.6fr)_auto] gap-x-4 border-b-2 border-line pb-2 text-xs font-extrabold text-muted sm:grid">
          <span>Từ</span>
          <span>Loại từ</span>
          <span>Nghĩa</span>
          <span>Trạng thái</span>
        </div>
        {words.map((w) => {
          const c = cards?.get(`z:${w.id}`)
          return (
            <div
              key={w.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 border-b border-[#ECE6DF] py-3 sm:grid-cols-[minmax(170px,1fr)_96px_minmax(180px,1.6fr)_auto]"
            >
              <div className="order-1 flex items-center gap-3 sm:order-none">
                <PlayButton word={w} />
                <div className="flex flex-col">
                  <HanziColored hanzi={w.hanzi} num={w.num} color={toneColor} className="text-2xl font-bold" />
                  {pinyin !== 'none' && <Pinyin num={w.num} color={toneColor} className="text-sm font-bold" />}
                </div>
              </div>
              <ZhClassCell w={w} />
              <div className="order-4 col-span-2 flex flex-col gap-0.5 sm:order-none sm:col-span-1">
                <span className="flex items-center gap-2 font-semibold">
                  {w.vi}
                  <ExtraTag extra={w.extra} />
                </span>
                <span className="text-xs font-bold text-muted">
                  {[w.hanviet, w.trad && `phồn thể ${w.trad}`, w.classifiers.length ? `lượng từ: ${w.classifiers.join('、')}` : ''].filter(Boolean).join(' · ')}
                </span>
              </div>
              <span
                className={`order-2 justify-self-end rounded-full px-2.5 py-1 text-2xs font-extrabold sm:order-none ${!c || c.reps === 0 ? 'bg-sand text-muted' : c.state === 'review' ? 'bg-mint' : 'bg-pink'}`}
              >
                {!c || c.reps === 0 ? 'mới' : c.state === 'review' ? `ôn sau ${c.interval}n` : 'đang học'}
              </span>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

function Done({ done, onToggle, label }: { done: boolean; onToggle: (v: boolean) => void; label: string }) {
  return (
    <button onClick={() => onToggle(!done)} className={`self-start rounded-full px-5 py-3 text-sm font-extrabold ${done ? 'bg-mint' : 'bg-ink text-white'}`}>
      {done ? '✓ ' : ''}
      {label}
    </button>
  )
}

/** Phần đang để trống (HSK 1–3 chưa có bài khoá, bài luyện). */
function EmptyCard({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Card className="flex flex-col gap-3 px-8 py-7">
      <span className="lbl">{title}</span>
      <div className="rounded-[20px] border-2 border-dashed border-line px-5 py-8 text-center text-sm text-muted">Phần này đang để trống.</div>
      {children}
    </Card>
  )
}

function TextCard({ text, showExtra }: { text: ZhText; showExtra: boolean }) {
  const known = useKnownHanzi()
  const { pinyin, toneColor } = useZhPrefs()
  const [vi, setVi] = useState(false)
  const all = text.parts.flatMap((p) => p.lines.map((l) => l.zh)).join('')
  const marks = (hl: number[]) => (showExtra ? hl : hl.map((m) => (m === 3 ? 0 : m)))
  return (
    <Card className="flex flex-col gap-5 px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="lbl">Bài khoá</span>
          <span className="flex flex-wrap items-center gap-3 text-xs font-bold text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-5 rounded bg-sun/70" /> từ mới của bài
            </span>
            {showExtra && (
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-5 rounded bg-sky/70" /> từ mới ngoài sách
              </span>
            )}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PinyinOptions />
          <PlayButton text={all} label="Nghe cả bài (giọng máy)" />
          <button onClick={() => setVi(!vi)} className="rounded-full border-2 border-line px-4 py-2 text-sm font-bold hover:border-ink">
            {vi ? 'Ẩn bản dịch' : 'Xem bản dịch'}
          </button>
        </div>
      </div>
      <div className="text-center">
        <ZhSentence py={text.title_py} mode={pinyin} known={known} color={toneColor} className="text-[28px] font-bold leading-[2.2]" />
      </div>
      {text.parts.map((part, k) => (
        <div key={k} className="flex flex-col gap-2 rounded-[22px] bg-paper p-5">
          <span className="text-xs font-extrabold uppercase tracking-wide text-muted">
            {k + 1} · {part.scene}
          </span>
          {part.lines.map((l, j) => (
            <div key={j} className="flex items-start gap-3">
              <span className={`mt-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${l.sp === 'A' ? 'bg-pink' : l.sp === 'B' ? 'bg-mint' : 'bg-sky'}`}>
                {l.sp}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <ZhSentence py={l.py} mode={pinyin} known={known} color={toneColor} marks={marks(l.hl)} className="text-2xl leading-[2.2]" />
                {vi && <span className="text-sm text-muted">{l.vi}</span>}
              </div>
              <span className="mt-2">
                <PlayButton text={l.zh} label="Nghe câu (giọng máy)" size={32} />
              </span>
            </div>
          ))}
        </div>
      ))}
      <span className="text-xs text-muted">Bài khoá tự soạn theo chủ đề và ngữ pháp của bài, chỉ dùng từ đã học tới bài này.</span>
    </Card>
  )
}

/** Đọc hiểu: đoạn văn ngắn chỉ dùng từ đã học + câu hỏi tự chấm. */
function ReadingCard({ reading, showExtra }: { reading: ZhReading; showExtra: boolean }) {
  const known = useKnownHanzi()
  const { pinyin, toneColor } = useZhPrefs()
  const [vi, setVi] = useState(false)
  const [picked, setPicked] = useState<Record<number, number>>({})
  const marks = (hl: number[]) => (showExtra ? hl : hl.map((m) => (m === 3 ? 0 : m)))
  const all = reading.sentences.map((s) => s.zh).join('')
  const answered = Object.keys(picked).length
  const right = reading.questions.filter((q, i) => picked[i] === q.answer).length
  return (
    <Card className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="lbl">Đọc hiểu</span>
          <span className="text-sm text-muted">Đọc đoạn văn rồi trả lời câu hỏi bên dưới. Chỉ dùng từ đã học tới bài này.</span>
          <span className="flex flex-wrap items-center gap-3 text-xs font-bold text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-5 rounded bg-sun/70" /> từ mới của bài
            </span>
            {showExtra && (
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-5 rounded bg-sky/70" /> từ mới ngoài sách
              </span>
            )}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PinyinOptions />
          <PlayButton text={all} label="Nghe cả đoạn (giọng máy)" />
          <button onClick={() => setVi(!vi)} className="rounded-full border-2 border-line px-4 py-2 text-sm font-bold hover:border-ink">
            {vi ? 'Ẩn bản dịch' : 'Xem bản dịch'}
          </button>
        </div>
      </div>
      <div className="flex flex-col gap-3 rounded-[22px] bg-paper p-5">
        <div className="text-center">
          <ZhSentence py={reading.title_py} mode={pinyin} known={known} color={toneColor} className="text-2xl font-bold leading-[2.2]" />
          {vi && <div className="text-sm text-muted">{reading.vi_title}</div>}
        </div>
        {vi ? (
          reading.sentences.map((s, i) => (
            <div key={i} className="flex flex-col">
              <ZhSentence py={s.py} mode={pinyin} known={known} color={toneColor} marks={marks(s.hl)} className="text-2xl leading-[2.2]" />
              <span className="text-sm text-muted">{s.vi}</span>
            </div>
          ))
        ) : (
          <p className="m-0 text-2xl leading-[2.2]">
            {reading.sentences.map((s, i) => (
              <ZhSentence key={i} py={s.py} mode={pinyin} known={known} color={toneColor} marks={marks(s.hl)} />
            ))}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-4">
        <span className="lbl">Câu hỏi</span>
        {reading.questions.map((q, i) => {
          const p = picked[i]
          const done = p != null
          return (
            <div key={i} className="flex flex-col gap-2">
              <span className="font-bold">
                {i + 1}. {q.q}
              </span>
              <div className="flex flex-wrap gap-2">
                {q.options.map((o, j) => {
                  const st = !done
                    ? 'border-line bg-white hover:border-ink'
                    : j === q.answer
                      ? 'border-transparent bg-mint'
                      : j === p
                        ? 'border-transparent bg-pink'
                        : 'border-line bg-white opacity-60'
                  return (
                    <button
                      key={j}
                      disabled={done}
                      onClick={() => setPicked((x) => ({ ...x, [i]: j }))}
                      className={`rounded-full border-2 px-4 py-2 text-sm font-bold ${st}`}
                    >
                      {o}
                    </button>
                  )
                })}
              </div>
              {done && q.why && (
                <span className="text-sm text-muted">
                  {p === q.answer ? 'Đúng rồi. ' : 'Chưa đúng. '}Câu trong bài: <span className="font-zh text-ink">{q.why}</span>
                </span>
              )}
            </div>
          )
        })}
        {answered === reading.questions.length && (
          <div className="flex flex-wrap items-center gap-3 rounded-[20px] bg-sand px-5 py-3">
            <span className="font-extrabold">
              Đúng {right}/{reading.questions.length} câu{right === reading.questions.length ? ' 🎉' : ''}
            </span>
            <button onClick={() => setPicked({})} className="rounded-full px-3 py-1.5 text-sm font-bold hover:bg-white">
              Làm lại
            </button>
          </div>
        )}
      </div>
    </Card>
  )
}

function GrammarTab({ lesson, done, onToggle }: { lesson: Lesson; done: boolean; onToggle: (v: boolean) => void }) {
  const known = useKnownHanzi()
  const { pinyin, toneColor } = useZhPrefs()
  const hasExamples = lesson.grammar.some((g) => g.examples.length > 0)
  return (
    <Card className="flex flex-col gap-6 px-8 py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="lbl">Ngữ pháp</span>
        {hasExamples && <PinyinOptions />}
      </div>
      {lesson.grammar.map((g) => (
        <div key={g.pattern} className="flex flex-col gap-3 rounded-[22px] bg-paper p-5">
          <span className="flex items-center gap-2">
            <span className="font-zh text-xl font-bold">{g.pattern}</span>
            <ExtraTag extra={g.extra} />
          </span>
          {g.book && (
            <span className="text-sm font-bold text-muted">
              Trong sách: <span className="font-zh">{g.book}</span>
            </span>
          )}
          <span className="leading-relaxed">{g.explain}</span>
          {g.examples.map((e) => (
            <div key={e.zh} className="flex items-start gap-3 rounded-2xl bg-white px-4 py-3">
              <PlayButton text={e.zh} label="Nghe câu (giọng máy)" />
              <div className="flex flex-col">
                <ZhSentence py={e.py} mode={pinyin} known={known} color={toneColor} className="text-2xl leading-[2.2]" />
                <span className="text-sm text-muted">{e.vi}</span>
              </div>
            </div>
          ))}
        </div>
      ))}
      {!lesson.grammar.length && <div className="rounded-[20px] border-2 border-dashed border-line px-5 py-8 text-center text-sm text-muted">Sách không có điểm ngữ pháp ở bài này.</div>}
      {hasExamples && <span className="text-xs text-muted">Câu ví dụ dùng giọng đọc của trình duyệt (bộ ghi âm người thật chỉ có cho từ và âm tiết).</span>}
      <Done done={done} onToggle={onToggle} label={done ? 'Đã xong ngữ pháp' : 'Đánh dấu đã xong ngữ pháp (+10)'} />
    </Card>
  )
}

function WritingTab({ lesson, done, onToggle }: { lesson: Lesson; done: boolean; onToggle: (v: boolean) => void }) {
  const n = lesson.n
  const [i, setI] = useState(0)
  const attempts = useLiveQuery(() => db.writing.where('exerciseId').startsWith(`nhsk${lesson.level}-${lesson.local}-`).toArray(), [n])
  const last = (id: string) => attempts?.filter((a) => a.exerciseId === id).sort((a, b) => b.at - a.at)[0]?.grade
  const ex = lesson.exercises[Math.min(i, lesson.exercises.length - 1)]
  return (
    <div className="flex flex-wrap items-start gap-5">
      <Card className="flex flex-[1_1_240px] flex-col gap-1 px-5 py-5">
        <span className="lbl mb-2">Bài luyện</span>
        {lesson.exercises.map((e, k) => {
          const g = last(e.id)
          return (
            <button key={e.id} onClick={() => setI(k)} className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm ${k === i ? 'bg-ink text-white' : 'hover:bg-sand'}`}>
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: g === 'ok' ? '#3FA37E' : g === 'mid' ? '#E8B400' : g === 'bad' ? '#E05A6F' : '#DDD5CC' }}
              />
              <span className="font-bold">
                {k + 1}. {e.type === 'order' ? 'Xếp câu' : e.type === 'vz' ? 'Dịch Việt → Trung' : 'Dịch Trung → Việt'}
              </span>
              <ExtraTag extra={e.extra} className="ml-auto" />
            </button>
          )
        })}
        <div className="mt-3">
          <Done done={done} onToggle={onToggle} label={done ? 'Đã xong luyện viết' : 'Đánh dấu xong (+10)'} />
        </div>
      </Card>
      <div className="flex min-w-0 flex-[999_1_520px] flex-col">
        <ZhExerciseCard key={ex.id} ex={ex} onNext={i < lesson.exercises.length - 1 ? () => setI(i + 1) : undefined} />
      </div>
    </div>
  )
}

const shuffle = <T,>(a: T[]) => {
  const b = [...a]
  for (let k = b.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1))
    ;[b[k], b[j]] = [b[j], b[k]]
  }
  return b
}

const GRADES: { g: WritingAttempt['grade']; name: string; bg: string; srs: 'good' | 'hard' | 'again' }[] = [
  { g: 'ok', name: 'Đúng', bg: '#B7E1D1', srs: 'good' },
  { g: 'mid', name: 'Gần đúng', bg: '#FFE59A', srs: 'hard' },
  { g: 'bad', name: 'Sai', bg: '#FFB5C1', srs: 'again' },
]

function ZhExerciseCard({ ex, onNext }: { ex: ZhExercise; onNext?: () => void }) {
  const known = useKnownHanzi()
  const { pinyin, toneColor } = useZhPrefs()
  const tokens = useMemo(() => (ex.tokens ? shuffle(ex.tokens) : []), [ex])
  const [placed, setPlaced] = useState<number[]>([])
  const [text, setText] = useState('')
  const [shown, setShown] = useState(false)
  const [graded, setGraded] = useState(false)
  const built = placed.map((k) => tokens[k]).join('')
  const orderOk = ex.type === 'order' ? built === ex.answer : null
  const answers = ex.type === 'order' ? [ex.answer!] : ex.answers!

  async function grade(g: WritingAttempt['grade'], srs: 'good' | 'hard' | 'again') {
    setGraded(true)
    await db.writing.add({ exerciseId: ex.id, answer: ex.type === 'order' ? built : text, grade: g, at: Date.now() })
    await review(`zw:${ex.id}`, 'zh', 'writing', srs)
    await logActivity('zh', 'writing', 1, 3)
  }

  return (
    <Card className="flex flex-col gap-5 px-8 py-7">
      {ex.type === 'zv' ? <PinyinOptions /> : <ToneColorToggle />}
      {ex.type === 'order' && (
        <>
          <span className="text-sm font-bold text-muted">Xếp các từ thành câu: “{ex.vi}”</span>
          <div className="flex min-h-[64px] flex-wrap items-center gap-2 rounded-[20px] border-2 border-dashed border-line bg-white px-4 py-3">
            {placed.map((k, j) => (
              <button key={j} disabled={shown} onClick={() => setPlaced(placed.filter((_, x) => x !== j))} className="rounded-full bg-sun px-4 py-2 font-zh text-xl font-bold">
                {tokens[k]}
              </button>
            ))}
            {!placed.length && <span className="text-sm text-muted">Bấm các từ bên dưới theo thứ tự…</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            {tokens.map((t, k) => (
              <button
                key={k}
                disabled={placed.includes(k) || shown}
                onClick={() => setPlaced([...placed, k])}
                className="rounded-full border-2 border-ink bg-white px-4 py-2 font-zh text-xl font-bold disabled:opacity-30"
              >
                {t}
              </button>
            ))}
          </div>
        </>
      )}
      {ex.type !== 'order' && (
        <>
          <div className="flex items-start gap-3">
            {ex.type === 'zv' && <PlayButton text={ex.prompt} />}
            {ex.type === 'zv' && ex.py ? (
              <ZhSentence py={ex.py} mode={pinyin} known={known} color={toneColor} className="text-2xl leading-[2.2]" />
            ) : (
              <span className="text-2xl font-bold">{ex.prompt}</span>
            )}
          </div>
          {ex.note && <span className="text-sm text-muted">Gợi ý: {ex.note}</span>}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={shown}
            rows={3}
            placeholder={ex.type === 'vz' ? 'Gõ câu tiếng Trung bằng bộ gõ pinyin của máy…' : 'Viết bản dịch tiếng Việt…'}
            className={`w-full resize-y rounded-[20px] border-2 border-line bg-white px-5 py-4 text-xl outline-none focus:border-ink ${ex.type === 'vz' ? 'font-zh' : ''}`}
          />
        </>
      )}
      {!shown ? (
        <button
          onClick={() => setShown(true)}
          disabled={ex.type === 'order' ? placed.length < tokens.length : false}
          className="self-start rounded-full bg-ink px-6 py-3 font-bold text-white disabled:opacity-40"
        >
          Xem đáp án &amp; tự chấm
        </button>
      ) : (
        <div className="flex flex-col gap-3 rounded-[22px] bg-paper p-5">
          {orderOk != null && <span className={`font-extrabold ${orderOk ? 'text-[#2E7D5F]' : 'text-[#C0384E]'}`}>{orderOk ? '✓ Đúng thứ tự!' : '✕ Chưa đúng thứ tự.'}</span>}
          <span className="lbl">Đáp án tham khảo</span>
          {ex.type === 'zv'
            ? answers.map((a) => (
                <span key={a} className="text-lg">
                  {a}
                </span>
              ))
            : answers.map((a, k) => (
                <div key={a} className="flex items-start gap-2">
                  <PlayButton text={a} />
                  {k === 0 && ex.py ? (
                    <ZhSentence py={ex.py} mode="all" color={toneColor} className="text-xl leading-[2.2]" />
                  ) : (
                    <span className="font-zh text-xl">{a}</span>
                  )}
                </div>
              ))}
          {graded ? (
            <div className="flex items-center gap-3">
              <span className="font-extrabold">Đã lưu (+3 điểm).</span>
              {onNext && (
                <button onClick={onNext} className="rounded-full bg-ink px-5 py-2.5 font-bold text-white">
                  Bài tiếp →
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm font-extrabold">Bạn tự chấm:</span>
              {GRADES.map((b) => (
                <button
                  key={b.g}
                  onClick={() => grade(b.g, b.srs)}
                  className={`rounded-full px-5 py-2.5 font-extrabold ${orderOk != null && (orderOk ? b.g === 'ok' : b.g === 'bad') ? 'ring-2 ring-ink' : ''}`}
                  style={{ background: b.bg }}
                >
                  {b.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  )
}

