import Dexie, { type EntityTable } from 'dexie'

export type Lang = 'ja' | 'en' | 'zh'

/** Thẻ ôn tập (lặp lại ngắt quãng). id: "v:<vocabId>" | "k:<kanji>" | "w:<exerciseId>" | "f:<id từ bên ngoài>" | "g:<id mẫu ngữ pháp>" */
export interface Card {
  id: string
  lang: Lang
  kind: 'vocab' | 'kanji' | 'writing' | 'grammar'
  state: 'new' | 'learning' | 'review'
  due: number
  interval: number // ngày
  ease: number
  reps: number
  lapses: number
  lastReviewed: number
  starred?: boolean
}

/** Mỗi lần học được ghi lại để tính chuỗi ngày, điểm và nhật ký năm. */
export interface Activity {
  id?: number
  date: string // YYYY-MM-DD (giờ máy)
  lang: Lang
  kind: 'review' | 'learn' | 'writing' | 'listening' | 'photo' | 'lesson'
  amount: number
  points: number
  at: number
}

export interface Photo {
  id?: number
  kanji: string
  blob: Blob
  createdAt: number
}

export interface WritingAttempt {
  id?: number
  exerciseId: string
  answer: string
  grade: 'ok' | 'mid' | 'bad'
  at: number
}

export interface Video {
  id?: number
  videoId: string
  url: string
  title: string
  channel: string
  level: string
  status: 'new' | 'watching' | 'done'
  notes: string
  words: { word: string; reading: string; meaning: string }[]
  listens: number
  addedAt: number
}

export interface LessonFlag {
  id: string // "ja:N4:21"
  grammarDone?: boolean
  writingDone?: boolean
  readingDone?: boolean // đọc hiểu đoạn (HSK 4)
  listeningDone?: boolean // nghe đoạn (HSK 4)
  dayDone?: boolean // một ngày học tiếng Anh đã xong (id "en:w1:d0", d0 = thứ hai)
  planItem?: string // việc đã đánh dấu xong ở trang chủ (id "plan:<ngày>:<mục>", xem src/lib/plan.ts), ví dụ "N3:6"
  mapDone?: boolean // khu trên bản đồ học từ (id "map:ja:<thành phố>:<khu>") đã nhập vai xong
}

/** Sửa từ vựng của riêng bạn (ghi đè dữ liệu gốc từ file). */
export interface WordEdit {
  id: string
  word?: string
  reading?: string
  meaning?: string
  group?: string
}

/** Món đã mua ở cửa hàng (mỗi món một lần). id = id của món trong src/lib/shop.ts. */
export interface Purchase {
  id: string
  price: number
  at: number
}

/** Bản ghi âm bài nói tiếng Anh. key: "w1:before", "w1:take2"… (mỗi key giữ một bản mới nhất). */
export interface Recording {
  id?: number
  key: string
  blob: Blob
  seconds: number
  createdAt: number
}

/** Link tài liệu hoặc ghi chú tự thêm ở trang mỗi ngoại ngữ (src/components/Corner.tsx). id là uuid nên dùng chung giữa các máy. */
export interface Clip {
  id: string
  lang: Lang
  kind: 'link' | 'note'
  title: string
  text: string
  url?: string // chỉ có ở link
  pinned?: boolean
  at: number
}

/** Từ hoặc câu gặp ở bên ngoài, tự ghi ở trang từ vựng (src/components/Finds.tsx). Thẻ ôn: "f:<id>". */
export interface Find {
  id: string
  lang: Lang
  kind: 'word' | 'sentence'
  text: string
  reading: string
  meaning: string
  source: string
  at: number
}

export interface Setting {
  key: string
  value: unknown
}

export const db = new Dexie('eika') as Dexie & {
  cards: EntityTable<Card, 'id'>
  activity: EntityTable<Activity, 'id'>
  photos: EntityTable<Photo, 'id'>
  writing: EntityTable<WritingAttempt, 'id'>
  videos: EntityTable<Video, 'id'>
  lessons: EntityTable<LessonFlag, 'id'>
  edits: EntityTable<WordEdit, 'id'>
  settings: EntityTable<Setting, 'key'>
  purchases: EntityTable<Purchase, 'id'>
  recordings: EntityTable<Recording, 'id'>
  clips: EntityTable<Clip, 'id'>
  finds: EntityTable<Find, 'id'>
}

db.version(1).stores({
  cards: 'id, lang, kind, state, due',
  activity: '++id, date, lang, kind',
  photos: '++id, kanji, createdAt',
  writing: '++id, exerciseId, at',
  videos: '++id, videoId, channel, addedAt',
  lessons: 'id',
  edits: 'id',
  settings: 'key',
})
db.version(2).stores({ purchases: 'id, at' })
db.version(3).stores({ recordings: '++id, key, createdAt' })
db.version(4).stores({ clips: 'id, lang', finds: 'id, lang' })

export function todayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export async function logActivity(lang: Lang, kind: Activity['kind'], amount: number, points: number) {
  await db.activity.add({ date: todayKey(), lang, kind, amount, points, at: Date.now() })
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const s = await db.settings.get(key)
  return (s?.value as T) ?? fallback
}

export async function setSetting(key: string, value: unknown) {
  await db.settings.put({ key, value })
}
