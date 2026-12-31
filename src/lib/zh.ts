import { speak } from './speech'
import wordsRaw from '../data/zh/words.json'
import hanziRaw from '../data/zh/hanzi.json'
import lessonsRaw from '../data/zh/lessons.json'
import sylRaw from '../data/zh/syllables.json'

export interface ZhWord {
  id: string
  hanzi: string
  trad: string
  pinyin: string // có dấu: zhōngguó
  num: string // số: zhong1 guo2
  vi: string
  en: string[]
  pos: string[]
  classifiers: string[]
  hanviet: string
  lesson: number // số bài toàn cục: HSK 1 = 1–15, HSK 2 = 16–30, HSK 3 = 31–48, HSK 4 = 49–58 (phần 1); theo bài của giáo trình HSK mới (3.0)
  level: number
  audio: boolean
  order: number
  extra: boolean // phần thêm: không có trong danh sách từ mới của sách
}

export interface Hanzi {
  char: string
  trad: string
  pinyin: string
  num: string
  hanviet: string
  ja: string // chữ kanji tiếng Nhật tương ứng (nếu có)
  jaSame: boolean
  words: string[]
  lesson: number
  level: number
  strokes: number | null
  radical?: string
  extra: boolean // chỉ xuất hiện trong từ thuộc phần thêm
}

export type PySentence = [string, string][] // [chữ, pinyin]

export interface ZhExample {
  zh: string
  vi: string
  py: PySentence
}

export interface ZhExercise {
  id: string
  type: 'order' | 'vz' | 'zv'
  tokens?: string[]
  answer?: string
  vi?: string
  prompt?: string
  answers?: string[]
  note?: string
  py?: PySentence
  extra?: boolean
}

export interface ZhTextLine {
  sp: string
  zh: string
  vi: string
  py: PySentence
  hl: number[] // theo từng chữ: 2 = từ mới của bài, 3 = từ mới thuộc phần thêm, 0 = không
}

export interface ZhText {
  title: string
  title_py: PySentence
  parts: { scene: string; lines: ZhTextLine[] }[]
}

export interface ZhReading {
  title: string
  vi_title: string
  title_py: PySentence
  sentences: { zh: string; vi: string; py: PySentence; hl: number[] }[]
  questions: { q: string; options: string[]; answer: number; why?: string }[]
}

export interface ZhSkillSentence {
  zh: string
  vi: string
  py: PySentence
  hl: number[]
}

export interface ZhQuestion {
  q: string
  vi: string
  py: PySentence
  options: string[]
  answer: number
  why: string
}

export interface ZhPassage {
  title: string
  vi_title: string
  title_py: PySentence
  sentences: ZhSkillSentence[]
  questions: ZhQuestion[]
}

export interface ZhCloze {
  text: string // ô trống viết là （1）（2）…
  vi: string
  bank: string[]
  answers: string[]
}

export interface ZhListening {
  name: string
  lines: (ZhSkillSentence & { sp: string })[]
  questions: ZhQuestion[]
}

export interface ZhEssay {
  title: string
  vi: string
  title_py: PySentence
  words: string[]
  outline: string[]
  sample: ZhSkillSentence[]
}

/** Luyện đoạn của HSK 4. */
export interface ZhSkills {
  reading: ZhPassage
  cloze: ZhCloze
  listening: ZhListening[]
  essay: ZhEssay
}

/** Khung cấu trúc: mint = cấu trúc, pink = phủ định, sky = câu hỏi, sun = dạng khác. Soạn ở scripts/zh/grammar-forms.txt. */
export interface ZhFormGroup {
  label: string
  tone: 'mint' | 'pink' | 'sky' | 'sun'
  lines: string[]
}

export interface ZhGrammarPoint {
  pattern: string
  book?: string // tên trong mục lục sách
  head?: string // tiêu đề hiển thị
  mean?: string // nghĩa ngắn
  forms?: ZhFormGroup[]
  explain: string
  examples: ZhExample[]
  extra?: boolean
}

export interface ZhLesson {
  n: number
  level: number
  local: number // số bài trong cấp (HSK 1, 2: 1–15; HSK 3: 1–18; HSK 4: 1–10, phần 1)
  text?: ZhText | null
  reading?: ZhReading
  skills?: ZhSkills
  zh: string
  title: string
  topic: string
  grammar: ZhGrammarPoint[]
  exercises: ZhExercise[]
  words: string[]
  chars: string[]
}

export const zhWords = wordsRaw as ZhWord[]
export const hanzi = hanziRaw as Record<string, Hanzi>
export const zhLessons = lessonsRaw as unknown as ZhLesson[]
export const syllables = new Set(sylRaw as string[])

