import { db, logActivity, type Card, type Lang } from './db'

export type Grade = 'again' | 'hard' | 'good' | 'easy'

const MIN = 60_000
const DAY = 86_400_000

export function newCard(id: string, lang: Lang, kind: Card['kind']): Card {
  return { id, lang, kind, state: 'new', due: 0, interval: 0, ease: 2.5, reps: 0, lapses: 0, lastReviewed: 0 }
}

/** Thuật toán lặp lại ngắt quãng kiểu SM-2, rút gọn. */
export function schedule(card: Card, grade: Grade, now = Date.now()): Card {
  const c = { ...card, reps: card.reps + 1, lastReviewed: now }
  if (grade === 'again') {
    c.state = 'learning'
    c.lapses += card.state === 'review' ? 1 : 0
    c.ease = Math.max(1.3, c.ease - 0.2)
    c.interval = 0
    c.due = now + 5 * MIN
    return c
  }
  if (card.state !== 'review') {
    // thẻ mới hoặc đang học
    const days = grade === 'hard' ? 1 : grade === 'good' ? 3 : 7
    c.state = 'review'
    c.interval = days
    c.due = now + days * DAY
    if (grade === 'easy') c.ease += 0.15
    return c
  }
  let interval = card.interval
  if (grade === 'hard') {
    interval = Math.max(1, Math.round(interval * 1.2))
    c.ease = Math.max(1.3, c.ease - 0.15)
  } else if (grade === 'good') {
    interval = Math.max(interval + 1, Math.round(interval * c.ease))
  } else {
    c.ease += 0.15
    interval = Math.max(interval + 2, Math.round(interval * c.ease * 1.3))
  }
  c.interval = interval
  c.due = now + interval * DAY
  return c
}

/** Mô tả ngắn khoảng thời gian tới lần ôn sau, để hiện trên nút. */
export function previewLabel(card: Card | undefined, grade: Grade): string {
  const base = card ?? newCard('x', 'ja', 'vocab')
  const next = schedule(base, grade, 0)
  if (next.due < DAY) return '< 10 phút'
  const d = Math.round(next.due / DAY)
  return d === 1 ? '1 ngày' : `${d} ngày`
}

const POINTS: Record<Grade, number> = { again: 0, hard: 1, good: 1, easy: 1 }

export async function review(id: string, lang: Lang, kind: Card['kind'], grade: Grade) {
  const existing = (await db.cards.get(id)) ?? newCard(id, lang, kind)
  const wasNew = existing.state === 'new'
  const next = schedule(existing, grade)
  await db.cards.put(next)
  await logActivity(lang, wasNew ? 'learn' : 'review', 1, POINTS[grade])
  return next
}

export function isDue(card: Card | undefined, now = Date.now()) {
  return !!card && card.state !== 'new' && card.due <= now
}
