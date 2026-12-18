/**
 * Ngày 18/12/2026 có một bản viết lại tạm thời của web dùng chung tên database "eika"
 * nhưng khác cấu trúc bảng (có bảng sentences, grammarNotes, podcasts; không có writing).
 * Nếu trình duyệt còn database đó, Dexie không mở đúng được, nên xóa nó trước khi chạy app.
 * Database đúng của Eika luôn có bảng "writing" nên không bị đụng tới.
 */
export async function dropLegacyDb(): Promise<void> {
  if (!('indexedDB' in window)) return
  const names = await indexedDB.databases?.().catch(() => undefined)
  if (names && !names.some((d) => d.name === 'eika')) return
  const stores = await new Promise<string[] | null>((resolve) => {
    const req = indexedDB.open('eika')
    req.onsuccess = () => {
      const list = [...req.result.objectStoreNames]
      req.result.close()
      resolve(list)
    }
    req.onerror = () => resolve(null)
    // Chưa có database: hủy việc tạo mới để Dexie tự tạo đúng cấu trúc
    req.onupgradeneeded = () => req.transaction?.abort()
  })
  if (!stores || stores.includes('writing') || !stores.includes('sentences')) return
  await new Promise<void>((resolve) => {
    const del = indexedDB.deleteDatabase('eika')
    del.onsuccess = del.onerror = del.onblocked = () => resolve()
  })
}
