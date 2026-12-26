import { useLiveQuery } from 'dexie-react-hooks'
import { ReadingToggle, Switch, type ReadingMode } from './ui'
import { db, setSetting } from '../lib/db'
import { useSetting } from '../lib/hooks'
import { TONE_COLOR, mark, playWord, speakZh, syllablesOf, toneOf, type PySentence } from '../lib/zh'

export type PinyinMode = ReadingMode

/** Chữ Hán đã học (thẻ chữ đã ôn ít nhất 1 lần) — dùng cho pinyin thông minh. */
export function useKnownHanzi() {
  return useLiveQuery(async () => {
    const list = await db.cards.where('kind').equals('kanji').toArray()
    return new Set(list.filter((c) => c.lang === 'zh' && c.reps > 0).map((c) => c.id.slice(2)))
  }, [])
}

export function useZhPrefs() {
  const pinyin = useSetting<PinyinMode>('zh.pinyin', 'all')
  const toneColor = useSetting<boolean>('zh.toneColor', true)
  return { pinyin, toneColor }
}

/** Pinyin tô màu theo thanh. num: "zhong1 guo2". */
export function Pinyin({ num, className = '', color = true }: { num: string; className?: string; color?: boolean }) {
  return (
    <span className={className}>
      {syllablesOf(num).map((s, i) => (
        <span key={i} style={color ? { color: TONE_COLOR[s.tone] } : undefined}>
          {s.text}
        </span>
      ))}
    </span>
  )
}

/** Chữ Hán tô màu theo thanh của từng chữ. */
export function HanziColored({ hanzi, num, color = true, className = '' }: { hanzi: string; num: string; color?: boolean; className?: string }) {
  const syls = num.split(/\s+/)
  const chars = [...hanzi]
  // 儿 hoá dạng gộp (zher4): chữ 儿 không có âm tiết riêng
  return (
    <span className={`font-zh ${className}`}>
      {chars.map((ch, i) => {
        const s = syls[i] ?? ''
        return (
          <span key={i} style={color && s ? { color: TONE_COLOR[toneOf(s)] } : undefined}>
            {ch}
          </span>
        )
      })}
    </span>
  )
}

/** Câu tiếng Trung, pinyin hiện phía trên từng chữ. */
export function ZhSentence({
  py,
  mode,
  known,
  color = true,
  highlight,
  marks,
  className = '',
}: {
  py: PySentence
  mode: PinyinMode
  known?: Set<string>
  color?: boolean
  highlight?: string
  /** đánh dấu theo từng chữ: 2 = từ mới, 3 = từ mới (3.0) */
  marks?: number[]
  className?: string
}) {
  return (
    <span className={`font-zh ${className}`}>
      {py.map(([ch, p], i) => {
        const tone = p ? toneFromMarked(p) : 5
        const style = color && p ? { color: TONE_COLOR[tone] } : undefined
        const hl = (highlight && highlight.includes(ch)) || marks?.[i] === 2
        const hl3 = marks?.[i] === 3
        const show = p && (mode === 'all' || (mode === 'smart' && !known?.has(ch)))
        const body = (
          <span style={style} className={hl ? 'rounded bg-sun/70' : hl3 ? 'rounded bg-sky/70' : ''}>
            {ch}
          </span>
        )
        return show ? (
          <ruby key={i}>
            {body}
            <rt style={style} className="font-sans">
              {p}
            </rt>
          </ruby>
        ) : (
          <span key={i}>{body}</span>
        )
      })}
    </span>
  )
}

function toneFromMarked(p: string): number {
  for (const [t, set] of [[1, 'āēīōūǖ'], [2, 'áéíóúǘ'], [3, 'ǎěǐǒǔǚ'], [4, 'àèìòùǜ']] as const) {
    if ([...p].some((c) => set.includes(c))) return t
  }
  return 5
}

export function PlayButton({
  word,
  text,
  size = 36,
  label = 'Nghe phát âm',
}: {
  word?: { hanzi: string; num: string; audio?: boolean }
  text?: string
  size?: number
  label?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={word ? (word.audio ? 'Ghi âm người thật' : 'Ghép ghi âm từng âm tiết') : 'Giọng đọc máy'}
      onClick={(e) => {
        e.stopPropagation()
        if (word) playWord(word)
        else if (text) speakZh(text)
      }}
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-sand hover:bg-line"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4Z" />
        <path d="M16 9a4 4 0 0 1 0 6" />
      </svg>
    </button>
  )
}

/** Nút tắt/mở pinyin (dùng chung cho mọi trang tiếng Trung). */
export function PinyinToggle() {
  const { pinyin } = useZhPrefs()
  return <ReadingToggle name="Pinyin" settingKey="zh.pinyin" mode={pinyin} />
}

/** Nút tắt/mở màu chữ theo thanh điệu (chữ Hán và pinyin); tắt thì chữ màu đen. */
export function ToneColorToggle() {
  const { toneColor } = useZhPrefs()
  return (
    <Switch on={toneColor} onChange={(v) => setSetting('zh.toneColor', v)} title="Tô màu chữ Hán và pinyin theo thanh điệu">
      Màu chữ
    </Switch>
  )
}

/** Tuỳ chọn hiển thị chữ tiếng Trung: pinyin và màu chữ. */
export function PinyinOptions() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <PinyinToggle />
      <ToneColorToggle />
    </div>
  )
}

export { mark }

/** Nhãn nhỏ: nội dung chỉ có ở HSK 3.0, hoặc từ HSK 2.0 không còn ở 3.0 cấp 1. */
export function VerTag({ v3, not3, className = '' }: { v3?: boolean; not3?: boolean; className?: string }) {
  if (v3)
    return (
      <span title="Chỉ có ở HSK 3.0 (không có trong HSK 2.0 cùng cấp)" className={`inline-flex shrink-0 items-center rounded-full bg-sky px-1.5 py-px align-middle text-[10px] font-bold leading-4 text-ink ${className}`}>
        3.0
      </span>
    )
  if (not3)
    return (
      <span title="Từ HSK 2.0, không còn trong danh sách HSK 3.0 cùng cấp" className={`inline-flex shrink-0 items-center rounded-full border border-[#D9D1C8] px-1.5 py-px align-middle text-[10px] font-semibold leading-4 text-[#8A847E] ${className}`}>
        chỉ 2.0
      </span>
    )
  return null
}

/** Bật/tắt phần chỉ có ở HSK 3.0 (từ, chữ, ngữ pháp, bài luyện có nhãn 3.0). */
export function Show3Toggle() {
  const show3 = useSetting<boolean>('zh.show3', true)
  return (
    <Switch on={show3} onChange={(v) => setSetting('zh.show3', v)} title="Nền là HSK 2.0. Bật để học thêm phần chỉ có ở HSK 3.0 (có nhãn 3.0).">
      Thêm phần HSK 3.0 <VerTag v3 />
    </Switch>
  )
}
