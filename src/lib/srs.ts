import type { CardState } from "./db";

// Ôn tập ngắt quãng kiểu SM-2 rút gọn.
export type Grade = 1 | 2 | 3 | 4;
export const GRADES: { g: Grade; label: string; color: string }[] = [
  { g: 1, label: "Quên", color: "#FFB5C1" },
  { g: 2, label: "Khó", color: "#F2EDE7" },
  { g: 3, label: "Nhớ", color: "#B7E1D1" },
  { g: 4, label: "Dễ", color: "#A9D3FF" },
];

const DAY = 86_400_000;
const MIN = 60_000;

export function nextState(id: string, prev: CardState | undefined, g: Grade, now = Date.now()): CardState {
  const ease0 = prev?.ease ?? 2.5;
  const iv0 = prev?.interval ?? 0;
  const reps = prev?.reps ?? 0;
  let interval: number, ease = ease0, due: number;
  if (g === 1) {
    interval = 0; ease = Math.max(1.3, ease0 - 0.2); due = now + 10 * MIN;
  } else if (g === 2) {
    interval = Math.max(1, Math.round(iv0 * 1.2)); ease = Math.max(1.3, ease0 - 0.15); due = now + interval * DAY;
  } else if (g === 3) {
    interval = iv0 === 0 ? 1 : iv0 < 3 ? 3 : Math.round(iv0 * ease0); due = now + interval * DAY;
  } else {
    interval = iv0 === 0 ? 4 : Math.round(iv0 * ease0 * 1.3); ease = ease0 + 0.15; due = now + interval * DAY;
  }
  return { id, due, interval, ease, reps: g === 1 ? 0 : reps + 1, lastGrade: g, updatedAt: now };
}

export function whenText(ms: number, now = Date.now()) {
  const d = ms - now;
  if (d < 60 * MIN) return `${Math.max(1, Math.round(d / MIN))} phút`;
  const days = Math.round(d / DAY);
  if (days < 30) return `${days} ngày`;
  return `${Math.round(days / 30)} tháng`;
}

// Đã học = đã ôn ít nhất một lần và lần cuối không chọn "Quên"
export const isLearned = (c?: CardState) => !!c && c.reps > 0;
