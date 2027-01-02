/**
 * Lộ trình học ở trang chủ: xếp bài Nhật, Trung, Anh và phần ôn N5, N4 vào từng ngày.
 *
 * Lịch KHÔNG lưu sẵn từng ngày. Mỗi lần mở trang, bài được xếp lại từ "bài đang học" theo các ngày học đã chọn,
 * nên lỡ một buổi thì bài tự dời sang buổi kế tiếp, và thêm bài mới vào dữ liệu thì bài đó tự vào cuối lịch.
 *
 * Lưu ở bảng `settings` (đồng bộ giữa các máy):
 *   plan.start    ngày bắt đầu "YYYY-MM-DD"          plan.days   { ja, r, zh, en }: 7 số 0/1, từ thứ Hai
 *   plan.off      các thứ Hai của tuần nghỉ           plan.review vị trí buổi ôn N5, N4 kế tiếp
 *   plan.enFrom   tuần tiếng Anh bắt đầu từ đó
 *   ja.currentLesson, zh.lesson: bài đang học (dùng chung với nút "Đặt làm bài đang học")
 * Việc đã xong: bảng `lessons`, id "plan:<ngày>:<mục>", trường planItem = id của bài.
 */
import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { DAYS, WEEKS } from '../data/en/weeks'
import { db, setSetting, todayKey, type LessonFlag } from './db'
import { dayId, finishDay } from './en'
import { grammarOf } from './grammar'
import { currentZh } from './hooks'
import { kanjiGroupsOf, lessons, lessonsOf } from './ja'
import { lessonName, zhLessons, ZH_LEVELS } from './zh'

export type Slot = 'ja' | 'r' | 'zh' | 'en'
export const SLOTS: Slot[] = ['ja', 'r', 'zh', 'en']
export type Days = Record<Slot, number[]>

export const PRESETS: Record<'light' | 'normal', Days> = {
  light: { ja: [1, 0, 1, 0, 0, 0, 0], r: [0, 0, 0, 0, 0, 0, 1], zh: [0, 1, 0, 1, 0, 0, 0], en: [1, 1, 1, 1, 1, 1, 1] },
  normal: { ja: [1, 0, 1, 0, 1, 0, 0], r: [0, 0, 0, 0, 0, 0, 1], zh: [0, 1, 0, 1, 0, 1, 0], en: [1, 1, 1, 1, 1, 1, 1] },
}
const DEFAULT_START = '2027-01-04'
export const TET_WEEK = '2027-02-01'
const DEFAULT_OFF = [TET_WEEK]
export const MINUTES = { cards: 15, ja: 45, r: 30, zh: 45, en: 60, enReview: 15 }

export interface PlanItem {
  id: string
  slot: Slot
  name: string
  sub: string
  href: string
  min: number
  /** Chưa có nội dung trên web (tuần tiếng Anh chưa soạn) */
  missing?: boolean
}

/* ───────── Danh sách bài, lấy thẳng từ dữ liệu ───────── */

/** "Tuần 1 · Ngày 6: Định làm" → "Định làm" */
const shortTitle = (t = '') => t.replace(/^Tuần \d+ · Ngày \d+: /, '').replace(/^Shinkanzen bổ sung · /, '')

const jaItems: PlanItem[] = lessons.map((l) => ({
  id: l.key,
  slot: 'ja',
  name: `${l.level} · Bài ${l.number}`,
  sub: shortTitle(grammarOf(l.key)?.title) || `${l.words.length} từ vựng`,
  href: `/ja/lesson/${l.level}/${l.number}`,
  min: MINUTES.ja,
}))

