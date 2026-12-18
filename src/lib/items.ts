import { JA, type Level } from "../data/ja";

// Từ vựng và kanji dùng chung một dạng để học
export interface StudyItem {
  id: string;
  kind: "vocab" | "kanji";
  level: Level;
  front: string; // chữ hiển thị
  reading: string; // cách đọc (kanji: On · Kun)
  hv?: string; // âm Hán Việt (kanji)
  meaning: string;
  ex: string;
  exVi: string;
  speakText: string;
}

export function studyItems(level: Level, kind: "vocab" | "kanji"): StudyItem[] {
  const d = JA[level];
  if (kind === "vocab") {
    return d.vocab.map((v) => ({ id: v.id, kind, level, front: v.word, reading: v.reading, meaning: v.meaning, ex: v.ex, exVi: v.exVi, speakText: v.word }));
  }
  return d.kanji.map((k) => ({
    id: k.id, kind, level, front: k.char,
    reading: [k.on && `On: ${k.on}`, k.kun && `Kun: ${k.kun}`].filter(Boolean).join(" · "),
    hv: k.hv, meaning: k.meaning, ex: k.ex, exVi: k.exVi, speakText: k.ex,
  }));
}

export function findKanji(char: string) {
  for (const level of ["N5", "N4"] as Level[]) {
    const k = JA[level].kanji.find((x) => x.char === char);
    if (k) return { level, k, item: studyItems(level, "kanji").find((i) => i.id === k.id)! };
  }
  return undefined;
}

// Câu có dùng từ không? Chấp nhận dạng đã chia (bỏ đuôi kana: 食べる → 食べ).
export function usesWord(text: string, it: StudyItem) {
  const cands = [it.front, it.kind === "vocab" ? it.reading : ""].filter(Boolean);
  return cands.some((c) => text.includes(c) || (c.length > 1 && /[\u3040-\u309f]$/.test(c) && text.includes(c.slice(0, -1))));
}

export const shuffle = <T,>(a: T[]) => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};
