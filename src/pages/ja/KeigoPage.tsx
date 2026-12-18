import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Blob } from '../../components/Mascot'
import { BackLink, Card, LANG_COLOR } from '../../components/ui'
import { FuriSelect, MarkText, Quiz, Tabs } from '../../components/topics'
import { keigo, type KeigoKind } from '../../lib/topics'
import { verbsUpTo } from '../../lib/ja'
import { conjugate } from '../../lib/conjugate'
import { plainText } from '../../lib/speech'

/** Màu chữ và màu nhãn cho 3 loại kính ngữ (dùng thống nhất trong cả trang). */
const KTEXT: Record<KeigoKind, string> = { son: 'text-pos-n', ken: 'text-pos-a', tei: 'text-pos-d' }
const KBG: Record<KeigoKind, string> = { son: 'bg-sky', ken: 'bg-mint', tei: 'bg-sun' }
const KNAME: Record<KeigoKind, string> = { son: 'Tôn kính', ken: 'Khiêm nhường', tei: 'Lịch sự' }

type Mode = 'learn' | 'words' | 'formula' | 'scene' | 'quiz'
const MODES: { id: Mode; name: string }[] = [
  { id: 'learn', name: 'Hiểu nhanh' },
  { id: 'words', name: 'Từ đặc biệt' },
  { id: 'formula', name: 'Công thức' },
  { id: 'scene', name: 'Tình huống' },
  { id: 'quiz', name: 'Luyện tập' },
]