/** Ôn lại N5 rồi N4, mỗi buổi 4 bài; bài lẻ cuối cấp gộp vào buổi trước. */
const reviewItems: PlanItem[] = ['N5', 'N4'].flatMap((level) => {
  const nums = lessonsOf(level).map((l) => l.number)
  const groups: number[][] = []
  for (let i = 0; i < nums.length; i += 4) groups.push(nums.slice(i, i + 4))
  if (groups.length > 1 && groups[groups.length - 1].length === 1) groups[groups.length - 2].push(...groups.pop()!)
  return groups.map((g) => ({
    id: `r:${level}:${g[0]}`,
    slot: 'r' as const,
    name: `Ôn ${level} · Bài ${g[0]}–\u2060${g[g.length - 1]}`,
    sub: 'Từ vựng, kanji, ngữ pháp',
    href: `/ja/lesson/${level}/${g[0]}`,
    min: MINUTES.r,
  }))
})

const zhItems: PlanItem[] = zhLessons.map((l) => ({
  id: String(l.n),
  slot: 'zh',
  name: lessonName(l.n),
  sub: l.title,
  href: `/zh/lesson/${l.n}`,
  min: MINUTES.zh,
}))

const EN_DAYS = ['Đọc, gom cụm từ', 'Nói tự nhiên', 'Trả lời nhanh', 'Từ mới, viết đoạn', 'Nói 2 phút', 'Viết luận', 'Sửa, viết lại']
const EN_TOPICS = ['bản thân', 'quê hương', 'món Việt', 'sở thích', 'du lịch', 'cảnh quan', 'Tết và văn hóa', 'bạn bè']
const enItems: PlanItem[] = WEEKS.flatMap((w) =>
  DAYS.map((_, d) => ({
    id: dayId(w.n, d),
    slot: 'en' as const,
    name: `English · ${EN_DAYS[d]}`,
    sub: `Tuần ${w.n} · ${EN_TOPICS[w.n - 1] ?? w.topic}`,
    href: w.ready ? `/en/week/${w.n}` : '/en',
    min: MINUTES.en,
    missing: !w.ready,
  })),
)

export const ITEMS: Record<Slot, PlanItem[]> = { ja: jaItems, r: reviewItems, zh: zhItems, en: enItems }
const itemById = new Map(SLOTS.flatMap((s) => ITEMS[s].map((i) => [i.id, i] as const)))

export const SLOT_NAME: Record<Slot, string> = { ja: 'Tiếng Nhật', r: 'Ôn N5, N4', zh: 'Tiếng Trung', en: 'Tiếng Anh' }

/** Lựa chọn "Đang học tới" trong phần Chỉnh lộ trình. */
export const POSITIONS: Record<Slot, { value: string; label: string }[]> = {
  ja: jaItems.map((i) => ({ value: i.id, label: `${i.name}: ${i.sub}` })),
  r: reviewItems.map((i, k) => ({ value: String(k), label: i.name.replace('Ôn ', '') })),
  zh: zhItems.map((i) => ({ value: i.id, label: `${i.name}: ${i.sub}` })),
  en: WEEKS.map((w) => ({ value: String(w.n), label: `Tuần ${w.n}: ${EN_TOPICS[w.n - 1] ?? w.topic}` })),
}

/* ───────── Các mốc trên đường đi ───────── */

