import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Card, type Clip, type Find, type Lang } from './db'

/* ───────── Link và ghi chú ở mỗi trang ngoại ngữ ───────── */

/** Mục đã ghim lên đầu, còn lại mới nhất trước. */
export function useClips(lang: Lang, kind: Clip['kind']) {
  return useLiveQuery(async () => {
    const list = await db.clips.where('lang').equals(lang).toArray()
    return list.filter((c) => c.kind === kind).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at - a.at)
  }, [lang, kind])
}

export const hostOf = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, '').split(/[/?#]/)[0]

/** Địa chỉ http(s) đầy đủ, hoặc null nếu không phải link. Gõ thiếu https:// thì tự thêm. */
export function cleanUrl(raw: string): string | null {
  const s = raw.trim()
  if (!s || /\s/.test(s)) return null
  try {
    const u = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(s) ? s : `https://${s}`)
    return /^https?:$/.test(u.protocol) && /[^.]\.[^.]/.test(u.hostname) ? u.href : null
  } catch {
    return null
  }
}

/* ───────── Từ và câu gặp ở bên ngoài ───────── */

/** Thẻ ôn của một từ/câu bên ngoài có id "f:<id>". */
export const findCardId = (f: Pick<Find, 'id'>) => `f:${f.id}`

export const listFinds = async (lang: Lang) => (await db.finds.where('lang').equals(lang).toArray()).sort((a, b) => b.at - a.at)

export const useFinds = (lang: Lang) => useLiveQuery(() => listFinds(lang), [lang])

/** Xóa kèm thẻ ôn, để số thẻ đến hạn không đếm thẻ đã mất. Trả về thẻ để có thể hoàn tác. */
export function deleteFind(f: Find): Promise<Card | undefined> {
  return db.transaction('rw', db.finds, db.cards, async () => {
    const card = await db.cards.get(findCardId(f))
    await db.finds.delete(f.id)
    await db.cards.delete(findCardId(f))
    return card
  })
}

export function restoreFind(f: Find, card?: Card) {
  return db.transaction('rw', db.finds, db.cards, async () => {
    await db.finds.put(f)
    if (card) await db.cards.put(card)
  })
}
