import { exampleOf, kanji as kanjiDb, type Example } from './ja'

/** Một từ (hoặc một chữ kanji) để luyện ghép vào câu. */
export interface UseTarget {
  id: string // exerciseId lưu trong bảng writing: "use:v:<id từ>" | "use:k:<chữ>"
  head: string
  reading?: string
  meaning: string
  hanviet?: string
  /** Câu phải chứa một trong các chuỗi này mới tính là đã dùng từ */
  must: string[]
  /** Từ gợi ý (cho kanji: các từ có chứa chữ đó) */
  hints?: { word: string; reading: string; meaning: string }[]
  example?: Example
}

/** Mục luyện cho một chữ kanji: câu phải có chữ đó. */
export function kanjiTarget(k: string): UseTarget {
  const info = kanjiDb[k]
  const words = info?.words ?? []
  const ex = words.map((w) => exampleOf(w.word)).find(Boolean)
  return {
    id: `use:k:${k}`,
    head: k,
    hanviet: info?.hanviet,
    reading: [info?.on.join('・'), info?.kun.join('・')].filter(Boolean).join(' / '),
    meaning: words.slice(0, 2).map((w) => w.meaning).join('; ') || info?.meaningsEn.slice(0, 2).join(', ') || '',
    must: [k],
    hints: words,
    example: ex,
  }
}

