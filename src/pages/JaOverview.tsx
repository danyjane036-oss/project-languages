import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Blob } from '../components/Mascot'
import { ArrowDot, Bar, Card, LANG_COLOR, PillLink } from '../components/ui'
import { useCardMap, useDueCount } from '../lib/hooks'
import { kanjiGroupsOf, lessonsOf, topics, kanji as kanjiDb } from '../lib/ja'
import { lessonProgress, useCurrentLesson, useLessonFlags } from '../lib/progress'
import { setSetting } from '../lib/db'
import { Corner, CornerJump } from '../components/Corner'
import { READING_LINKS } from '../lib/links'

const LEVELS = [
  { id: 'N5', note: 'Bài 1–25 (DungMori)' },
  { id: 'N4', note: 'Bài 15–33 (DungMori)' },
  { id: 'N3', note: 'Soumatome · Mimikara', disabled: false },
]

const STAGES = [
  { key: 'kanji', name: 'Kanji', color: LANG_COLOR.ja },
  { key: 'vocab', name: 'Từ vựng', color: LANG_COLOR.mix },
  { key: 'grammar', name: 'Ngữ pháp + Đọc', color: LANG_COLOR.zh },
] as const

export default function JaOverview() {
  const current = useCurrentLesson()
  const [level, setLevel] = useState<string | null>(null)
  const lv = level ?? current?.level ?? 'N4'
  const cards = useCardMap()
  const flags = useLessonFlags()
  const due = useDueCount('ja')
  const navigate = useNavigate()
  const list = lessonsOf(lv)
  const groups = kanjiGroupsOf(lv)
  const [expanded, setExpanded] = useState(false)
  const [groupPick, setGroupPick] = useState<string | null>(null)
  const curNum = current?.level === lv ? current.number : undefined
  const inGroup = (name: string, n?: number) => {
    const [a, b] = name.split('-').map(Number)
    return n != null && n >= a && n <= (b || a)
  }
  const group =
    groups.find((g) => g.id === groupPick) ?? groups.find((g) => inGroup(g.name, curNum)) ?? groups[0]
  // Trên điện thoại chỉ hiện 6 bài, bắt đầu từ bài đang học
  const COLLAPSED = 6
  const curIdx = Math.max(0, list.findIndex((l) => l.key === current?.key))
  const winStart = Math.max(0, Math.min(curIdx, list.length - COLLAPSED))
  const inWindow = (i: number) => i >= winStart && i < winStart + COLLAPSED

  const kanjiLearned = cards ? [...cards.values()].filter((c) => c.kind === 'kanji' && c.reps > 0).length : 0
  const vocabLearned = cards ? [...cards.values()].filter((c) => c.kind === 'vocab' && c.lang === 'ja' && c.reps > 0).length : 0

  return (
    <>
      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[999_1_560px] flex-col gap-5 px-6 py-6 sm:px-9 sm:py-8">
          <div className="flex items-center gap-4">
            <Blob color={LANG_COLOR.ja} size={72} />
            <div className="flex flex-col">
              <span className="lbl">Phòng tiếng Nhật</span>
              <h1 className="m-0 font-jp text-[40px] font-bold leading-tight">日本語</h1>
            </div>
          </div>
          <p className="m-0 max-w-[620px] leading-relaxed text-[#3E3A36]">
            Mỗi bài đi theo lộ trình <b>Kanji → Từ vựng → Ngữ pháp + Đọc hiểu</b>. Không khoá chặng nào: bạn có thể nhảy
            qua lại tuỳ ý. Đang ôn lại N5 và N4 trước khi lên N3.
          </p>
          <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap" role="tablist" aria-label="Chọn cấp độ">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                role="tab"
                aria-selected={lv === l.id}
                disabled={l.disabled}
                onClick={() => setLevel(l.id)}
                className={`flex flex-col items-start min-w-0 rounded-[18px] border-2 px-2.5 py-2.5 text-left sm:px-5 ${
                  lv === l.id ? 'border-ink bg-ink text-white' : 'border-line bg-white'
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                <span className="text-lg font-extrabold">{l.id}</span>
                <span className={`text-2xs sm:text-xs font-semibold ${lv === l.id ? 'text-[#ddd]' : 'text-muted'}`}>{l.note}</span>
              </button>
            ))}
          </div>
          <CornerJump lang="ja" />
        </Card>
        <Card className="flex flex-[1_1_300px] flex-col gap-4 !bg-pink px-7 py-7">
          <span className="lbl !text-[#4A2830]">Đang học</span>
          <span className="text-3xl font-extrabold">
            {current ? `${current.level} · Bài ${current.number}` : '…'}
          </span>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              [due?.length ?? 0, 'thẻ cần ôn'],
              [kanjiLearned, 'kanji đã học'],
              [vocabLearned, 'từ đã học'],
            ].map(([n, t]) => (
              <div key={t} className="rounded-2xl bg-white/60 px-2 py-3">
                <div className="text-2xl font-extrabold">{n}</div>
                <div className="text-2xs font-bold text-[#4A2830]">{t}</div>
              </div>
            ))}
          </div>
          {current && <PillLink to={`/ja/lesson/${current.level}/${current.number}`}>Vào bài</PillLink>}
        </Card>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {[
          { to: '/vocab?deck=due', t: 'Ôn thẻ đến hạn', s: `${due?.length ?? 0} thẻ · flashcard`, c: LANG_COLOR.mix },
          { to: '/vocab', t: 'Flashcard từ vựng', s: 'Lật thẻ · gõ cách đọc · nghe chọn', c: LANG_COLOR.ja },
          { to: '/ja/map', t: 'Bản đồ Nhật Bản', s: 'Từ vựng theo chủ đề · mẫu câu hằng ngày', c: LANG_COLOR.zh },
          { to: '/ja/writing', t: 'Luyện viết', s: 'Đặt câu · dịch · xếp câu ★ · chia động từ', c: LANG_COLOR.en },
          { to: '/ja/listening', t: 'Luyện nghe', s: 'Podcast YouTube · lặp đoạn A–B', c: LANG_COLOR.zh },
          { to: '/ja/keigo', t: 'Kính ngữ', s: 'Tôn kính · khiêm nhường · tình huống', c: LANG_COLOR.ja },
          { to: '/ja/jitadou', t: 'Tự động từ · Tha động từ', s: 'Cặp từ theo quy luật · が／を', c: LANG_COLOR.en },
          { to: '/ja/similar', t: 'Ngữ pháp tương đồng', s: 'So sánh N5, N4, N3 · ngữ pháp đánh sao', c: LANG_COLOR.mix },
        ].map((q) => (
          <Link key={q.to} to={q.to} className="card flex items-center gap-4 px-5 py-5 no-underline hover:-translate-y-0.5 transition-transform">
            <span className="h-11 w-11 shrink-0 rounded-full" style={{ background: q.c }} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-extrabold">{q.t}</span>
              <span className="text-xs text-muted">{q.s}</span>
            </span>
            <ArrowDot small />
          </Link>
        ))}
      </div>

      <Corner lang="ja" />

      <Card className="flex flex-col gap-4 px-4 py-6 sm:gap-5 sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-end justify-between gap-3 px-1 sm:px-0">
          <div className="flex flex-col gap-1">
            <span className="lbl">Lộ trình {lv}</span>
            <span className="text-xl font-extrabold">{list.length} bài</span>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-bold">
            {STAGES.map((s) => (
              <span key={s.key} className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full" style={{ background: s.color }} /> {s.name}
              </span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(230px,1fr))]">
          {list.map((l, i) => {
            const p = cards ? lessonProgress(l, cards, flags?.get(`ja:${l.key}`)) : undefined
            const isCur = current?.key === l.key
            return (
              <div
                key={l.key}
                className={`flex flex-col gap-3 rounded-[22px] border-2 bg-white p-3.5 sm:p-4 ${isCur ? 'border-ink' : 'border-line'} ${
                  !expanded && !inWindow(i) ? 'max-sm:hidden' : ''
                }`}
              >
                <Link
                  to={`/ja/lesson/${l.level}/${l.number}`}
                  className="flex flex-col no-underline sm:flex-row sm:items-baseline sm:justify-between"
                >
                  <span className="text-lg font-extrabold">Bài {l.number}</span>
                  <span className="text-xs font-bold text-muted">
                    {l.words.length} từ{l.kanji.length ? ` · ${l.kanji.length} kanji` : ''}
                  </span>
                </Link>
                <div className="flex flex-col gap-1.5">
                  {STAGES.map((s) => (
                    <div key={s.key} className="flex items-center gap-2">
                      <span className="w-[8.5em] shrink-0 text-2xs font-bold text-muted max-sm:hidden">{s.name}</span>
                      <div className="flex-1" title={s.name}>
                        <Bar pct={(p?.[s.key] ?? 0) * 100} color={s.color} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-xs font-extrabold">{p?.done ?? 0}/3 chặng</span>
                  {isCur ? (
                    <span className="rounded-full bg-sun px-2.5 py-1 text-2xs font-extrabold">Đang học</span>
                  ) : (
                    <button
                      onClick={async () => {
                        await setSetting('ja.currentLesson', l.key)
                        navigate(`/ja/lesson/${l.level}/${l.number}`)
                      }}
                      className="rounded-full px-2.5 py-1 text-2xs font-extrabold text-muted hover:bg-sand"
                    >
                      Học bài này
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        {list.length > COLLAPSED && (
          <button
            onClick={() => setExpanded((x) => !x)}
            aria-expanded={expanded}
            className="self-center rounded-full border-2 border-line px-5 py-2.5 text-sm font-bold hover:border-ink sm:hidden"
          >
            {expanded ? 'Thu gọn' : `Xem tất cả ${list.length} bài`}
          </button>
        )}
      </Card>

      {group && (
        <Card className="flex flex-col gap-4 px-4 py-6 sm:px-8 sm:py-7">
          <div className="flex flex-col gap-1 px-1 sm:px-0">
            <span className="lbl">Kanji {lv} theo nhóm</span>
            <span className="text-sm text-muted">
              {lv === 'N5'
                ? 'Các nhóm kanji N5 không trùng số bài từ vựng nên được để riêng ở đây.'
                : lv === 'N3'
                  ? 'Kanji Soumatome đã nằm trong từng bài (mỗi ngày học là một bài). Các chữ thêm từ Kanji 700 xếp theo bài của sách.'
                  : 'Mỗi nhóm được chia đôi vào 2 bài tương ứng.'}{' '}
              Bấm vào một chữ để xem chi tiết.
            </span>
          </div>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Nhóm kanji">
            {groups.map((g) => (
              <button
                key={g.id}
                role="tab"
                aria-selected={group.id === g.id}
                onClick={() => setGroupPick(g.id)}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold ${
                  group.id === g.id ? 'bg-ink text-white' : 'bg-sand hover:bg-line'
                }`}
              >
                {lv === 'N3' ? g.name : `Nhóm ${g.name}`}
                <span className={group.id === g.id ? 'text-[#bbb]' : 'text-muted'}>{g.kanji.length}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {group.kanji.map((k) => {
              const learned = (cards?.get(`k:${k}`)?.reps ?? 0) > 0
              return (
                <Link
                  key={k}
                  to={`/ja/kanji/${encodeURIComponent(k)}`}
                  title={`${kanjiDb[k]?.hanviet ?? ''}`}
                  className={`flex h-14 w-14 flex-col items-center justify-center rounded-2xl border-2 no-underline ${
                    learned ? 'border-transparent bg-pink' : 'border-line bg-white hover:border-ink'
                  }`}
                >
                  <span className="font-jp text-2xl leading-none">{k}</span>
                  <span className="mt-0.5 text-4xs font-extrabold text-muted">{kanjiDb[k]?.hanviet}</span>
                </Link>
              )
            })}
          </div>
          <Link to={`/vocab?deck=kg:${group.id}`} className="inline-flex items-center gap-2 self-start text-sm font-bold no-underline">
            Học {lv === 'N3' ? group.name : `nhóm ${group.name}`} bằng flashcard <ArrowDot small />
          </Link>
        </Card>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-5">
        <Card className="flex flex-col gap-3 px-7 py-6">
          <span className="lbl">Từ vựng theo chủ đề</span>
          {topics.map((t) => (
            <Link
              key={t.id}
              to={`/vocab?deck=t:${t.id}`}
              className="flex items-center justify-between border-b border-[#ECE6DF] py-2.5 no-underline"
            >
              <span className="font-bold">{t.name}</span>
              <span className="flex items-center gap-3 text-sm text-muted">
                {t.words.length} từ <ArrowDot small />
              </span>
            </Link>
          ))}
        </Card>
        <Card className="flex flex-col gap-3 px-7 py-6">
          <span className="lbl">Đọc thêm (link ngoài)</span>
          {READING_LINKS.map((r) => (
            <a
              key={r.url}
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 border-b border-[#ECE6DF] py-2.5 no-underline"
            >
              <span className="flex flex-col">
                <span className="font-bold">{r.name}</span>
                <span className="text-xs text-muted">{r.note}</span>
              </span>
              <span className="text-sm font-bold">↗</span>
            </a>
          ))}
        </Card>
      </div>
    </>
  )
}