const wordById = new Map(zhWords.map((w) => [w.id, w]))
export const zhWord = (id: string) => wordById.get(id)
export const zhLesson = (n: number) => zhLessons.find((l) => l.n === n)
export const ZH_LEVELS = [...new Set(zhLessons.map((l) => l.level))]
/** Khoá lưu tiến độ bài. Bản cũ dùng "zh:<số>" theo cách chia bài trước 1/2027, nội dung bài khác nên không dùng lại. */
export const zhFlagKey = (n: number) => `zhn:${n}`
/** "HSK 2 · Bài 3" cho bài số toàn cục 18. */
export const lessonName = (n: number) => {
  const l = zhLesson(n)
  return l ? `HSK ${l.level} · Bài ${l.local}` : `Bài ${n}`
}
export const wordsOfLesson = (n: number, showExtra = true) => zhWords.filter((w) => w.lesson === n && (showExtra || !w.extra))

/** Bài học sau khi lọc: tắt "Từ ngoài sách" thì chỉ còn từ mới của sách. */
export function lessonView(l: ZhLesson, showExtra: boolean): ZhLesson {
  if (showExtra) return l
  return {
    ...l,
    words: l.words.filter((id) => !wordById.get(id)?.extra),
    chars: l.chars.filter((c) => !hanzi[c]?.extra),
    grammar: l.grammar.filter((g) => !g.extra),
    exercises: l.exercises.filter((e) => !e.extra),
  }
}

/* ───────── Pinyin ───────── */

const MARKS: Record<string, string> = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }

/** ma3 → mǎ ; lv4 → lǜ ; ma5/ma → ma */
export function mark(syl: string): string {
  const m = syl.match(/^([a-zü]+?)([1-5])?$/i)
  if (!m) return syl
  const s = m[1].replace(/v/g, 'ü')
  const t = Number(m[2] ?? 5)
  if (t === 5) return s
  const low = s.toLowerCase()
  let i: number
  if (low.includes('a')) i = low.indexOf('a')
  else if (low.includes('e')) i = low.indexOf('e')
  else if (low.includes('ou')) i = low.indexOf('o')
  else i = Math.max(...['i', 'o', 'u', 'ü'].map((v) => low.lastIndexOf(v)))
  return s.slice(0, i) + MARKS[low[i]][t - 1] + s.slice(i + 1)
}

/** Bỏ dấu, trả về dạng số: nǐhǎo → ni3hao3 (dùng để so đáp án). */
export function toNumeric(py: string): string {
  const out: string[] = []
  for (const raw of py.toLowerCase().replace(/[''·\s]/g, ' ').split(' ')) {
    if (!raw) continue
    let tone = 0
    let s = ''
    for (const ch of raw.normalize('NFC')) {
      let found = false
      for (const [base, marks] of Object.entries(MARKS)) {
        const k = marks.indexOf(ch)
        if (k >= 0) {
          s += base
          tone = k + 1
          found = true
          break
        }
      }
      if (!found) {
        if (/[1-5]/.test(ch)) {
          s += ch
          tone = -1
        } else s += ch
      }
    }
    out.push(tone > 0 ? s + tone : s)
  }
  return out.join('')
}

/** Chuẩn hoá để so sánh: bỏ khoảng trắng, v→ü, bỏ số 5 (thanh nhẹ). */
export function normPinyin(s: string): string {
  return toNumeric(s)
    .replace(/u:/g, 'ü')
    .replace(/v/g, 'ü')
    .replace(/5/g, '')
    .replace(/[^a-zü1-4]/g, '')
}

