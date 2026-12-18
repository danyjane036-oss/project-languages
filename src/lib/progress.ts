import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Card, type LessonFlag } from './db'
import { getLesson, type Lesson } from './ja'

export interface LessonProgress {
  kanji: number // 0..1
  vocab: number
  grammar: number
  writing: number
  done: number // số chặng hoàn thành (0..4)
}

export function lessonProgress(l: Lesson, cards: Map<string, Card>, flag?: LessonFlag): LessonProgress {
  const learned = (ids: string[]) => (ids.length ? ids.filter((id) => (cards.get(id)?.reps ?? 0) > 0).length / ids.length : 1)
  const kanji = learned(l.kanji.map((k) => `k:${k}`))
  const vocab = learned(l.words.map((w) => `v:${w.id}`))
  const grammar = flag?.grammarDone ? 1 : 0
  const writingPct = flag?.writingDone ? 1 : 0
  // Luyện viết không còn là chặng trong bài (chỉ có ở trang chính tiếng Nhật)
  const stages = [kanji, vocab, grammar]
  return { kanji, vocab, grammar, writing: writingPct, done: stages.filter((x) => x >= 0.999).length }
}

export function useLessonFlags() {
  return useLiveQuery(async () => new Map((await db.lessons.toArray()).map((f) => [f.id, f])), [])
}

export async function setLessonFlag(id: string, patch: Partial<LessonFlag>) {
  const cur = (await db.lessons.get(id)) ?? { id }
  await db.lessons.put({ ...cur, ...patch })
}

export function useCurrentLesson() {
  return useLiveQuery(async () => {
    const s = await db.settings.get('ja.currentLesson')
    return getLesson((s?.value as string) ?? 'N4:15')
  }, [])
}
