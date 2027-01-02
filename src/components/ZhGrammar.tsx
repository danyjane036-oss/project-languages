import { type ReactNode } from 'react'
import { BookNote, usePointPages } from './BookNote'
import { Card } from './ui'
import { ExtraTag, PinyinOptions, PlayButton, ZhSentence, useKnownHanzi, useZhPrefs } from './zh'
import { POS_LABEL, POS_TEXT, type Pos } from '../lib/ja'
import type { ZhFormGroup, ZhGrammarPoint } from '../lib/zh'

const GROUP_BG: Record<ZhFormGroup['tone'], string> = { mint: 'bg-mint', sky: 'bg-sky', sun: 'bg-sun', pink: 'bg-pink' }

/** Ngữ pháp của một bài tiếng Trung, trình bày như bên tiếng Nhật (JaGrammar.tsx). */
export function ZhGrammarList({ points, n, level }: { points: ZhGrammarPoint[]; n: number; level: number }) {
  const pages = usePointPages(n)
  const known = useKnownHanzi()
  const { pinyin, toneColor } = useZhPrefs()
  const hasExamples = points.some((g) => g.examples.length > 0)
  return (
    <Card className="text-grammar flex flex-col px-6 py-3 sm:px-8">
      <BookNote key={n} n={n} level={level} />
      {!points.length && (
        <div className="my-4 rounded-[20px] border-2 border-dashed border-line px-5 py-8 text-center text-sm text-muted">Sách không có điểm ngữ pháp ở bài này.</div>
      )}
      {points.length > 0 && <Legend hasExamples={hasExamples} />}
      {points.map((g, i) => (
        <div key={g.pattern} className="flex flex-col gap-2 border-b border-[#ECE6DF] py-4 last:border-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-xs font-extrabold text-muted">{i + 1}</span>
            <h3 className="m-0 font-zh text-xl font-bold">{g.head ?? g.pattern}</h3>
            {g.mean && <span className="font-extrabold">→ {g.mean}</span>}
            <ExtraTag extra={g.extra} />
          </div>
          {g.book && (
            <span className="text-xs font-bold text-muted">
              Trong sách: <span className="font-zh">{g.book}</span>
              {pages[i] && `, trang ${pages[i]}`}
            </span>
          )}
          {g.forms && <FormGroups groups={g.forms} />}
          <div className="flex flex-col gap-0.5 rounded-2xl bg-sand px-4 py-2.5">
            <span className="text-2xs font-extrabold tracking-[.08em] text-muted">CÁCH DÙNG</span>
            <span className="leading-relaxed">
              <Mixed text={g.explain} />
            </span>
          </div>
          {g.examples.map((e) => (
            <div key={e.zh} className="flex items-start gap-2 rounded-2xl border-2 border-line bg-white px-3 py-2">
              <PlayButton text={e.zh} label="Nghe câu (giọng máy)" />
              <div className="flex min-w-0 flex-col">
                <span className="text-2xs font-extrabold tracking-[.08em] text-muted">VÍ DỤ</span>
                <ZhSentence py={e.py} mode={pinyin} known={known} color={toneColor} className="text-xl leading-[2.2]" />
                <span className="text-sm text-muted">{e.vi}</span>
              </div>
            </div>
          ))}
        </div>
      ))}
      {hasExamples && <span className="py-3 text-xs text-muted">Câu ví dụ dùng giọng đọc của trình duyệt (bộ ghi âm người thật chỉ có cho từ và âm tiết).</span>}
    </Card>
  )
}

function Legend({ hasExamples }: { hasExamples: boolean }) {
  return (
    <div className="flex flex-col gap-2 border-b border-[#ECE6DF] py-3 text-xs font-bold text-muted">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {(
          [
            ['bg-mint', 'Cấu trúc'],
            ['bg-pink', 'Phủ định'],
            ['bg-sky', 'Câu hỏi'],
            ['bg-sun', 'Dạng khác'],
          ] as const
        ).map(([bg, name]) => (
          <span key={name} className="inline-flex items-center gap-1.5">
            <span className={`h-3.5 w-6 rounded-full ${bg}`} /> {name}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {(
          [
            ['n', 'N'],
            ['v', 'V'],
            ['a', 'A'],
          ] as [Pos, string][]
        ).map(([k, s]) => (
          <span key={k} className={`font-extrabold ${POS_TEXT[k]}`}>
            {s} = {POS_LABEL[k].toLowerCase()}
          </span>
        ))}
      </div>
      {hasExamples && <PinyinOptions />}
    </div>
  )
}

function FormGroups({ groups }: { groups: ZhFormGroup[] }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start">
      {groups.map((g, i) => (
        <div key={i} className={`flex min-w-0 flex-col gap-1 self-start rounded-2xl px-4 py-2.5 ${GROUP_BG[g.tone]}`}>
          <span className="text-2xs font-extrabold uppercase tracking-[.08em]">{g.label}</span>
          {g.lines.map((line) => (
            <span key={line} className="font-zh text-lg font-bold leading-relaxed">
              <FormText form={line} />
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

/** Chỗ trống trong cấu trúc: [N], [V1], [A], [n:người]… thành ô trắng, chữ theo màu loại từ. */
function FormText({ form }: { form: string }) {
  return (
    <>
      {form.split(/(\[[^\]]+\])/).map((s, i): ReactNode => {
        const m = /^\[(?:([nvad]):)?(.+)\]$/.exec(s)
        if (!m) return s
        const pos = (m[1] ?? m[2][0].toLowerCase()) as Pos
        return (
          <span key={i} className={`mx-0.5 inline-block rounded-lg bg-white px-1.5 font-sans text-base font-extrabold leading-snug ${POS_TEXT[pos]}`}>
            {m[2]}
          </span>
        )
      })}
    </>
  )
}

/** Chữ Hán lẫn trong lời giải thích tiếng Việt: font tiếng Trung, đậm. */
function Mixed({ text }: { text: string }) {
  return (
    <>
      {text.split(/([\u3400-\u9fff]+)/).map((s, i) =>
        i % 2 ? (
          <span key={i} className="font-zh font-bold">
            {s}
          </span>
        ) : (
          s
        ),
      )}
    </>
  )
}
