/** Dữ liệu 3 chủ đề tiếng Nhật (sinh bởi scripts/build_ja_topics.py) và danh sách ngữ pháp đánh sao. */
import keigoRaw from '../data/ja/keigo.json'
import jitadouRaw from '../data/ja/jitadou.json'
import similarRaw from '../data/ja/similar.json'
import { db, setSetting } from './db'
import { useSetting } from './hooks'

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

/** Nhóm so sánh chứa từng mẫu N3, để mở thẳng từ bài ngữ pháp: id nhóm → id các mẫu trong grammar.json. */
const SIMILAR_POINTS: Record<string, string[]> = {
  suiryou: ['n3-3-g1', 'n3-3-g2'],
  'dake-shika': ['n3-7-g1', 'n3-7-g2'],
  'ni-yotte': ['n3-8-g2', 'n3-8-g3', 'n3-8-g4', 'n3-25-g4'],
  younisuru: ['n3-4-g1', 'n3-32-g2'],
  uchini: ['n3-33-g4', 'n3-37-g1'],
  'hazu-wake': ['n3-15-g2', 'n3-34-g1'],
  'wake-ganai': ['n3-34-g2', 'n3-34-g3', 'n3-34-g4'],
  'wari-nishitewa': ['n3-14-g2', 'n3-19-g2', 'n3-19-g3'],
  'mama-ppanashi': ['n3-17-g2', 'n3-17-g3'],
}
const similarByPoint = new Map(Object.entries(SIMILAR_POINTS).flatMap(([g, ids]) => ids.map((id) => [id, g] as const)))
export const similarOf = (pointId: string) => similarGroups.find((g) => g.id === similarByPoint.get(pointId))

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
/** id: "group:<id>" cho cả một nhóm ngữ pháp tương đồng. */
export const useStars = () => useSetting<string[]>(STAR_KEY, [])
export async function toggleStar(id: string) {
  const cur = ((await db.settings.get(STAR_KEY))?.value as string[] | undefined) ?? []
  await setSetting(STAR_KEY, cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id])
}

/** Nhóm ngữ pháp tương đồng theo id đã đánh sao (id dạng "group:<id>"). */
export const starredGroup = (id: string) => (id.startsWith('group:') ? similarGroups.find((g) => `group:${g.id}` === id) : undefined)