export interface Station {
  id: string
  slot: Slot
  /** Bài cuối cùng của mốc */
  last: string
  name: string
  what: string
  can: string
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

function jaStation(id: string, level: string, from: number, to: number, name: string, can: string, slot: 'ja' | 'r' = 'ja'): Station {
  const ls = lessonsOf(level).filter((l) => l.number >= from && l.number <= to)
  const whole = ls.length === lessonsOf(level).length
  // kanji N5 không gắn với từng bài nên đếm theo nhóm
  const k = whole && level !== 'N3' ? sum(kanjiGroupsOf(level).map((g) => g.kanji.length)) : sum(ls.map((l) => l.kanji.length))
  const g = sum(ls.map((l) => grammarOf(l.key)?.points.length ?? 0))
  const last = slot === 'ja' ? `${level}:${ls[ls.length - 1].number}` : reviewItems.filter((i) => i.id.startsWith(`r:${level}:`)).pop()!.id
  return { id, slot, last, name, what: `${level} bài ${ls[0].number} đến ${ls[ls.length - 1].number}: ${sum(ls.map((l) => l.words.length))} từ, ${k} kanji, ${g} mẫu ngữ pháp`, can }
}

const end = (level: string) => Math.max(...lessonsOf(level).map((l) => l.number))
const CAN_N5 = 'Nhớ chắc các thể động từ và câu cơ bản, chỗ nào quên thì ôn lại bằng thẻ.'
const CAN_N4 = 'Nắm kính ngữ, thể sai khiến, tự và tha động từ.'
const CAN_ZH: Record<number, string> = {
  1: 'Giới thiệu bản thân, gia đình, hỏi giờ, mua đồ, gọi đồ uống và hẹn gặp.',
  2: 'Mời bạn, chúc mừng sinh nhật, so sánh, nói về du lịch và món ăn yêu thích.',
  3: 'Đặt phòng, thuê nhà, đi tàu, khám bệnh, nói về hàng xóm và thời tiết.',
}

export const STATIONS: Station[] = [
  jaStation('n5', 'N5', 1, end('N5'), 'Xong N5', CAN_N5),
  jaStation('n4', 'N4', 1, end('N4'), 'Xong N4', CAN_N4),
  jaStation('n3a', 'N3', 1, 12, 'Một phần ba N3', 'Hiểu cách nói rút gọn trong hội thoại, dùng được các mẫu ように, さえ, という.'),
  jaStation('n3b', 'N3', 13, 24, 'Hai phần ba N3', 'Nói được nguyên nhân, mức độ, so sánh, và nối câu cho mạch lạc.'),
  jaStation('n3c', 'N3', 25, end('N3'), 'Xong N3', 'Đi hết phần N3 trên web. Sau đó học thêm các chữ Kanji 700 theo nhóm.'),
  jaStation('r5', 'N5', 1, end('N5'), 'Ôn xong N5', CAN_N5, 'r'),
  jaStation('r4', 'N4', 1, end('N4'), 'Ôn xong N4', CAN_N4, 'r'),
  ...[4, WEEKS.length].map((n, i): Station => ({
    id: `en${n}`,
    slot: 'en',
    last: dayId(n, DAYS.length - 1),
    name: i ? 'Xong tiếng Anh đời sống' : 'Bốn chủ đề đầu',
    what: `Tuần ${i ? 5 : 1} đến ${n}: ${EN_TOPICS.slice(i ? 4 : 0, n).join(', ')}`,
    can: i ? 'Kể chuyến đi, giới thiệu Tết Việt Nam và có 8 bài viết 250 từ của riêng bạn.' : 'Tự giới thiệu và trò chuyện với người mới gặp, mỗi chủ đề nói được 2 phút.',
  })),
  ...ZH_LEVELS.map((lv): Station => {
    const ls = zhLessons.filter((l) => l.level === lv)
    return {
      id: `hsk${lv}`,
      slot: 'zh',
      last: String(ls[ls.length - 1].n),
      name: `Xong HSK ${lv}`,
      what: `${ls.length} bài, ${sum(ls.map((l) => l.words.length))} từ`,
      can: CAN_ZH[lv] ?? 'Đi hết các bài của cấp này đang có trên web.',
    }
  }),
]

/* ───────── Ngày tháng ───────── */

export const parseKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (k: string, n: number) => {
  const d = parseKey(k)
  return todayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n))
}
/** 0 = thứ Hai … 6 = Chủ nhật */
export const weekday = (k: string) => (parseKey(k).getDay() + 6) % 7
export const mondayOf = (k: string) => addDays(k, -weekday(k))
/** Số tuần từ thứ Hai a tới thứ Hai b */
export const weeksBetween = (a: string, b: string) => Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 604_800_000)
/** "2027-01-04" → "4/1" */
export const dm = (k: string) => `${parseKey(k).getDate()}/${parseKey(k).getMonth() + 1}`

/* ───────── Xếp lịch ───────── */

export interface PlanConfig {
  today: string
  start: string
  days: Days
  off: string[]
  /** Vị trí bài kế tiếp của mỗi mục trong ITEMS; bằng độ dài danh sách = đã hết bài */
  cursor: Record<Slot, number>
  /** ngày → mục → id bài đã xong */
  log: Map<string, Partial<Record<Slot | 'cards', string>>>
}

