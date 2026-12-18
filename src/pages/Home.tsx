import { Link } from "react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Card, PillLink, Bar, Label, ArrowDot, LANG_COLOR } from "../components/ui";
import { LogoFace } from "../components/Mascot";
import Heatmap from "../components/Heatmap";
import { LEVELS } from "../data/ja";
import { studyItems } from "../lib/items";
import { useCardMap, stats, getLevel } from "../lib/progress";
import { db } from "../lib/db";

export default function Home() {
  const cards = useCardMap();
  const level = getLevel();
  const sentenceCount = useLiveQuery(() => db.sentences.count(), []) ?? 0;
  const recent = useLiveQuery(() => db.sentences.orderBy("createdAt").reverse().limit(3).toArray(), []) ?? [];
  const per = LEVELS.map((l) => {
    const v = stats(studyItems(l, "vocab"), cards);
    const k = stats(studyItems(l, "kanji"), cards);
    return { l, v, k, due: v.due + k.due };
  });
  const due = per.reduce((s, p) => s + p.due, 0);

  return (
    <>
      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[999_1_560px] flex-wrap items-center justify-between gap-6 px-8 py-7 sm:px-9 sm:py-8">
          <div className="min-w-0 flex-1">
            <Label>Hôm nay</Label>
            <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-[40px]">Chào bạn, học một chút nhé.</h1>
            <p className="mt-3 text-base leading-relaxed text-muted">
              {due > 0 ? <>Bạn có <b className="text-ink">{due} thẻ</b> đến hạn ôn.</> : "Không có thẻ nào đến hạn. Học thêm từ mới nhé."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <PillLink to={`/ja/${level}/vocab`}>{due > 0 ? "Ôn thẻ đến hạn" : "Học từ vựng"}</PillLink>
            </div>
          </div>
          <span className="hidden sm:block"><LogoFace size={120} /></span>
        </Card>
        <Card className="flex-[1_1_300px] px-7 py-6">
          <Label>Hoạt động 12 tuần</Label>
          <div className="mt-4 overflow-x-auto"><Heatmap /></div>
          <p className="mt-4 text-[13px] text-muted">{sentenceCount} câu bạn đã tự đặt</p>
        </Card>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-5">
        {per.map(({ l, v, k }) => (
          <Link key={l} to="/ja" onClick={() => localStorage.setItem("eika.ja.level", l)}
            className="card flex flex-col gap-4 px-7 py-6 transition-transform hover:-translate-y-0.5">
            <div className="flex items-center justify-between">
              <div>
                <Label>Tiếng Nhật</Label>
                <div className="mt-1 text-xl font-extrabold">{l}</div>
              </div>
              <ArrowDot small />
            </div>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex justify-between font-bold"><span>Từ vựng</span><span className="text-muted">{v.learned}/{v.total}</span></div>
              <Bar value={v.learned / v.total} color={LANG_COLOR.ja} label={`Từ vựng ${l}`} />
              <div className="mt-1 flex justify-between font-bold"><span>Kanji</span><span className="text-muted">{k.learned}/{k.total}</span></div>
              <Bar value={k.learned / k.total} color={LANG_COLOR.ja} label={`Kanji ${l}`} />
            </div>
          </Link>
        ))}
        <Card className="px-7 py-6">
          <Label>Câu gần đây</Label>
          {recent.length ? (
            <ul className="mt-3 flex flex-col">
              {recent.map((s) => <li key={s.id} className="font-jp border-b border-[#ECE6DF] py-2 last:border-0">{s.text}</li>)}
            </ul>
          ) : <p className="mt-3 text-sm text-muted">Chưa có câu nào. Vào Từ vựng → Đặt câu để viết câu đầu tiên.</p>}
        </Card>
      </div>
    </>
  );
}
