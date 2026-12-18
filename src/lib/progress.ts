import { useLiveQuery } from "dexie-react-hooks";
import { db, type CardState } from "./db";
import type { StudyItem } from "./items";
import { isLearned } from "./srs";

export function useCardMap() {
  const rows = useLiveQuery(() => db.cards.toArray(), []);
  return new Map<string, CardState>((rows ?? []).map((c) => [c.id, c]));
}

export function stats(items: StudyItem[], cards: Map<string, CardState>, now = Date.now()) {
  let learned = 0, due = 0;
  for (const it of items) {
    const c = cards.get(it.id);
    if (isLearned(c)) learned++;
    if (c && c.due <= now) due++;
  }
  const fresh = items.filter((it) => !cards.has(it.id)).length;
  return { total: items.length, learned, due, fresh };
}

// Cấp độ đang chọn (chỉ là tiện ích hiển thị)
const KEY = "eika.ja.level";
export const getLevel = () => (localStorage.getItem(KEY) === "N4" ? "N4" : "N5");
export const setLevel = (l: string) => { try { localStorage.setItem(KEY, l); } catch { /* bỏ qua */ } };
