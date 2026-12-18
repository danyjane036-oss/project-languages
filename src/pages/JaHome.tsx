import { useState } from "react";
import { Link } from "react-router";
import { Card, Label, ArrowDot, Bar, LANG_COLOR } from "../components/ui";
import { JA, LEVELS, type Level } from "../data/ja";
import { studyItems } from "../lib/items";
import { useCardMap, stats, getLevel, setLevel } from "../lib/progress";

const SECTIONS = [
  { key: "vocab", name: "Từ vựng", desc: "Thẻ học, điền vào câu, tự đặt câu", color: "#FFE59A" },
  { key: "kanji", name: "Kanji", desc: "Học như từ vựng, kèm âm Hán Việt", color: "#FFB5C1" },
  { key: "grammar", name: "Ngữ pháp", desc: "Lưu cấu trúc và cách dùng", color: "#B7E1D1" },
  { key: "reading", name: "Bài đọc", desc: "Bài ngắn, có bản dịch", color: "#A9D3FF" },
] as const;

export default function JaHome() {
  const [level, setLv] = useState<Level>(getLevel());
  const cards = useCardMap();
  const pick = (l: Level) => { setLv(l); setLevel(l); };
  const d = JA[level];
  const v = stats(studyItems(level, "vocab"), cards);
  const k = stats(studyItems(level, "kanji"), cards);
  const counts: Record<string, string> = {
    vocab: `${v.learned}/${v.total} từ`, kanji: `${k.learned}/${k.total} chữ`,
    grammar: `${d.grammar.length} mẫu`, reading: `${d.reading.length} bài`,
  };

  return (
    <>
      <Card className="px-8 py-7 sm:px-9 sm:py-8">
        <Label>Tiếng Nhật</Label>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-[40px]">Chọn cấp độ</h1>
        <div role="tablist" aria-label="Cấp độ" className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3">
          {LEVELS.map((l) => {
            const on = l === level;
            const s = stats([...studyItems(l, "vocab"), ...studyItems(l, "kanji")], cards);
            return (
              <button key={l} type="button" role="tab" aria-selected={on} onClick={() => pick(l)}
                className={`rounded-[20px] border-2 px-5 py-4 text-left ${on ? "border-ink bg-white" : "border-transparent bg-sand hover:border-line"}`}>
                <div className="text-2xl font-extrabold">{l}</div>
                <div className="mt-1 text-[13px] text-muted">Đã học {s.learned}/{s.total}</div>
                <div className="mt-2"><Bar value={s.learned / s.total} color={LANG_COLOR.ja} label={`Tiến độ ${l}`} /></div>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {SECTIONS.map((s) => (
          <Link key={s.key} to={`/ja/${level}/${s.key}`} className="card flex flex-col gap-3 px-6 py-6 transition-transform hover:-translate-y-0.5">
            <span className="h-3 w-12 rounded-full" style={{ background: s.color }} />
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xl font-extrabold">{s.name}</div>
                <div className="mt-1 text-[13px] text-muted">{s.desc}</div>
              </div>
              <ArrowDot small />
            </div>
            <div className="text-sm font-bold">{counts[s.key]}</div>
          </Link>
        ))}
      </div>
    </>
  );
}
