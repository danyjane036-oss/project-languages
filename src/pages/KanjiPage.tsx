import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { BackLink, Card, Ruby, SpeakButton } from '../components/ui'
import { db } from '../lib/db'
import { PhotoSection } from '../components/PhotoSection'
import { KanjiStrokeAnimation, KanjiStrokeSteps } from '../components/KanjiStrokes'
import { UseWords } from '../components/UseWords'
import { kanjiTarget } from '../lib/use-targets'
import { examplesWithKanji, kanji as kanjiDb, kanjiGroups } from '../lib/ja'
import { FuriToggle, useFuri } from '../components/topics'
import { previewLabel, review, type Grade } from '../lib/srs'

const GRADES: { g: Grade; name: string; bg: string }[] = [
  { g: 'again', name: 'Quên', bg: '#FFB5C1' },
  { g: 'hard', name: 'Khó', bg: '#F2EDE7' },
  { g: 'good', name: 'Nhớ', bg: '#B7E1D1' },
  { g: 'easy', name: 'Dễ', bg: '#A9D3FF' },
]

export default function KanjiPage() {
  const { char = '' } = useParams()
  const k = decodeURIComponent(char)
  const info = kanjiDb[k]
  const { furi, known } = useFuri()
  const card = useLiveQuery(() => db.cards.get(`k:${k}`), [k])
  const [justGraded, setJustGraded] = useState<string | null>(null)

  const group = kanjiGroups.find((g) => g.kanji.includes(k))
  const i = group?.kanji.indexOf(k) ?? -1
  const prev = group && i > 0 ? group.kanji[i - 1] : undefined
  const next = group && i >= 0 && i < group.kanji.length - 1 ? group.kanji[i + 1] : undefined
  const examples = examplesWithKanji(k, 4)

  useEffect(() => setJustGraded(null), [k])
  const useTargets = useMemo(() => [kanjiTarget(k)], [k])

  if (!info)
    return (
      <Card className="flex flex-col items-start gap-4 px-8 py-10">
        <BackLink to="/ja">Về trang tiếng Nhật</BackLink>
        <h1 className="m-0 text-3xl font-extrabold">Không có dữ liệu cho chữ “{k}”</h1>
      </Card>
    )

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink to="/ja">Kanji {info.level} · nhóm {group?.name}</BackLink>
        <div className="flex gap-2 text-sm font-bold">
          {prev && (
            <Link to={`/ja/kanji/${encodeURIComponent(prev)}`} className="card px-4 py-2 no-underline">
              ← <span className="font-jp">{prev}</span>
            </Link>
          )}
          {next && (
            <Link to={`/ja/kanji/${encodeURIComponent(next)}`} className="card px-4 py-2 no-underline">
              <span className="font-jp">{next}</span> →
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[1_1_320px] flex-col items-center gap-4 self-start !bg-pink px-8 py-8">
          <span className="font-jp text-[150px] leading-none">{k}</span>
          <span className="text-3xl font-extrabold tracking-wide">{info.hanviet}</span>
          <span className="text-sm font-bold text-[#4A2830]">
            {info.strokes ? `${info.strokes} nét` : ''} {info.meaningsEn.length ? `· ${info.meaningsEn.slice(0, 3).join(', ')}` : ''}
          </span>
        </Card>
        <Card className="flex min-w-0 flex-[2_1_480px] flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="lbl">Âm On</span>
              <span className="font-jp text-xl">{info.on.join('、') || '—'}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="lbl">Âm Kun</span>
              <span className="font-jp text-xl">{info.kun.join('、') || '—'}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="lbl">Từ trong file của bạn</span>
            <FuriToggle />
          </div>
          <div className="flex flex-col">
            {info.words.map((w) => (
              <div key={w.word + w.reading} className="flex items-center gap-3 border-b border-[#ECE6DF] py-2">
                <SpeakButton text={w.reading || w.word} />
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 sm:flex-nowrap">
                  <span className="font-jp text-lg font-bold sm:min-w-[120px]">{w.word}</span>
                  {furi !== 'none' && <span className="font-jp text-sm text-muted sm:min-w-[130px]">{w.reading}</span>}
                  <span className="basis-full text-sm sm:basis-auto">{w.meaning}</span>
                </div>
              </div>
            ))}
          </div>
          {examples.length > 0 && (
            <>
              <span className="lbl">Câu ví dụ</span>
              {examples.map((e) => (
                <div key={e.word} className="flex items-start gap-2 rounded-2xl bg-paper px-3 py-2">
                  <SpeakButton text={e.ja} />
                  <div className="flex flex-col">
                    <span className="text-lg leading-loose">
                      <Ruby text={e.ja} mode={furi} known={known} highlight={k} />
                    </span>
                    <span className="text-sm text-muted">{e.vi}</span>
                  </div>
                </div>
              ))}
            </>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl bg-sand px-4 py-3">
            <span className="mr-2 text-sm font-extrabold">
              {justGraded ?? (card?.reps ? `Đã ôn ${card.reps} lần · Tự đánh giá:` : 'Bạn đã nhớ chữ này chưa?')}
            </span>
            {GRADES.map((g) => (
              <button
                key={g.g}
                onClick={async () => {
                  const c = await review(`k:${k}`, 'ja', 'kanji', g.g)
                  setJustGraded(`Đã lưu · ôn lại sau ${c.interval ? `${c.interval} ngày` : '5 phút'}`)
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
      </div>

      <Card className="flex flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-col gap-1">
          <span className="lbl">Thứ tự nét</span>
          <span className="text-sm text-muted">Cách viết và thứ tự nét theo tiếng Nhật. Nét đầu tiên tô đỏ.</span>
        </div>
        <div className="flex flex-wrap items-start gap-6">
          <KanjiStrokeAnimation ch={k} />
          <div className="flex min-w-[220px] flex-1 flex-col gap-2">
            <span className="lbl">Từng nét</span>
            <KanjiStrokeSteps ch={k} />
          </div>
        </div>
      </Card>

      <UseWords targets={useTargets} title="Đặt câu với chữ này" />

      <PhotoSection photoKey={k} lang="ja" />
    </>
  )
}
