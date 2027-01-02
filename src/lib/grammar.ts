import raw from '../data/ja/grammar.json'
import { addGrammar } from './them'

export interface GrammarExample {
  ja: string // có ruby {漢字|かんじ}
  vi: string
}

export interface GrammarPoint {
  id: string
  pattern: string
  meaning: string
  form: string
  explain: string[]
  notes: string[]
  dm: string // vị trí trong giáo trình (DũngMori cho N5/N4, Soumatome/Shinkanzen cho N3)
  examples: GrammarExample[]
  make: { vi: string; use: string[]; answers: string[] }[]
}

export interface Drill {
  id: string
  type: 'mc' | 'order'
  q?: string
  options?: string[]
  answer: number | string
  why?: string
  vi?: string
  tokens?: string[]
  ruby?: string
}

export interface GrammarLesson {
  key: string
  title: string
  intro: string
  points: GrammarPoint[]
  reading: {
    title: string
    paragraphs: string[]
    vi: string
    /** Nguồn bài đọc (N3): hiện dưới bài, bắt buộc với bài lấy từ nơi khác */
    source?: { name: string; url: string; license: string }
    questions: { q: string; options: string[]; answer: number; vi: string }[]
  } | null
  drills: Drill[]
}

// gồm cả bài tự thêm ở bai-tu-them/nhat
export const grammarLessons = addGrammar(raw as GrammarLesson[])
const byKey = new Map(grammarLessons.map((l) => [l.key, l]))
export const grammarOf = (key: string) => byKey.get(key)
