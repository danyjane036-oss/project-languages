import Dexie, { type EntityTable } from "dexie";

// Trạng thái ôn tập của một từ/chữ. id trùng id trong src/data (KHÔNG đổi).
export interface CardState {
  id: string;
  due: number; // thời điểm ôn tiếp (ms)
  interval: number; // số ngày
  ease: number;
  reps: number;
  lastGrade: number; // 1 Quên · 2 Khó · 3 Nhớ · 4 Dễ
  updatedAt: number;
}

export type SentenceGrade = "right" | "close" | "wrong";
export interface Sentence {
  id?: number;
  itemId: string; // id từ/chữ
  text: string;
  grade?: SentenceGrade;
  createdAt: number;
}

export interface GrammarNote {
  id?: number;
  level: string;
  pattern: string;
  structure: string;
  usage: string;
  ex: string;
  exVi: string;
  createdAt: number;
}

export interface Podcast {
  id?: number;
  title: string;
  url: string;
  note: string;
  createdAt: number;
}

export interface Activity {
  day: string; // YYYY-MM-DD theo giờ máy
  count: number;
}

export const db = new Dexie("eika") as Dexie & {
  cards: EntityTable<CardState, "id">;
  sentences: EntityTable<Sentence, "id">;
  grammarNotes: EntityTable<GrammarNote, "id">;
  podcasts: EntityTable<Podcast, "id">;
  activity: EntityTable<Activity, "day">;
};

db.version(1).stores({
  cards: "id, due",
  sentences: "++id, itemId, createdAt",
  grammarNotes: "++id, level",
  podcasts: "++id, createdAt",
  activity: "day",
});

export function today(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export async function logActivity() {
  const day = today();
  const row = await db.activity.get(day);
  await db.activity.put({ day, count: (row?.count ?? 0) + 1 });
}

// Sao lưu / khôi phục toàn bộ dữ liệu
const TABLES = ["cards", "sentences", "grammarNotes", "podcasts", "activity"] as const;

export async function exportAll() {
  const out: Record<string, unknown[]> = {};
  for (const t of TABLES) out[t] = await db.table(t).toArray();
  return { app: "eika", version: 1, exportedAt: new Date().toISOString(), data: out };
}

export async function importAll(json: unknown) {
  const j = json as { app?: string; data?: Record<string, unknown[]> };
  if (j?.app !== "eika" || !j.data) throw new Error("File không phải bản sao lưu của Eika.");
  await db.transaction("rw", TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      await db.table(t).clear();
      if (Array.isArray(j.data![t])) await db.table(t).bulkPut(j.data![t]);
    }
  });
}
