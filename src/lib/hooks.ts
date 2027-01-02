import { useLiveQuery } from 'dexie-react-hooks'
import { db, todayKey, type Card, type Lang, type WordEdit } from './db'

export function useCardMap(kind?: Card['kind']) {
  return useLiveQuery(async () => {
    const list = kind ? await db.cards.where('kind').equals(kind).toArray() : await db.cards.toArray()
    return new Map(list.map((c) => [c.id, c]))
  }, [kind])
}

/** Các chữ kanji đã học (đã ôn ít nhất 1 lần) – dùng cho furigana thông minh. */
export function useKnownKanji() {
  return useLiveQuery(async () => {
    const list = await db.cards.where('kind').equals('kanji').toArray()
    return new Set(list.filter((c) => c.reps > 0).map((c) => c.id.slice(2)))
  }, [])
}

export function useEdits() {
  return useLiveQuery(async () => new Map<string, WordEdit>((await db.edits.toArray()).map((e) => [e.id, e])), [])
}

export interface DayInfo {
  langs: Set<Lang>
  points: number
}

export const LEVEL_NAMES = ['Hạt giống', 'Mầm', 'Lá non', 'Cành', 'Nụ', 'Nụ hoa', 'Hoa hé', 'Hoa nở', 'Vườn hoa', 'Rừng hoa']
export const POINTS_PER_LEVEL = 200

export function useStats() {
  return useLiveQuery(async () => {
    const acts = await db.activity.toArray()
    const days = new Map<string, DayInfo>()
    let total = 0
    for (const a of acts) {
      total += a.points
      const d = days.get(a.date) ?? { langs: new Set<Lang>(), points: 0 }
      d.langs.add(a.lang)
      d.points += a.points
      days.set(a.date, d)
    }
    const dayBefore = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)
    let cursor = new Date()
    if (!days.has(todayKey(cursor))) cursor = dayBefore(cursor)
    let streak = 0
    while (days.has(todayKey(cursor))) {
      streak++
      cursor = dayBefore(cursor)
    }
    // kỷ lục
    const sorted = [...days.keys()].sort()
    let best = 0
    let run = 0
    let prev: string | null = null
    for (const k of sorted) {
      if (prev) {
        const [y, m, d] = prev.split('-').map(Number)
        run = todayKey(new Date(y, m - 1, d + 1)) === k ? run + 1 : 1
      } else run = 1
      best = Math.max(best, run)
      prev = k
    }
    const level = Math.floor(total / POINTS_PER_LEVEL) + 1
    return {
      days,
      total,
      streak,
      best,
      today: days.get(todayKey())?.points ?? 0,
      level,
      levelName: LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)],
      toNext: POINTS_PER_LEVEL - (total % POINTS_PER_LEVEL),
      levelPct: ((total % POINTS_PER_LEVEL) / POINTS_PER_LEVEL) * 100,
    }
  }, [])
}

export function useDueCount(lang?: Lang) {
  return useLiveQuery(async () => {
    const now = Date.now()
    const list = await db.cards.where('due').belowOrEqual(now).toArray()
    return list.filter((c) => c.state !== 'new' && c.kind !== 'writing' && (!lang || c.lang === lang))
  }, [lang])
}

/** Đọc một cài đặt (tự cập nhật khi thay đổi). */
export function useSetting<T>(key: string, fallback: T): T {
  const v = useLiveQuery(async () => (await db.settings.get(key))?.value as T | undefined, [key])
  return v ?? fallback
}

/** Bài tiếng Trung đang học. Chưa chọn lại sau khi đổi cách chia bài thì lấy số bài cũ (HSK 3 nay chỉ còn 18 bài). */
export function useZhCurrentLesson(): number {
  const cur = useSetting<number>('zh.lesson', 0)
  const old = useSetting<number>('zh.currentLesson', 1)
  return currentZh(cur, old)
}
export const currentZh = (cur: number, old: number) => cur || Math.min(old, 48)