export interface Entry {
  item: PlanItem
  done: boolean
}

const MAX_WEEKS = 160

/** Xếp bài từ hôm nay trở đi; những ngày đã qua lấy theo việc đã đánh dấu. */
export function schedule(c: PlanConfig): { at: Map<string, Entry[]>; finish: Map<string, string> } {
  const at = new Map<string, Entry[]>()
  const finish = new Map<string, string>() // id bài → ngày học
  for (const [date, row] of [...c.log].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const list: Entry[] = []
    for (const s of SLOTS) {
      const item = row[s] ? itemById.get(row[s]) : undefined
      if (!item) continue
      list.push({ item, done: true })
      finish.set(item.id, date)
    }
    at.set(date, list)
  }
  const pos = { ...c.cursor }
  const from = c.start > c.today ? c.start : c.today
  const active = SLOTS.filter((s) => c.days[s].some(Boolean))
  for (let i = 0, date = from; i < MAX_WEEKS * 7; i++, date = addDays(date, 1)) {
    if (active.every((s) => pos[s] >= ITEMS[s].length)) break
    if (c.off.includes(mondayOf(date))) continue
    const have = at.get(date) ?? []
    const wd = weekday(date)
    const list: Entry[] = []
    for (const s of SLOTS) {
      const done = have.find((e) => e.item.slot === s)
      if (done) list.push(done)
      else if (c.days[s][wd] && pos[s] < ITEMS[s].length) {
        const item = ITEMS[s][pos[s]++]
        list.push({ item, done: false })
        finish.set(item.id, date)
      }
    }
    at.set(date, list)
  }
  return { at, finish }
}

/* ───────── Đọc và ghi ───────── */

