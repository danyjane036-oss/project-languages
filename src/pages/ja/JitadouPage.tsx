import { useState } from 'react'
import { Blob } from '../../components/Mascot'
import { BackLink, Card, LANG_COLOR } from '../../components/ui'
import { FuriSelect, MarkText, Quiz, Tabs } from '../../components/topics'
import { jitadou, type JiTa, type Pair, type QuizItem } from '../../lib/topics'

/** Màu chữ: tự động từ xanh dương đậm, tha động từ hồng đậm (dùng thống nhất cả trang). */
const JT_TEXT: Record<JiTa, string> = { ji: 'text-pos-n', ta: 'text-pos-v' }
const JT_BG: Record<JiTa, string> = { ji: 'bg-sky', ta: 'bg-pink' }
const JT_NAME: Record<JiTa, string> = { ji: 'Tự động từ', ta: 'Tha động từ' }

type Mode = 'learn' | 'pairs' | 'quiz'
const MODES: { id: Mode; name: string }[] = [
  { id: 'learn', name: 'Hiểu nhanh' },
  { id: 'pairs', name: 'Bảng cặp từ' },
  { id: 'quiz', name: 'Luyện tập' },
]

function Chip({ kind }: { kind: JiTa }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${JT_BG[kind]}`}>{JT_NAME[kind]}</span>
}

export default function JitadouPage() {
  const [mode, setMode] = useState<Mode>('learn')
  const total = jitadou.groups.reduce((n, g) => n + g.pairs.length, 0)
  return (
    <>
      <Card className="flex flex-col gap-4 px-6 py-6 sm:px-8">
        <div className="flex items-center gap-4">
          <Blob color={LANG_COLOR.en} size={64} />
          <div className="flex flex-col gap-1">
            <BackLink to="/ja">日本語</BackLink>
            <h1 className="m-0 text-3xl font-extrabold">
              Tự động từ · Tha động từ
              <span className="mt-1 block font-jp text-lg text-muted">自動詞・他動詞</span>
            </h1>
          </div>
        </div>
        <p className="m-0 max-w-[640px] leading-relaxed text-[#3E3A36]">
          {total} cặp từ N5, N4, xếp theo quy luật đuôi để dễ nhớ. Học theo cặp, luôn để ý trợ từ <b className="font-jp">が</b> hay{' '}
          <b className="font-jp">を</b>.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={mode} onChange={setMode} items={MODES} label="Phần học tự động từ, tha động từ" />
          <FuriSelect />
        </div>
      </Card>
      {mode === 'learn' && <Learn />}
      {mode === 'pairs' && <Pairs />}
      {mode === 'quiz' && <Practice />}
    </>
  )
}

function Learn() {
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {jitadou.intro.map((x) => (
          <Card key={x.title} className="flex flex-col gap-3 px-6 py-6">
            <Chip kind={x.kind} />
            {x.lines.map((l) => (
              <span key={l} className="leading-relaxed">
                {l}
              </span>
            ))}
            <div className="rounded-2xl bg-sand px-4 py-2.5">
              <div className="text-xl leading-[2]">
                <MarkText text={x.ex.ja} cls={JT_TEXT[x.kind]} />
              </div>
              <div className="text-sm text-muted">{x.ex.vi}</div>
            </div>
          </Card>
        ))}
      </div>
      <Card className="flex flex-col gap-4 px-4 py-6 sm:px-8">
        <span className="lbl">Mẫu câu đi kèm (N4)</span>
        {jitadou.patterns.map((p) => (
          <div key={p.pattern} className="flex flex-col gap-2 border-b border-[#ECE6DF] pb-4 last:border-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-2xl px-4 py-1.5 font-jp text-lg font-bold ${JT_BG[p.kind]}`}>{p.pattern}</span>
              <span className="font-extrabold">{p.meaning}</span>
            </div>
            <span className="text-sm leading-relaxed text-[#3E3A36]">{p.note}</span>
            <div className="rounded-2xl bg-sand px-4 py-2">
              <div className="text-lg leading-[2]">
                <MarkText text={p.ex.ja} cls={JT_TEXT[p.kind]} />
              </div>
              <div className="text-sm text-muted">{p.ex.vi}</div>
            </div>
          </div>
        ))}
      </Card>
      <Card className="flex flex-col gap-3 !bg-sun px-6 py-6 sm:px-8">
        <span className="lbl">Mẹo nhận biết</span>
        <ul className="m-0 flex flex-col gap-2 pl-5 leading-relaxed">
          {jitadou.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Card>
    </>
  )
}

