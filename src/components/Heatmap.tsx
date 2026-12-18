import { useLiveQuery } from "dexie-react-hooks";
import { db, today } from "../lib/db";

// Lịch hoạt động 12 tuần gần nhất
export default function Heatmap() {
  const rows = useLiveQuery(() => db.activity.toArray(), []) ?? [];
  const map = new Map(rows.map((r) => [r.day, r.count]));
  const days: { day: string; n: number }[] = [];
  const start = new Date();
  start.setDate(start.getDate() - (7 * 12 - 1) - ((start.getDay() + 6) % 7) + 6);
  for (let i = 0; i < 7 * 12; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = today(d);
    days.push({ day: k, n: map.get(k) ?? 0 });
  }
  const tone = (n: number) => (n === 0 ? "#F2EDE7" : n < 5 ? "#FFD9DF" : n < 15 ? "#FFB5C1" : "#F08A9C");
  return (
    <div className="grid grid-flow-col grid-rows-7 gap-1" aria-label="Lịch hoạt động 12 tuần">
      {days.map((d) => (
        <span key={d.day} title={`${d.day}: ${d.n} lượt`} className="h-3.5 w-3.5 rounded-full" style={{ background: tone(d.n) }} />
      ))}
    </div>
  );
}
