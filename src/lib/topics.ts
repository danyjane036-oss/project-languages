/** Dữ liệu 3 chủ đề tiếng Nhật (sinh bởi scripts/build_ja_topics.py) và danh sách ngữ pháp đánh sao. */
import keigoRaw from '../data/ja/keigo.json'
import jitadouRaw from '../data/ja/jitadou.json'
import similarRaw from '../data/ja/similar.json'
import { db, setSetting } from './db'
import { useSetting } from './hooks'
import { grammarLessons } from './grammar'

export interface Ex {
  ja: string // có furigana {漢字|かな}, «…» là phần tô màu
  vi: string
}
export interface QuizItem {
  ctx?: string
  q: string
  options: string[]
  answer: number
  why: string
}

export type KeigoKind = 'tei' | 'son' | 'ken'
export interface Keigo {
  levels: { id: KeigoKind; name: string; jp: string; who: string; how: string; ex: Ex }[]
  rules: string[]
  order: string[]
  special: { plain: string; read: string; vi: string; son: string; ken: string; exSon?: Ex; exKen?: Ex }[]
  polite: [string, string, string][]
  formulas: { kind: KeigoKind; name: string; form: string; explain: string; ex: Ex[] }[]
  scenes: { title: string; note: string; lines: { kind: KeigoKind; vi: string; plain: string; polite: string; keigo: string }[] }[]
  quiz: QuizItem[]
}
export const keigo = keigoRaw as Keigo

export type JiTa = 'ji' | 'ta'
export interface Pair {
  ji: string
  jr: string
  jv: string
  ta: string
  tr: string
  tv: string
  ej: [string, string, string] // câu, nghĩa, dạng của từ còn lại trong cặp
  et: [string, string, string]
}
export interface Jitadou {
  intro: { title: string; kind: JiTa; lines: string[]; ex: Ex }[]
  patterns: { pattern: string; kind: JiTa; meaning: string; note: string; ex: Ex }[]
  tips: string[]
  groups: { name: string; note: string; pairs: Pair[] }[]
}
export const jitadou = jitadouRaw as Jitadou

export type Level = 'N5' | 'N4' | 'N3'
export interface SimilarItem {
  id: string
  level: Level
  pattern: string
  meaning: string
  use: string
  ex: Ex
}
export interface SimilarGroup {
  id: string
  level: Level
  title: string
  items: SimilarItem[]
  diff: string[]
  quiz: QuizItem[]
}
export const similarGroups = (similarRaw as { groups: SimilarGroup[] }).groups

/** Tự động từ / tha động từ của một từ (chữ gốc), để ghi thêm trong cột Loại từ. */
const jitaMap = new Map<string, JiTa>()
for (const g of jitadou.groups)
  for (const p of g.pairs) {
    jitaMap.set(p.ji, 'ji')
    jitaMap.set(p.ta, 'ta')
  }
export const jitaOf = (word: string) => jitaMap.get(word.replace(/[（(].*?[)）]/g, '').replace(/ます$/, '').trim())

/* ───────── Đánh sao ngữ pháp ───────── */

const STAR_KEY = 'ja.grammarStars'
/** id: "sim:<id>" cho ngữ pháp tương đồng, hoặc id ngữ pháp trong bài (vd n5-1-g1). */
export const useStars = () => useSetting<string[]>(STAR_KEY, [])
export async function toggleStar(id: string) {
  const cur = ((await db.settings.get(STAR_KEY))?.value as string[] | undefined) ?? []
  await setSetting(STAR_KEY, cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id])
}

export interface StarredEntry {
  id: string
  pattern: string
  meaning: string
  level: string
  where: string
  to: string
}
const lessonPoints = new Map<string, StarredEntry>()
for (const l of grammarLessons) {
  const [level, num] = l.key.split(':')
  for (const p of l.points)
    lessonPoints.set(p.id, {
      id: p.id,
      pattern: p.pattern,
      meaning: p.meaning,
      level,
      where: `Bài ${num}`,
      to: `/ja/lesson/${level}/${num}?tab=grammar`,
    })
}
const simPoints = new Map<string, StarredEntry>()
for (const g of similarGroups)
  for (const it of g.items)
    simPoints.set(`sim:${it.id}`, {
      id: `sim:${it.id}`,
      pattern: it.pattern,
      meaning: it.meaning,
      level: it.level,
      where: g.title,
      to: `/ja/similar/${g.level}#${g.id}`,
    })
export const starredEntry = (id: string) => lessonPoints.get(id) ?? simPoints.get(id)