function Side({ kind, word, read, vi, ex }: { kind: JiTa; word: string; read: string; vi: string; ex: string[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <span className={`font-jp text-2xl font-bold ${JT_TEXT[kind]}`}>{word}</span>
        <span className="font-jp text-sm text-muted">{read}</span>
      </div>
      <span className="text-sm font-semibold">{vi}</span>
      <div className="rounded-2xl bg-sand px-3 py-1.5">
        <div className="text-[15px] leading-[1.9]">
          <MarkText text={ex[0]} cls={JT_TEXT[kind]} />
        </div>
        <div className="text-xs text-muted">{ex[1]}</div>
      </div>
    </div>
  )
}

function Pairs() {
  const [g, setG] = useState(0)
  const group = jitadou.groups[g]
  return (
    <Card className="flex flex-col gap-4 px-4 py-6 sm:px-8">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Nhóm cặp từ">
        {jitadou.groups.map((x, j) => (
          <button
            key={x.name}
            role="tab"
            aria-selected={g === j}
            onClick={() => setG(j)}
            className={`shrink-0 rounded-[18px] border-2 px-4 py-2 text-left ${g === j ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
          >
            <span className="block font-jp text-sm font-bold">{x.name}</span>
            <span className={`text-xs font-semibold ${g === j ? 'text-[#ddd]' : 'text-muted'}`}>{x.pairs.length} cặp</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-[#3E3A36]">{group.note}</span>
        <span className="flex gap-2">
          <Chip kind="ji" />
          <Chip kind="ta" />
        </span>
      </div>
      {group.pairs.map((p) => (
        <div key={p.ji} className="grid gap-3 border-b border-[#ECE6DF] pb-4 last:border-0 sm:grid-cols-2 sm:gap-6">
          <Side kind="ji" word={p.ji} read={p.jr} vi={p.jv} ex={p.ej} />
          <Side kind="ta" word={p.ta} read={p.tr} vi={p.tv} ex={p.et} />
        </div>
      ))}
    </Card>
  )
}

function makeQuiz(pairs: Pair[], n: number): QuizItem[] {
  const all: QuizItem[] = []
  for (const p of pairs) {
    for (const side of ['ej', 'et'] as const) {
      const [ja, vi, alt] = p[side]
      const m = ja.match(/«(.+?)»/)
      if (!m) continue
      const ji = side === 'ej'
      all.push({
        ctx: vi,
        q: ja.replace(/«.+?»/, '（　　）'),
        options: [m[1], alt],
        answer: 0,
        why: ji
          ? `Vật tự thay đổi, không có ai tác động (không có を) → tự động từ ${p.ji}.`
          : `Có người làm, đối tượng đi với を → tha động từ ${p.ta}.`,
      })
    }
  }
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all.slice(0, n)
}

function Practice() {
  const [g, setG] = useState(-1)
  const pairsOf = (x: number) => (x < 0 ? jitadou.groups.flatMap((y) => y.pairs) : jitadou.groups[x].pairs)
  const [round, setRound] = useState(0)
  const [items, setItems] = useState(() => makeQuiz(pairsOf(-1), 10))
  const restart = (x: number) => {
    setG(x)
    setItems(makeQuiz(pairsOf(x), 10))
    setRound(round + 1)
  }
  return (
    <Card className="flex flex-col gap-4 px-4 py-6 sm:px-8">
      <div className="flex flex-col gap-1">
        <span className="lbl">Chọn từ đúng trong cặp</span>
        <span className="text-sm text-muted">Mỗi lượt 10 câu lấy ngẫu nhiên. Nhìn trợ từ が／を để chọn.</span>
      </div>
      <label className="flex flex-wrap items-center gap-2 text-sm font-bold">
        Nhóm
        <select
          value={g}
          onChange={(e) => restart(Number(e.target.value))}
          className="rounded-full border-2 border-line bg-white px-3 py-2 font-jp"
        >
          <option value={-1}>Tất cả các cặp</option>
          {jitadou.groups.map((x, j) => (
            <option key={x.name} value={j}>
              {x.name}
            </option>
          ))}
        </select>
        <button onClick={() => restart(g)} className="rounded-full bg-ink px-4 py-2 text-white hover:bg-[#2a2a2a]">
          Lượt mới
        </button>
      </label>
      <Quiz key={round} items={items} />
    </Card>
  )
}