export function checkPinyin(answer: string, num: string): boolean {
  const raw = answer.normalize('NFC').trim().toLowerCase().replace(/[\s'’·]/g, '')
  if (/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(raw)) {
    // gõ có dấu: so với pinyin có dấu của đáp án
    const want = num
      .split(/\s+/)
      .map((x) => (x === 'r5' ? 'r' : mark(x)))
      .join('')
      .normalize('NFC')
    return raw.replace(/v/g, 'ü') === want
  }
  const a = normPinyin(raw)
  return a === normPinyin(num) || a === normPinyin(num.replace(/(\w)r5/, '$1r'))
}

/** Thanh của một âm tiết dạng số. */
export const toneOf = (syl: string) => Number(syl.match(/([1-5])$/)?.[1] ?? 5)

export const TONE_COLOR: Record<number, string> = {
  1: '#D9455F',
  2: '#D98A00',
  3: '#2E9A6E',
  4: '#3F6FD1',
  5: '#8A847E',
}

export const TONE_NAME: Record<number, string> = {
  1: 'Thanh 1 (ngang, cao)',
  2: 'Thanh 2 (đi lên)',
  3: 'Thanh 3 (xuống rồi lên)',
  4: 'Thanh 4 (đi xuống mạnh)',
  5: 'Thanh nhẹ',
}

/** Tách pinyin có dấu thành âm tiết + thanh (dùng để tô màu). */
export function syllablesOf(num: string): { text: string; tone: number }[] {
  return num
    .split(/\s+/)
    .filter(Boolean)
    .map((s) => ({ text: s === 'r5' ? 'r' : mark(s), tone: toneOf(s) }))
}

/* ───────── Âm thanh (ghi âm người thật) ───────── */

let current: HTMLAudioElement | null = null
let queueToken = 0

function playUrl(url: string): Promise<boolean> {
  return new Promise((res) => {
    current?.pause()
    const a = new Audio(url)
    current = a
    a.onended = () => res(true)
    a.onerror = () => res(false)
    a.play().catch(() => res(false))
  })
}

const sylFile = (syl: string) => syl.replace(/ü/g, 'v').replace(/u:/g, 'v')

/** Có file ghi âm cho âm tiết này không (thanh 1–4). */
export const hasSyllable = (syl: string) => syllables.has(sylFile(syl))

export function playSyllable(syl: string) {
  queueToken++
  if (hasSyllable(syl)) return playUrl(`/zh/audio/syl/${sylFile(syl)}.mp3`)
  speakZh(mark(syl))
  return Promise.resolve(true)
}

/** Đọc một từ: ưu tiên ghi âm cả từ, nếu không có thì ghép ghi âm từng âm tiết, cuối cùng mới dùng giọng máy. */
export async function playWord(w: { hanzi: string; num: string; audio?: boolean }) {
  const token = ++queueToken
  if (w.audio && (await playUrl(`/zh/audio/words/${encodeURIComponent(w.hanzi)}.mp3`))) return
  const syls = w.num.split(/\s+/)
  if (syls.every((s) => hasSyllable(s))) {
    for (const s of syls) {
      if (token !== queueToken) return
      await playUrl(`/zh/audio/syl/${sylFile(s)}.mp3`)
    }
    return
  }
  speakZh(w.hanzi)
}

/** Câu dài: dùng giọng đọc của trình duyệt (chưa có ghi âm người thật cho câu). */
export function speakZh(text: string, rate = 0.8) {
  speak(text, 'zh-CN', rate)
}

/** Loại từ tiếng Trung, ký hiệu giống bên tiếng Nhật (N, V, A, Adv…). Màu theo nhóm n/v/a/d. */
const ZH_POS: Record<string, { label: string; pos: 'n' | 'v' | 'a' | 'd' }> = {
  n: { label: 'N', pos: 'n' },
  nr: { label: 'N', pos: 'n' },
  ns: { label: 'N', pos: 'n' },
  nz: { label: 'N', pos: 'n' },
  t: { label: 'N', pos: 'n' },
  f: { label: 'N', pos: 'n' },
  s: { label: 'N', pos: 'n' },
  v: { label: 'V', pos: 'v' },
  vn: { label: 'V', pos: 'v' },
  a: { label: 'A', pos: 'a' },
  an: { label: 'A', pos: 'a' },
  ad: { label: 'A', pos: 'a' },
  b: { label: 'A', pos: 'a' },
  d: { label: 'Adv', pos: 'd' },
  r: { label: 'Đại từ', pos: 'd' },
  m: { label: 'Số từ', pos: 'd' },
  mq: { label: 'Số từ', pos: 'd' },
  q: { label: 'Lượng từ', pos: 'd' },
  qt: { label: 'Lượng từ', pos: 'd' },
  qv: { label: 'Lượng từ', pos: 'd' },
  p: { label: 'Giới từ', pos: 'd' },
  c: { label: 'Liên từ', pos: 'd' },
  cc: { label: 'Liên từ', pos: 'd' },
  u: { label: 'Trợ từ', pos: 'd' },
  y: { label: 'Trợ từ', pos: 'd' },
  e: { label: 'Thán từ', pos: 'd' },
  l: { label: 'Cụm từ', pos: 'd' },
  i: { label: 'Cụm từ', pos: 'd' },
  k: { label: 'Hậu tố', pos: 'd' },
}

export function zhWordClass(w: Pick<ZhWord, 'pos'>): { label: string; pos: 'n' | 'v' | 'a' | 'd' }[] {
  const out: { label: string; pos: 'n' | 'v' | 'a' | 'd' }[] = []
  for (const p of w.pos) {
    const c = ZH_POS[p]
    if (c && !out.some((x) => x.label === c.label)) out.push(c)
  }
  return out.slice(0, 3)
}

export const zhWordClassText = (w: Pick<ZhWord, 'pos'>) =>
  zhWordClass(w)
    .map((c) => c.label)
    .join(', ')
