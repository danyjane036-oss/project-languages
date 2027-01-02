import vocabRaw from '../data/ja/vocab.json'
import topicsRaw from '../data/ja/topics.json'
import kanjiRaw from '../data/ja/kanji.json'
import groupsRaw from '../data/ja/kanji-groups.json'
import examplesRaw from '../data/ja/examples.json'
import writingRaw from '../data/ja/writing.json'
import flagsRaw from '../data/ja/flags.json'
import posRaw from '../data/ja/pos.json'
import { toVerb, type Verb } from './conjugate'
import type { WordEdit } from './db'
import { themJa } from './them'

export type Level = 'N5' | 'N4' | 'N3'

export interface Word {
  id: string
  level: string
  lesson: string
  word: string
  reading: string
  meaning: string
  type: string
  group: string
  hanviet: string
}

export interface KanjiInfo {
  char: string
  level: string
  group: string
  hanviet: string
  on: string[]
  kun: string[]
  strokes: number | null
  meaningsEn: string[]
  /** N3 Soumatome: "tuần-ngày", ví dụ "2-3" → bài 9 */
  day?: string
  words: { word: string; reading: string; meaning: string }[]
}

export interface KanjiGroup {
  id: string
  level: string
  name: string
  kanji: string[]
}

export interface Example {
  ja: string
  vi: string
}

export interface WritingExercise {
  id: string
  lesson: string
  grammar: string
  type: 'vj' | 'jv' | 'star' | 'make' | 'diary'
  prompt?: string
  hints?: string[]
  answers: string[]
  notes: string[]
  before?: string
  after?: string
  slots?: number
  star?: number
  options?: string[]
  order?: number[]
}

export interface Flag {
  field: 'word' | 'reading' | 'meaning'
  suggest: string
  note: string
}

// gồm cả bài tự thêm ở bai-tu-them/nhat
export const vocab = [...(vocabRaw as Word[]), ...themJa.words]
export const topics = topicsRaw as { id: string; name: string; words: Omit<Word, 'level' | 'lesson' | 'type' | 'group'>[] }[]
export const kanji = kanjiRaw as Record<string, KanjiInfo>
export const kanjiGroups = groupsRaw as KanjiGroup[]
export const examples = examplesRaw as Record<string, Example>
export const writing = writingRaw as WritingExercise[]
export const flags = flagsRaw as Record<string, Flag>

/** Số bài (15A → 15). */
export const lessonNumber = (lesson: string) => parseInt(lesson, 10)

export interface Lesson {
  key: string // "N4:21"
  level: string
  number: number
  words: Word[]
  kanji: string[]
}

function buildLessons(): Lesson[] {
  const map = new Map<string, Lesson>()
  for (const w of vocab) {
    const n = lessonNumber(w.lesson)
    if (Number.isNaN(n)) continue
    const key = `${w.level}:${n}`
    if (!map.has(key)) map.set(key, { key, level: w.level, number: n, words: [], kanji: [] })
    map.get(key)!.words.push(w)
  }
  // Kanji N4: nhóm "15-16" gắn với bài 15 và 16 (chia đôi danh sách chữ).
  for (const g of kanjiGroups) {
    if (g.level !== 'N4') continue
    const [a, b] = g.name.split('-').map((x) => parseInt(x, 10))
    const nums: number[] = []
    for (let i = a; i <= b; i++) nums.push(i)
    const per = Math.ceil(g.kanji.length / nums.length)
    nums.forEach((n, i) => {
      const l = map.get(`N4:${n}`)
      if (l) l.kanji.push(...g.kanji.slice(i * per, (i + 1) * per))
    })
  }
  // Kanji N3 theo sách Soumatome: tuần w ngày d → bài (w-1)*6+d. Các nhóm Kanji 700 để riêng ở trang N3.
  for (const k of Object.values(kanji)) {
    if (k.level !== 'N3' || !k.day) continue
    const [w, d] = k.day.split('-').map((x) => parseInt(x, 10))
    map.get(`N3:${(w - 1) * 6 + d}`)?.kanji.push(k.char)
  }
  return [...map.values()].sort((x, y) => (x.level === y.level ? x.number - y.number : x.level < y.level ? 1 : -1))
}

export const lessons = buildLessons()

export const lessonsOf = (level: string) => lessons.filter((l) => l.level === level)
export const getLesson = (key: string) => lessons.find((l) => l.key === key)

export const kanjiGroupsOf = (level: string) => kanjiGroups.filter((g) => g.level === level)

/** Ví dụ của một từ: khớp nguyên chữ trong file, hoặc chữ đã làm sạch. */
export function exampleOf(word: string): Example | undefined {
  return examples[word] ?? examples[word.replace(/[（(].*?[)）]/g, '').replace(/「.*?」/g, '')]
}

/** Các câu ví dụ có chứa một chữ kanji. */
export function examplesWithKanji(ch: string, limit = 3): (Example & { word: string })[] {
  const out: (Example & { word: string })[] = []
  for (const [word, ex] of Object.entries(examples)) {
    if (word.includes(ch)) out.push({ word, ...ex })
    if (out.length >= limit) break
  }
  return out
}

/** Áp dụng các chỉnh sửa của bạn lên từ gốc. */
export function applyEdit<T extends { id: string; word: string; reading: string; meaning: string }>(
  w: T,
  edits: Map<string, WordEdit>,
): T {
  const e = edits.get(w.id)
  return e ? { ...w, ...Object.fromEntries(Object.entries(e).filter(([k, v]) => k !== 'id' && v)) } : w
}

