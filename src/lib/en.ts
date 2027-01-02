import { useCallback, useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, logActivity, setSetting, todayKey, type Card, type LessonFlag } from './db'
import { isDue, newCard, schedule, type Grade } from './srs'
import { phrases, type Phrase } from '../data/en/phrases'
import { DAYS, WEEKS } from '../data/en/weeks'

/* ───────── Phrases ───────── */

const byId = new Map(phrases.map((p) => [p.id, p]))

export function getPhrase(id: string): Phrase {
  const p = byId.get(id)
  if (!p) throw new Error(`Unknown phrase: ${id}`)
  return p
}

export const cardId = (p: Phrase) => `e:${p.id}`

/** The whole example sentence. No space before punctuation. */
export const sentence = (p: Phrase) => `${p.before} ${p.gap}${/^[.,?!:]/.test(p.after) ? '' : ' '}${p.after}`

/** Compares a typed answer: case, hyphens, curly quotes and final punctuation do not matter. */
export const sameAnswer = (a: string, b: string) => {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[‘’`]/g, "'")
      .replace(/[.!?…]/g, '')
      .replace(/[-\s]+/g, ' ')
      .trim()
  return norm(a) === norm(b)
}

/** Puts a phrase in the phrase bank: it is due for review straight away. */
export async function savePhrase(p: Phrase) {
  const id = cardId(p)
  if (!(await db.cards.get(id))) await db.cards.put({ ...newCard(id, 'en', 'vocab'), state: 'learning', due: Date.now() })
}

/** Takes a phrase out again, but only while it has never been reviewed. */
export async function unsavePhrase(p: Phrase) {
  const c = await db.cards.get(cardId(p))
  if (c && c.reps === 0) await db.cards.delete(c.id)
}

type CardMap = Map<string, Card>
export const duePhrases = (cards: CardMap) =>
  phrases.filter((p) => isDue(cards.get(cardId(p)))).sort((a, b) => cards.get(cardId(a))!.due - cards.get(cardId(b))!.due)
export const isNew = (cards: CardMap, p: Phrase) => !cards.has(cardId(p))

const NEW_PER_DAY = 5
/** Fifteen minutes to open the day: what is due, then this week's phrases not met yet, then a few new ones from the themes. */
export function warmUp(cards: CardMap, weekIds: string[]): Phrase[] {
  const due = duePhrases(cards).slice(0, 25)
  const week = weekIds.map(getPhrase).filter((p) => isNew(cards, p))
  const fresh = phrases.filter((p) => isNew(cards, p) && !weekIds.includes(p.id)).slice(0, NEW_PER_DAY)
  return [...due, ...week, ...fresh]
}

/** Time until the next review, in English. */
export function nextReview(card: Card | undefined, grade: Grade): string {
  const next = schedule(card ?? newCard('x', 'en', 'vocab'), grade, 0)
  const days = Math.round(next.due / 86_400_000)
  return days < 1 ? '5 min' : days === 1 ? '1 day' : `${days} days`
}

/* ───────── Progress ───────── */

type Flags = Map<string, LessonFlag> | undefined
export const dayId = (week: number, day: number) => `en:w${week}:d${day}`
export const daysDone = (flags: Flags, week: number) => DAYS.map((_, i) => i).filter((i) => flags?.get(dayId(week, i))?.dayDone)
/** The first ready week that is not finished (or the last ready one). */
export function currentWeek(flags: Flags): number {
  const ready = WEEKS.filter((w) => w.ready)
  return (ready.find((w) => daysDone(flags, w.n).length < DAYS.length) ?? ready[ready.length - 1]).n
}

export async function finishDay(week: number, day: number) {
  const id = dayId(week, day)
  const old = await db.lessons.get(id)
  if (old?.dayDone) return
  await db.lessons.put({ ...old, id, dayDone: true })
  // đánh dấu luôn ở lộ trình trên trang chủ
  await db.lessons.put({ id: `plan:${todayKey()}:en`, planItem: id })
  await logActivity('en', 'lesson', 1, 10)
}

/* ───────── Text that saves itself ───────── */

export const countWords = (s: string) => (s.trim().match(/\S+/g) ?? []).length

/** A text field kept in `settings` (so it syncs). Saves half a second after the last key, and when leaving the page. */
export function useDraft(key: string): [string, (v: string) => void] {
  const stored = useLiveQuery(async () => ((await db.settings.get(key))?.value as string | undefined) ?? '', [key])
  const [local, setLocal] = useState<string | null>(null)
  const pending = useRef<{ key: string; value: string } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const flush = useCallback(() => {
    clearTimeout(timer.current)
    const p = pending.current
    pending.current = null
    if (p) void setSetting(p.key, p.value)
  }, [])

  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && flush()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [flush])

  // once the database has caught up, follow it again (it may change from another device)
  useEffect(() => {
    if (local != null && stored === local && !pending.current) setLocal(null)
  }, [stored, local])

  const set = useCallback(
    (value: string) => {
      setLocal(value)
      pending.current = { key, value }
      clearTimeout(timer.current)
      timer.current = setTimeout(flush, 500)
    },
    [key, flush],
  )
  return [local ?? stored ?? '', set]
}
