/**
 * Đồng bộ dữ liệu học (IndexedDB "eika") với Supabase để dùng chung giữa laptop, tablet, điện thoại.
 *
 * - Mỗi hàng của mỗi bảng Dexie = một hàng trong bảng public.sync_rows (user_id, tbl, rid, data, deleted, updated_at).
 * - Bảng có khóa tự đặt (cards, lessons, edits, settings, purchases, clips, finds): rid = khóa.
 * - Bảng khóa tự tăng (activity, writing, videos, photos, recordings): id mỗi máy một khác, nên mỗi hàng có thêm trường `sid`
 *   (uuid, không cần index) làm rid. Ảnh và ghi âm lưu ở Storage bucket "photos/<user>/<sid>".
 * - Mọi thay đổi trên máy được ghi vào "hộp thư đi" (database riêng "eika-sync") nhờ hook của Dexie,
 *   rồi đẩy lên; sau đó kéo về các hàng mới hơn mốc lần trước. Thay đổi chưa đẩy được ưu tiên hơn bản trên mạng.
 * - Lần đầu đăng nhập trên một máy: lấy toàn bộ dữ liệu trên mạng, gộp với dữ liệu sẵn có
 *   (thẻ ôn giữ bản ôn gần nhất), rồi đẩy phần máy này có mà trên mạng chưa có.
 */
import Dexie, { type EntityTable, type Table, type Transaction } from 'dexie'
import type { Session } from '@supabase/supabase-js'
import { db } from './db'
import { supabase } from './supabase'

const KEYED = ['cards', 'lessons', 'edits', 'settings', 'purchases', 'clips', 'finds'] as const
const AUTO = ['activity', 'writing', 'videos', 'photos', 'recordings'] as const
const ALL: readonly string[] = [...KEYED, ...AUTO]
/** Bảng có trường `blob`: phần tệp để ở Storage, không để trong sync_rows. */
const hasBlob = (t: string) => t === 'photos' || t === 'recordings'
/** Tăng khi thêm bảng đồng bộ mới: máy từng chạy bản cũ đã bỏ qua các hàng của bảng đó nên phải kéo lại. */
const NEW_TABLES: Record<number, string[]> = { 2: ['recordings'], 3: ['clips', 'finds'] }
const SCHEMA = 3
const isAuto = (t: string) => (AUTO as readonly string[]).includes(t)

interface OutboxItem {
  key: string // "<tbl>|<rid>"
  tbl: string
  rid: string
  at: number
}
interface Meta {
  k: string
  v: unknown
}

const sdb = new Dexie('eika-sync') as Dexie & {
  outbox: EntityTable<OutboxItem, 'key'>
  meta: EntityTable<Meta, 'k'>
}
sdb.version(1).stores({ outbox: 'key, at', meta: 'k' })

const getMeta = async <T>(k: string) => (await sdb.meta.get(k))?.v as T | undefined
const setMeta = (k: string, v: unknown) => sdb.meta.put({ k, v })

type Row = Record<string, unknown> & { id?: unknown; sid?: string }
const uuid = () => crypto.randomUUID()

// ---------- trạng thái cho giao diện ----------
export interface SyncState {
  email: string | null
  status: 'off' | 'idle' | 'syncing' | 'error'
  lastSync: number | null
  error: string | null
  pending: number
}
let state: SyncState = { email: null, status: 'off', lastSync: null, error: null, pending: 0 }
const listeners = new Set<() => void>()
function setState(p: Partial<SyncState>) {
  state = { ...state, ...p }
  listeners.forEach((l) => l())
}
export const syncStore = {
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
  get: () => state,
}

// ---------- ghi nhận thay đổi trên máy ----------
const REMOTE = '__eikaRemote'
const isRemote = (t: Transaction | undefined) => !!(t as unknown as Record<string, unknown> | undefined)?.[REMOTE]

let scheduleTimer: ReturnType<typeof setTimeout> | undefined
function markDirty(tbl: string, rid: string) {
  Dexie.ignoreTransaction(() =>
    sdb.outbox.put({ key: `${tbl}|${rid}`, tbl, rid, at: Date.now() }).then(() => {
      refreshPending()
      clearTimeout(scheduleTimer)
      scheduleTimer = setTimeout(() => void syncNow(), 2000)
    }),
  )
}

function installHooks() {
  for (const name of ALL) {
    const t = db.table(name)
    const auto = isAuto(name)
    t.hook('creating', function (_pk, obj: Row, trans) {
      if (auto && !obj.sid) obj.sid = uuid()
      if (isRemote(trans)) return
      const sid = obj.sid
      this.onsuccess = (key) => markDirty(name, auto ? sid! : String(key))
    })
    t.hook('updating', function (modsIn, pk, obj: Row, trans) {
      const mods = modsIn as Record<string, unknown>
      const extra = auto && !obj.sid && !mods.sid ? { sid: uuid() } : undefined
      if (!isRemote(trans)) {
        const rid = auto ? (extra?.sid ?? obj.sid ?? (mods.sid as string)) : String(pk)
        this.onsuccess = () => markDirty(name, rid)
      }
      return extra
    })
    t.hook('deleting', function (pk, obj: Row, trans) {
      if (isRemote(trans)) return
      if (auto && !obj.sid) return // chưa từng đồng bộ
      const rid = auto ? obj.sid! : String(pk)
      this.onsuccess = () => markDirty(name, rid)
    })
  }
}