function KindChip({ kind }: { kind: KeigoKind }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${KBG[kind]}`}>{KNAME[kind]}</span>
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-bold text-muted">
      <span>Màu chữ:</span>
      {(['son', 'ken', 'tei'] as KeigoKind[]).map((k) => (
        <span key={k} className={`font-extrabold ${KTEXT[k]}`}>
          {KNAME[k]}
        </span>
      ))}
    </div>
  )
}

export default function KeigoPage() {
  const [mode, setMode] = useState<Mode>('learn')
  return (
    <>
      <Card className="flex flex-col gap-4 px-6 py-6 sm:px-8">
        <div className="flex items-center gap-4">
          <Blob color={LANG_COLOR.ja} size={64} />
          <div className="flex flex-col gap-1">
            <BackLink to="/ja">日本語</BackLink>
            <h1 className="m-0 text-3xl font-extrabold">
              Kính ngữ <span className="font-jp text-2xl">敬語</span>
            </h1>
          </div>
        </div>
        <p className="m-0 max-w-[640px] leading-relaxed text-[#3E3A36]">
          Học theo thứ tự từ trái sang phải. Mỗi khi gặp kính ngữ, chỉ cần tự hỏi: <b>ai làm hành động?</b>
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={mode} onChange={setMode} items={MODES} label="Phần học kính ngữ" />
          <FuriSelect />
        </div>
      </Card>
      {mode === 'learn' && <Learn />}
      {mode === 'words' && <Words />}
      {mode === 'formula' && <Formulas />}
      {mode === 'scene' && <Scenes />}
      {mode === 'quiz' && (
        <Card className="flex flex-col gap-4 px-5 py-6 sm:px-8">
          <span className="lbl">Luyện tập · {keigo.quiz.length} câu</span>
          <Quiz
            items={keigo.quiz}
            intro={<p className="m-0 text-sm text-muted">Đọc tình huống (ai làm hành động), rồi chọn dạng đúng.</p>}
          />
        </Card>
      )}
    </>
  )
}

function Learn() {
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {keigo.levels.map((l) => (
          <Card key={l.id} className="flex flex-col gap-3 px-6 py-6">
            <div className="flex items-center gap-2">
              <KindChip kind={l.id} />
              <span className="font-jp font-bold">{l.jp}</span>
            </div>
            <span className="font-extrabold">{l.who}</span>
            <span className="text-sm leading-relaxed text-[#3E3A36]">{l.how}</span>
            <div className="rounded-2xl bg-sand px-4 py-2.5">
              <div className="text-lg leading-[2]">
                <MarkText text={l.ex.ja} cls={KTEXT[l.id]} />
              </div>
              <div className="text-sm text-muted">{l.ex.vi}</div>
            </div>
          </Card>
        ))}
      </div>
      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[999_1_480px] flex-col gap-3 px-6 py-6 sm:px-8">
          <span className="lbl">Quy tắc cần nhớ</span>
          <ol className="m-0 flex flex-col gap-2 pl-5 leading-relaxed">
            {keigo.rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </Card>
        <Card className="flex flex-[1_1_280px] flex-col gap-3 !bg-pink px-6 py-6">
          <span className="lbl !text-[#4A2830]">Thứ tự học</span>
          <ol className="m-0 flex flex-col gap-2 pl-5 leading-relaxed">
            {keigo.order.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  )
}

function Words() {
  const [hide, setHide] = useState(false)
  const [shown, setShown] = useState<Set<string>>(new Set())
  const reveal = (k: string) => setShown(new Set(shown).add(k))
  const cell = (key: string, kind: 'son' | 'ken', word: string, ex?: { ja: string; vi: string }) => {
    if (!word) return <span className="text-sm text-muted">Không có từ riêng</span>
    if (hide && !shown.has(key))
      return (
        <button onClick={() => reveal(key)} className="self-start rounded-full border-2 border-dashed border-line px-4 py-1.5 text-sm font-bold text-muted hover:border-ink">
          Chạm để xem
        </button>
      )
    return (
      <div className="flex flex-col gap-1">
        <span className={`text-xl font-bold ${KTEXT[kind]}`}>
          <MarkText text={word} />
        </span>
        {ex && (
          <span className="text-[15px] leading-[1.9]">
            <MarkText text={ex.ja} cls={KTEXT[kind]} />
            <span className="block text-xs text-muted">{ex.vi}</span>
          </span>
        )}
      </div>
    )
  }
  return (
    <>
      <Card className="flex flex-col gap-4 px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="lbl">Động từ đặc biệt · {keigo.special.length} từ</span>
            <Legend />
          </div>
          <button
            onClick={() => {
              setHide(!hide)
              setShown(new Set())
            }}
            aria-pressed={hide}
            className={`rounded-full px-4 py-2 text-sm font-bold ${hide ? 'bg-ink text-white' : 'border-2 border-line'}`}
          >
            {hide ? 'Hiện hết' : 'Che để tự kiểm tra'}
          </button>
        </div>
        <div className="hidden grid-cols-[150px_1fr_1fr] gap-4 border-b-2 border-line pb-2 text-xs font-extrabold text-muted sm:grid">
          <span>Thường</span>
          <span>Tôn kính (người kia làm)</span>
          <span>Khiêm nhường (mình làm)</span>
        </div>
        {keigo.special.map((s) => (
          <div key={s.plain} className="grid grid-cols-2 gap-x-4 gap-y-2 border-b border-[#ECE6DF] pb-4 last:border-0 sm:grid-cols-[150px_1fr_1fr]">
            <div className="col-span-2 flex items-baseline gap-2 sm:col-span-1 sm:flex-col sm:gap-0">
              <span className="text-xl font-bold">
                <MarkText text={s.plain} />
              </span>
              <span className="text-sm text-muted">{s.vi}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-extrabold text-muted sm:hidden">TÔN KÍNH</span>
              {cell(`${s.plain}:son`, 'son', s.son, s.exSon)}
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-extrabold text-muted sm:hidden">KHIÊM NHƯỜNG</span>
              {cell(`${s.plain}:ken`, 'ken', s.ken, s.exKen)}
            </div>
          </div>
        ))}
      </Card>
      <Card className="flex flex-col gap-3 px-4 py-6 sm:px-8">
        <span className="lbl">Từ lịch sự hay gặp</span>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-2">
          {keigo.polite.map(([a, b, vi]) => (
            <div key={a} className="flex flex-col rounded-2xl bg-sand px-4 py-2.5">
              <span className="text-lg">
                <MarkText text={a} /> <span className="text-muted">→</span>{' '}
                <b className={`font-extrabold ${KTEXT.tei}`}>
                  <MarkText text={b} />
                </b>
              </span>
              <span className="text-xs text-muted">{vi}</span>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}

/** Động từ đặc biệt theo dạng từ điển (bỏ furigana): 食べる → mục 食べる・飲む. */
const SPECIAL = new Map<string, (typeof keigo.special)[number]>()
for (const s of keigo.special) for (const w of plainText(s.plain).split('・')) SPECIAL.set(w === '知っている' ? '知る' : w, s)

function Formulas() {
  const verbs = useMemo(() => verbsUpTo('N4').sort((a, b) => a.reading.localeCompare(b.reading, 'ja')), [])
  const [pick, setPick] = useState('')
  const v = verbs.find((x) => x.word === pick) ?? verbs.find((x) => x.word === '待つ') ?? verbs[0]
  const sp = v ? SPECIAL.get(v.word) : undefined
  const masu = v ? conjugate(v, 'masu') : undefined
  const stem = masu ? { w: masu.word.replace(/ます$/, ''), r: masu.reading.replace(/ます$/, '') } : undefined
  const suru = v && v.group === 'III' && /する$/.test(v.word) && v.word.length > 2 ? v.word.slice(0, -2) : null
  const short = stem && stem.r.length < 2
  const rows: { kind: KeigoKind; label: string; w: string; note?: string }[] = []
  if (v && stem) {
    if (sp?.son) rows.push({ kind: 'son', label: 'Từ đặc biệt', w: plainText(sp.son) })
    else if (suru) rows.push({ kind: 'son', label: 'Tôn kính', w: `${suru}なさる`, note: `hoặc ご${suru}になる (với từ gốc Hán)` })
    else if (!short) rows.push({ kind: 'son', label: 'お〜になる', w: `お${stem.w}になる` })
    rows.push({ kind: 'son', label: 'Vられる', w: conjugate(v, 'passive').word, note: 'tôn kính nhẹ' })
    if (sp?.ken) rows.push({ kind: 'ken', label: 'Từ đặc biệt', w: plainText(sp.ken) })
    else if (suru) rows.push({ kind: 'ken', label: 'ご〜する', w: `ご${suru}する（いたす）`, note: 'chỉ khi làm cho người kia' })
    else if (!short) rows.push({ kind: 'ken', label: 'お〜する', w: `お${stem.w}する（いたす）`, note: 'chỉ khi làm cho người kia' })
    rows.push({ kind: 'ken', label: 'させていただく', w: `${conjugate(v, 'causative').word.replace(/る$/, '')}ていただく`, note: 'xin phép làm' })
  }
  return (
    <>
      {(['son', 'ken', 'tei'] as KeigoKind[]).map((k) => (
        <Card key={k} className="flex flex-col gap-4 px-4 py-6 sm:px-8">
          <div className="flex items-center gap-2">
            <KindChip kind={k} />
            <span className="text-sm text-muted">{keigo.levels.find((l) => l.id === k)?.who}</span>
          </div>
          {keigo.formulas
            .filter((f) => f.kind === k)
            .map((f) => (
              <div key={f.name} className="flex flex-col gap-2 border-b border-[#ECE6DF] pb-4 last:border-0 last:pb-0">
                <span className={`self-start rounded-2xl px-4 py-2 font-jp text-lg font-bold ${KBG[k]}`}>{f.form}</span>
                <span className="leading-relaxed text-[#3E3A36]">{f.explain}</span>
                {f.ex.map((e) => (
                  <div key={e.ja} className="rounded-2xl bg-sand px-4 py-2">
                    <div className="text-lg leading-[2]">
                      <MarkText text={e.ja} cls={KTEXT[k]} />
                    </div>
                    <div className="text-sm text-muted">{e.vi}</div>
                  </div>
                ))}
              </div>
            ))}
        </Card>
      ))}
      <Card className="flex flex-col gap-4 px-4 py-6 sm:px-8">
        <div className="flex flex-col gap-1">
          <span className="lbl">Thử với động từ đã học</span>
          <span className="text-sm text-muted">Chọn một động từ N5, N4 để xem dạng kính ngữ. Từ đặc biệt luôn được ưu tiên.</span>
        </div>
        <select
          aria-label="Chọn động từ"
          value={v?.word ?? ''}
          onChange={(e) => setPick(e.target.value)}
          className="w-full max-w-full self-start rounded-full border-2 border-line bg-white px-3 py-2 font-jp text-base font-bold sm:w-auto"
        >
          {verbs.map((x) => (
            <option key={x.word} value={x.word}>
              {x.word}（{x.reading}）{x.meaning}
            </option>
          ))}
        </select>
        {short && !sp && (
          <span className="text-sm text-muted">Động từ này chỉ có một âm trước ます nên không dùng お〜になる／お〜する.</span>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2">
          {rows.map((r) => (
            <div key={r.label + r.w} className="flex flex-col gap-0.5 rounded-2xl bg-sand px-4 py-3">
              <span className="flex items-center gap-2 text-xs font-bold text-muted">
                <KindChip kind={r.kind} /> {r.label}
              </span>
              <span className={`font-jp text-xl font-bold ${KTEXT[r.kind]}`}>{r.w}</span>
              {r.note && <span className="text-xs text-muted">{r.note}</span>}
            </div>
          ))}
        </div>
        <span className="text-xs text-muted">
          Muốn luyện thêm cách chia bị động, sai khiến? Vào <Link to="/ja/writing">Luyện viết</Link> → chia động từ.
        </span>
      </Card>
    </>
  )
}

function Scenes() {
  const [i, setI] = useState(0)
  const [hide, setHide] = useState(false)
  const [shown, setShown] = useState<Set<number>>(new Set())
  const s = keigo.scenes[i]
  return (
    <Card className="flex flex-col gap-4 px-4 py-6 sm:px-8">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Tình huống">
        {keigo.scenes.map((x, j) => (
          <button
            key={x.title}
            role="tab"
            aria-selected={i === j}
            onClick={() => {
              setI(j)
              setShown(new Set())
            }}
            className={`rounded-[18px] border-2 px-4 py-2 text-sm font-bold ${i === j ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
          >
            {x.title}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm leading-relaxed text-[#3E3A36]">{s.note}</span>
        <button
          onClick={() => {
            setHide(!hide)
            setShown(new Set())
          }}
          aria-pressed={hide}
          className={`rounded-full px-4 py-2 text-sm font-bold ${hide ? 'bg-ink text-white' : 'border-2 border-line'}`}
        >
          {hide ? 'Hiện câu kính ngữ' : 'Che câu kính ngữ'}
        </button>
      </div>
      <Legend />
      {s.lines.map((l, j) => (
        <div key={j} className="flex flex-col gap-2 border-b border-[#ECE6DF] pb-4 last:border-0">
          <div className="flex flex-wrap items-center gap-2">
            <KindChip kind={l.kind} />
            <span className="font-extrabold">{l.vi}</span>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-[110px_1fr] sm:gap-x-3">
            <span className="text-xs font-bold text-muted sm:pt-2">Bạn bè</span>
            <span className="text-base leading-[1.9]">
              <MarkText text={l.plain} />
            </span>
            <span className="text-xs font-bold text-muted sm:pt-2">Lịch sự</span>
            <span className="text-base leading-[1.9]">
              <MarkText text={l.polite} />
            </span>
            <span className="text-xs font-bold text-muted sm:pt-2">Kính ngữ</span>
            {hide && !shown.has(j) ? (
              <button
                onClick={() => setShown(new Set(shown).add(j))}
                className="self-start rounded-full border-2 border-dashed border-line px-4 py-1.5 text-sm font-bold text-muted hover:border-ink"
              >
                Tự nói trước, rồi chạm để xem
              </button>
            ) : (
              <span className="rounded-2xl bg-sand px-3 py-1 text-lg leading-[2]">
                <MarkText text={l.keigo} cls={KTEXT[l.kind]} />
              </span>
            )}
          </div>
        </div>
      ))}
    </Card>
  )
}
