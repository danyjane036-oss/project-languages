import { useParams } from "react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { findKanji } from "../lib/items";
import { db } from "../lib/db";
import { isLearned } from "../lib/srs";
import { Card, BackLink, Label, PillLink, SpeakButton } from "../components/ui";
import NotFound from "./NotFound";

export default function KanjiDetail() {
  const { char = "" } = useParams();
  const found = findKanji(char);
  const card = useLiveQuery(() => (found ? db.cards.get(found.k.id) : undefined), [found?.k.id]);
  const mine = useLiveQuery(() => (found ? db.sentences.where("itemId").equals(found.k.id).toArray() : []), [found?.k.id]) ?? [];
  if (!found) return <NotFound />;
  const { level, k } = found;
  return (
    <>
      <BackLink to={`/ja/${level}/kanji?mode=list`}>Kanji {level}</BackLink>
      <div className="flex flex-wrap gap-5">
        <Card className={`flex flex-[1_1_260px] flex-col items-center justify-center gap-2 px-8 py-8 ${isLearned(card) ? "bg-pink" : ""}`}>
          <div className="font-jp text-[120px] font-bold leading-none">{k.char}</div>
          <div className="text-lg font-extrabold">{k.hv}</div>
          <div className="text-[13px] font-bold">{isLearned(card) ? "Đã học" : "Chưa học"} · {level}</div>
        </Card>
        <Card className="flex flex-[999_1_480px] flex-col gap-4 px-8 py-7">
          <div><Label>Nghĩa</Label><div className="mt-1 text-xl font-extrabold">{k.meaning}</div></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[18px] bg-sand px-4 py-3"><Label>Âm On</Label><div className="font-jp mt-1 text-lg">{k.on || "—"}</div></div>
            <div className="rounded-[18px] bg-sand px-4 py-3"><Label>Âm Kun</Label><div className="font-jp mt-1 text-lg">{k.kun || "—"}</div></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1"><Label>Ví dụ</Label><div className="font-jp mt-1 text-lg">{k.ex}</div><div className="text-[13px] text-muted">{k.exVi}</div></div>
            <SpeakButton text={k.ex} />
          </div>
          {mine.length > 0 && (
            <div><Label>Câu của bạn</Label>
              <ul className="mt-1">{mine.map((s) => <li key={s.id} className="font-jp border-b border-[#ECE6DF] py-2 last:border-0">{s.text}</li>)}</ul>
            </div>
          )}
          <div><PillLink to={`/ja/${level}/kanji?mode=write&item=${encodeURIComponent(k.id)}`}>Đặt câu với chữ này</PillLink></div>
        </Card>
      </div>
    </>
  );
}