export function verbsUpTo(level: string, maxLesson?: number): (Verb & { meaning: string; id: string })[] {
  const out: (Verb & { meaning: string; id: string })[] = []
  const seen = new Set<string>()
  for (const w of vocab) {
    if (!/[VＶ]/.test(w.type)) continue
    if (/すします/.test(w.word)) continue
    if (level === 'N5' && w.level !== 'N5') continue
    if (maxLesson && w.level === level && lessonNumber(w.lesson) > maxLesson) continue
    const v = toVerb(w.word, w.reading, w.group)
    if (!v || seen.has(v.word) || v.word === 'ある') continue
    seen.add(v.word)
    out.push({ ...v, meaning: w.meaning, id: w.id })
  }
  return out
}

/** Chia chuỗi có furigana {漢字|かな} thành các phần để hiển thị. */
export function parseRuby(s: string): { base: string; ruby?: string }[] {
  const parts: { base: string; ruby?: string }[] = []
  const re = /\{([^|}]+)\|([^}]+)\}/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(s))) {
    if (m.index > last) parts.push({ base: s.slice(last, m.index) })
    parts.push({ base: m[1], ruby: m[2] })
    last = m.index + m[0].length
  }
  if (last < s.length) parts.push({ base: s.slice(last) })
  return parts
}

export const KANJI_RE = /[一-鿿々]/g

/**
 * Các dạng chữ để tô "từ mới" của một bài trong câu tiếng Nhật.
 * Lấy chữ gốc (bỏ phần trong ngoặc, dấu 〜), thêm gốc của động từ/tính từ (食べる → 食べ) để khớp cả khi đã chia.
 * Bỏ từ chỉ gồm 1 chữ kana vì dễ khớp nhầm.
 */
/** Loại từ để tô màu chữ: n danh từ, v động từ, a tính từ, d phó từ và cụm khác. */
export type Pos = 'n' | 'v' | 'a' | 'd'
const posMap = posRaw as Record<string, string>
export const posOf = (id: string): Pos => {
  const p = posMap[id] ?? themJa.pos[id]
  return p === 'n' || p === 'v' || p === 'a' ? p : 'd'
}
export const POS_TEXT: Record<Pos, string> = { n: 'text-pos-n', v: 'text-pos-v', a: 'text-pos-a', d: 'text-pos-d' }
export const POS_LABEL: Record<Pos, string> = { n: 'Danh từ', v: 'Động từ', a: 'Tính từ', d: 'Phó từ, cụm khác' }
/** Loại từ hiển thị ở cột "Loại từ": nhãn, màu, và nhóm nếu là động từ (I/II/III) hoặc kiểu tính từ (い/な). */
export function wordClass(w: Pick<Word, 'id' | 'word' | 'reading' | 'type' | 'group'>): { pos: Pos; label: string; sub?: string } {
  const pos = posOf(w.id)
  const g = w.group.replace(/Nhóm\s*/i, '').trim()
  if (pos === 'v') {
    const base = w.word.replace(/いて$/, 'く').replace(/って$/, 'う')
    const group = g === 'I' || g === 'II' || g === 'III' ? g : toVerb(base, base === w.word ? w.reading : base, w.group)?.group
    return { pos, label: group ? `V nhóm ${group}` : 'V' }
  }
  if (pos === 'a') {
    const kind = g === 'い' || g === 'な' ? g : /な[)）]?$|「な」/.test(w.word) ? 'な' : /い$/.test(w.word.replace(/[（(].*?[)）]/g, '')) ? 'い' : /[一-鿿]$/.test(w.word) ? 'な' : undefined
    return { pos, label: `A${kind ?? ''}` }
  }
  if (pos === 'n') return { pos, label: w.type === 'từ để hỏi' ? 'Từ để hỏi' : 'N' }
  const special: Record<string, string> = { Adv: 'Adv', Exp: 'Cụm từ', Conj: 'Liên từ', Pref: 'Tiền tố', 'từ để hỏi': 'Từ để hỏi' }
  return { pos, label: special[w.type] ?? (posMap[w.id] === 'd' ? 'Adv' : 'Cụm từ') }
}

export interface WordMark {
  form: string
  pos: Pos
}

/** Các dạng chữ của từ mới trong bài (kèm loại từ), để tô màu trong câu ví dụ và bài đọc. */
export function newWordForms(lessonKey: string): WordMark[] {
  const l = getLesson(lessonKey)
  if (!l) return []
  const out = new Map<string, Pos>()
  for (const w of l.words) for (const m of wordForms(w)) if (!out.has(m.form)) out.set(m.form, m.pos)
  return [...out].map(([form, pos]) => ({ form, pos }))
}

/** Các dạng chữ của một từ (bỏ chú thích, thêm gốc khi chia) kèm loại từ. */
export function wordForms(w: Pick<Word, 'id' | 'word'>): WordMark[] {
  const pos = posOf(w.id)
  const out: WordMark[] = []
  for (const raw of w.word.split(/[、,，/／・]/)) {
    const v = raw.replace(/[（(].*?[)）]/g, '').replace(/「.*?」/g, '').replace(/[〜~～\s]/g, '')
    if (!v) continue
    const hasKanji = /[一-鿿々]/.test(v)
    if (!hasKanji && v.length < 2) continue
    out.push({ form: v, pos })
    if (v.length > 1 && /[るうくぐすつぬぶむいた]$/.test(v) && (hasKanji || v.length > 2)) out.push({ form: v.slice(0, -1), pos })
  }
  return out
}
