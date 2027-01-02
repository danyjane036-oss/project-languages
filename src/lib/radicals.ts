import raw from '../data/zh/radicals.json'

/** Bộ thủ ở Giai đoạn 0. Nguồn: scripts/zh/radicals.txt. */
export interface Radical {
  id: string
  r: string // dạng hay gặp trong chữ: 氵
  full: string // dạng đầy đủ: 水 (rỗng nếu giống r)
  hv: string
  name: string // tên người Trung hay gọi: 三点水
  py: string
  pos: string
  mean: string
  hint: string
  ja: string // dạng trong kanji Nhật nếu khác
  chars: string // chữ HSK 1–4 có bộ này, chữ dễ nhớ xếp đầu
}
export interface RadicalLesson {
  n: number
  title: string
  short: string
  items: Radical[]
}
export interface RadicalPair {
  a: string[] // [bộ, nghĩa, chữ ví dụ]
  b: string[]
  tip: string
}

export const RADICAL_LESSONS = raw.lessons as RadicalLesson[]
export const RADICAL_PAIRS = raw.pairs as RadicalPair[]
export const RADICALS = RADICAL_LESSONS.flatMap((l) => l.items)
/** Chữ còn nhìn thấy bộ khác trong danh sách: không đưa các bộ đó làm đáp án sai. */
const ALSO = raw.also as Record<string, string[]>

export const radicalFlag = (n: number) => `zhr:${n}`
/** Chữ Hán → bộ của chữ. */
export const radicalOf = new Map(RADICALS.flatMap((r) => [...r.chars].map((c) => [c, r] as const)))
const lessonOf = new Map(RADICAL_LESSONS.flatMap((l) => l.items.map((r) => [r.id, l.n] as const)))
export const radicalPath = (r: Radical) => `/zh/radicals/${lessonOf.get(r.id)}#${r.id}`

/* ───────── Câu hỏi luyện tập ───────── */

export interface RadicalQ {
  kind: 'char' | 'mean'
  char?: string
  answer: Radical
  options: Radical[]
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const shuffle = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1])

/** Hỏi chữ thuộc bộ nào, hoặc bộ nghĩa là gì. Đáp án sai ưu tiên lấy trong cùng bài. */
export function makeRadicalQ(items: Radical[], last?: RadicalQ): RadicalQ {
  const pool = items.filter((r) => r.id !== last?.answer.id)
  const answer = pick(pool)
  const kind = Math.random() < 0.6 ? 'char' : 'mean'
  // 8 chữ đầu là chữ dễ thấy bộ nhất; bỏ chữ mà chính nó là bộ
  const chars = [...answer.chars].slice(0, 8).filter((c) => c !== answer.r && c !== answer.full)
  const char = kind === 'char' && chars.length ? pick(chars) : undefined
  const ok = (r: Radical) => r.id !== answer.id && r.mean !== answer.mean && r.r !== answer.r && !(char && ALSO[char]?.includes(r.id))
  const near = shuffle(items.filter(ok))
  const far = shuffle(RADICALS.filter((r) => ok(r) && !items.includes(r)))
  const wrong: Radical[] = []
  for (const r of [...near, ...far]) if (wrong.length < 3 && !wrong.some((w) => w.r === r.r)) wrong.push(r)
  return { kind: char ? 'char' : 'mean', char, answer, options: shuffle([answer, ...wrong]) }
}