/** Ngày hôm nay, tự đổi khi sang ngày mới hoặc khi mở lại app. */
export function useToday() {
  const [today, setToday] = useState(() => todayKey())
  useEffect(() => {
    const check = () => setToday(todayKey())
    const t = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}

const isDays = (v: unknown): v is Days => !!v && SLOTS.every((s) => Array.isArray((v as Days)[s]) && (v as Days)[s].length === 7)

export function usePlan() {
  const today = useToday()
  // đọc tất cả trong một lần để lịch không nhảy từ mặc định sang lịch của bạn
  const data = useLiveQuery(async () => {
    const [flags, settings] = await Promise.all([db.lessons.toArray(), db.settings.toArray()])
    return { flags, settings: new Map(settings.map((x) => [x.key, x.value])) }
  }, [])

  return useMemo(() => {
    if (!data) return undefined
    const { flags } = data
    const get = <T,>(key: string, fallback: T) => (data.settings.get(key) as T | undefined) ?? fallback
    const start = get('plan.start', DEFAULT_START)
    const off = get('plan.off', DEFAULT_OFF)
    const rawDays = get<unknown>('plan.days', PRESETS.normal)
    const review = get('plan.review', 0)
    const enFrom = get('plan.enFrom', 1)
    const jaCur = get('ja.currentLesson', 'N4:15')
    const zhCur = currentZh(get('zh.lesson', 0), get('zh.currentLesson', 1))
    const days = isDays(rawDays) ? rawDays : PRESETS.normal
    const byId = new Map<string, LessonFlag>(flags.map((f) => [f.id, f]))
    const log: PlanConfig['log'] = new Map()
    const logged = new Set<string>()
    for (const f of flags) {
      const m = f.planItem ? f.id.match(/^plan:(\d{4}-\d\d-\d\d):(\w+)$/) : null
      if (!m) continue
      log.set(m[1], { ...log.get(m[1]), [m[2]]: f.planItem })
      logged.add(f.planItem!)
    }
    // bài cuối đã xong thì không còn bài kế tiếp để trỏ tới
    const at = (s: Slot, id: string) => {
      const i = Math.max(0, ITEMS[s].findIndex((x) => x.id === id))
      return i === ITEMS[s].length - 1 && logged.has(id) ? i + 1 : i
    }
    const enI = ITEMS.en.findIndex((x, i) => i >= (enFrom - 1) * DAYS.length && !byId.get(x.id)?.dayDone)
    const cursor = { ja: at('ja', jaCur), zh: at('zh', String(zhCur)), r: Math.min(review, ITEMS.r.length), en: enI < 0 ? ITEMS.en.length : enI }
    const config: PlanConfig = { today, start, days, off, cursor, log }
    return { ...config, ...schedule(config) }
  }, [data, today])
}
export type Plan = NonNullable<ReturnType<typeof usePlan>>

/** Đặt bài kế tiếp của một mục. */
async function setCursor(slot: Slot, index: number) {
  const i = Math.min(index, ITEMS[slot].length - 1)
  if (slot === 'ja') await setSetting('ja.currentLesson', ITEMS.ja[i].id)
  else if (slot === 'zh') await setSetting('zh.lesson', Number(ITEMS.zh[i].id))
  else if (slot === 'r') await setSetting('plan.review', index)
}

/** Đánh dấu xong (hoặc bỏ đánh dấu) một việc của hôm nay. */
export async function tick(today: string, slot: Slot | 'cards', item: PlanItem | null, done: boolean) {
  const id = `plan:${today}:${slot}`
  if (slot === 'cards' || !item) {
    if (done) await db.lessons.put({ id, planItem: 'cards' })
    else await db.lessons.delete(id)
    return
  }
  if (slot === 'en') {
    if (item.missing) {
      // tuần này chưa có bài: chỉ ghi là đã ôn cụm từ, không tính là xong ngày học đó
      if (done) await db.lessons.put({ id, planItem: EN_REVIEW })
      else await db.lessons.delete(id)
      return
    }
    const [, w, d] = item.id.match(/w(\d+):d(\d+)/)!
    if (done) return finishDay(Number(w), Number(d))
    await db.transaction('rw', db.lessons, db.activity, async () => {
      await db.lessons.delete(id)
      await db.lessons.update(item.id, { dayDone: false })
      // trả lại điểm của ngày học vừa bỏ đánh dấu
      const act = (await db.activity.where('date').equals(today).toArray()).filter((a) => a.lang === 'en' && a.kind === 'lesson').pop()
      if (act?.id != null) await db.activity.delete(act.id)
    })
    return
  }
  const i = ITEMS[slot].findIndex((x) => x.id === item.id)
  if (done) {
    await db.lessons.put({ id, planItem: item.id })
    await setCursor(slot, i + 1)
  } else {
    await db.lessons.delete(id)
    await setCursor(slot, i)
  }
}

export const EN_REVIEW = 'en:review'

export const setDays = (days: Days) => setSetting('plan.days', days)
export const setOff = (off: string[]) => setSetting('plan.off', [...new Set(off)].sort())
export const setStart = (key: string) => setSetting('plan.start', key)
export async function setPosition(slot: Slot, value: string) {
  if (slot === 'en') await setSetting('plan.enFrom', Number(value))
  else await setCursor(slot, slot === 'r' ? Number(value) : ITEMS[slot].findIndex((x) => x.id === value))
}
/** Trả ngày học và tuần nghỉ về như ban đầu; giữ nguyên bài đang học và những gì đã xong. */
export async function resetPlan() {
  await setDays(PRESETS.normal)
  await setOff(DEFAULT_OFF)
}

/** Giá trị đang chọn của ô "Đang học tới". */
export const positionOf = (p: PlanConfig, slot: Slot) => {
  const i = Math.min(p.cursor[slot], ITEMS[slot].length - 1)
  return slot === 'r' ? String(i) : slot === 'en' ? String(Math.floor(i / DAYS.length) + 1) : ITEMS[slot][i].id
}

export const minutesText = (m: number) => (m < 60 ? `${m} phút` : `${Math.floor(m / 60)} tiếng${m % 60 ? ` ${m % 60} phút` : ''}`)
