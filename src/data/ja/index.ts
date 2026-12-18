import n5 from "./n5";
import n4 from "./n4";
import type { Level, LevelData } from "./types";

export const LEVELS: Level[] = ["N5", "N4"];
export const JA: Record<Level, LevelData> = { N5: n5, N4: n4 };
export const isLevel = (s: string | undefined): s is Level => s === "N5" || s === "N4";
export type { Level, LevelData, Vocab, Kanji, Grammar, Reading } from "./types";