async function refreshPending() {
  setState({ pending: await sdb.outbox.count() })
}

/** Chạy một transaction ghi dữ liệu từ mạng: hook sẽ không coi đó là thay đổi cần đẩy lên. */
function remoteTx(fn: () => Promise<void>) {
  return db.transaction('rw', ALL, async (tx) => {
    ;(tx as unknown as Record<string, unknown>)[REMOTE] = true
    await fn()
  })
}

async function sidMap(name: string): Promise<Map<string, number>> {
  const m = new Map<string, number>()
  await db.table(name).each((r: Row) => r.sid && m.set(r.sid, r.id as number))
  return m
}

async function findLocal(tbl: string, rid: string): Promise<Row | undefined> {
  const t = db.table(tbl) as Table<Row>
  if (!isAuto(tbl)) return t.get(rid)
  return t.filter((r) => r.sid === rid).first()
}

// ---------- đẩy lên ----------
async function push(uid: string) {
  const items = await sdb.outbox.toArray()
  for (let i = 0; i < items.length; i += 200) {
    const chunk = items.slice(i, i + 200)
    const rows = []
    for (const it of chunk) {
      const local = await findLocal(it.tbl, it.rid)
      if (!local) {
        rows.push({ tbl: it.tbl, rid: it.rid, data: null, deleted: true })
        if (hasBlob(it.tbl)) await supabase.storage.from('photos').remove([`${uid}/${it.rid}`])
        continue
      }
      const data: Row = { ...local }
      if (isAuto(it.tbl)) delete data.id
      if (hasBlob(it.tbl)) {
        const blob = data.blob as Blob
        delete data.blob
        const up = await supabase.storage
          .from('photos')
          .upload(`${uid}/${it.rid}`, blob, { upsert: true, contentType: blob.type || 'image/jpeg' })
        if (up.error) throw up.error
      }
      rows.push({ tbl: it.tbl, rid: it.rid, data, deleted: false })
    }
    const { error } = await supabase.from('sync_rows').upsert(rows, { onConflict: 'user_id,tbl,rid' })
    if (error) throw error
    // chỉ xóa mục chưa bị thay đổi thêm trong lúc đang đẩy
    await sdb.transaction('rw', sdb.outbox, async () => {
      for (const it of chunk) {
        const cur = await sdb.outbox.get(it.key)
        if (cur && cur.at === it.at) await sdb.outbox.delete(it.key)
      }
    })
  }
}

// ---------- kéo về ----------
interface RemoteRow {
  tbl: string
  rid: string
  data: Row | null
  deleted: boolean
  updated_at: string
}

async function fetchSince(since: string | null, tables?: string[]): Promise<RemoteRow[]> {
  const out: RemoteRow[] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    let q = supabase.from('sync_rows').select('tbl,rid,data,deleted,updated_at').order('updated_at').order('tbl').order('rid')
    if (since) q = q.gt('updated_at', since)
    if (tables) q = q.in('tbl', tables)
    const { data, error } = await q.range(from, from + PAGE - 1)
    if (error) throw error
    out.push(...(data as RemoteRow[]))
    if (!data || data.length < PAGE) break
  }
  return out
}

