export type Level = "N5" | "N4";

export interface Vocab { id: string; word: string; reading: string; meaning: string; ex: string; exVi: string }
export interface Kanji { id: string; char: string; on: string; kun: string; hv: string; meaning: string; ex: string; exVi: string }
export interface Grammar { id: string; pattern: string; structure: string; usage: string; ex: string; exVi: string }
export interface Reading { id: string; title: string; jp: string; vi: string }

export interface LevelData { level: Level; vocab: Vocab[]; kanji: Kanji[]; grammar: Grammar[]; reading: Reading[] }