async function apply(uid: string, rows: RemoteRow[], initial: boolean) {
  const skip = new Set((await sdb.outbox.toArray()).map((o) => o.key))
  rows = rows.filter((r) => ALL.includes(r.tbl) && !skip.has(`${r.tbl}|${r.rid}`))
  // tải ảnh, ghi âm trước (không được gọi mạng bên trong transaction)
  const blobs = new Map<string, Blob>()
  for (const r of rows) {
    if (!hasBlob(r.tbl) || r.deleted) continue
    const { data, error } = await supabase.storage.from('photos').download(`${uid}/${r.rid}`)
    if (error) throw error
    blobs.set(r.rid, data)
  }
  const keepLocal: { tbl: string; rid: string }[] = []
  await remoteTx(async () => {
    const maps = new Map<string, Map<string, number>>()
    for (const name of AUTO) maps.set(name, await sidMap(name))
    for (const r of rows) {
      const t = db.table(r.tbl) as Table<Row>
      if (!isAuto(r.tbl)) {
        if (r.deleted) {
          await t.delete(r.rid)
          continue
        }
        if (initial && r.tbl === 'cards') {
          const local = await t.get(r.rid)
          if (local && Number(local.lastReviewed ?? 0) > Number(r.data!.lastReviewed ?? 0)) {
            keepLocal.push(r)
            continue
          }
        }
        if (initial && r.tbl === 'lessons') {
          // cờ "đã xong" của hai máy được gộp lại
          const local = await t.get(r.rid)
          if (local) {
            const merged: Row = { ...r.data! }
            for (const f of ['grammarDone', 'writingDone', 'mapDone', 'dayDone', 'readingDone', 'listeningDone']) merged[f] = !!(local[f] || r.data![f])
            if (['grammarDone', 'writingDone', 'mapDone', 'dayDone', 'readingDone', 'listeningDone'].some((f) => merged[f] !== !!r.data![f])) keepLocal.push(r)
            await t.put(merged)
            continue
          }
        }
        await t.put(r.data!)
        continue
      }
      const m = maps.get(r.tbl)!
      const localId = m.get(r.rid)
      if (r.deleted) {
        if (localId != null) await t.delete(localId)
        continue
      }
      const obj: Row = { ...r.data!, sid: r.rid }
      if (hasBlob(r.tbl)) obj.blob = blobs.get(r.rid)
      if (localId != null) await t.put({ ...obj, id: localId })
      else m.set(r.rid, (await t.add(obj)) as number)
    }
  })
  for (const k of keepLocal) markDirty(k.tbl, k.rid)
}

/** Lần đầu trên máy này: gán sid cho hàng cũ, gộp dữ liệu hai bên. */
async function initialSync(uid: string) {
  await sdb.outbox.clear()
  await remoteTx(async () => {
    for (const name of AUTO) await db.table(name).toCollection().modify((r: Row) => void (r.sid ??= uuid()))
  })
  const remote = await fetchSince(null)
  await apply(uid, remote, true)
  const have = new Set(remote.map((r) => `${r.tbl}|${r.rid}`))
  const now = Date.now()
  const add: OutboxItem[] = []
  for (const name of ALL) {
    await db.table(name).each((r: Row) => {
      const rid = isAuto(name) ? r.sid! : String(name === 'settings' ? r.key : r.id)
      if (!have.has(`${name}|${rid}`)) add.push({ key: `${name}|${rid}`, tbl: name, rid, at: now })
    })
  }
  await sdb.outbox.bulkPut(add)
  await push(uid)
  return remote.reduce<string | null>((m, r) => (!m || r.updated_at > m ? r.updated_at : m), null)
}

// ---------- vòng đồng bộ ----------
let running: Promise<void> | null = null
let again = false

export function syncNow(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    try {
      do {
        again = false
        await syncOnce()
      } while (again)
    } finally {
      running = null
    }
  })()
  return running
}

async function syncOnce() {
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user.id
  if (!uid) return
  if (!navigator.onLine) return
  setState({ status: 'syncing', error: null })
  try {
    if ((await getMeta<string>('user')) !== uid) {
      const cursor = await initialSync(uid)
      await setMeta('cursor', cursor)
      await setMeta('user', uid)
      await setMeta('schema', SCHEMA)
    } else {
      await push(uid)
      const cursor = (await getMeta<string>('cursor')) ?? null
      // lùi 2 phút để không bỏ sót hàng ghi gần cùng lúc từ máy khác (áp lại không sao)
      const since = cursor ? new Date(new Date(cursor).getTime() - 120_000).toISOString() : null
      const rows = await fetchSince(since)
      const schema = (await getMeta<number>('schema')) ?? 1
      if (schema < SCHEMA) {
        const missed = Object.entries(NEW_TABLES).flatMap(([v, tables]) => (Number(v) > schema ? tables : []))
        await apply(uid, await fetchSince(null, missed), false)
        await setMeta('schema', SCHEMA)
      }
      await apply(uid, rows, false)
      const max = rows.reduce<string | null>((m, r) => (!m || r.updated_at > m ? r.updated_at : m), cursor)
      await setMeta('cursor', max)
    }
    const at = Date.now()
    await setMeta('lastSync', at)
    setState({ status: 'idle', lastSync: at })
  } catch (e) {
    setState({ status: 'error', error: (e as Error).message ?? String(e) })
  } finally {
    refreshPending()
  }
}

function onSession(s: Session | null) {
  setState({ email: s?.user.email ?? null, status: s ? state.status === 'off' ? 'idle' : state.status : 'off' })
  if (s) void syncNow()
}

let started = false
export function startSync() {
  if (started) return
  started = true
  installHooks()
  void getMeta<number>('lastSync').then((t) => t && setState({ lastSync: t }))
  refreshPending()
  supabase.auth.onAuthStateChange((event, s) => {
    if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'SIGNED_OUT') setTimeout(() => onSession(s), 0)
  })
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void syncNow())
  window.addEventListener('online', () => void syncNow())
  setInterval(() => document.visibilityState === 'visible' && void syncNow(), 60_000)
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

export async function signOut() {
  await supabase.auth.signOut()
}
