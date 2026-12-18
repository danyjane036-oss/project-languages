import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import { Card, Label, PillButton, GhostButton, inputCls } from "../components/ui";

const SUGGESTED = [
  { title: "NHK Easy Japanese (bản tiếng Việt)", url: "https://www3.nhk.or.jp/nhkworld/lesson/vi/", note: "Bài ngắn có giải thích tiếng Việt, hợp N5." },
  { title: "Nihongo con Teppei for Beginners", url: "https://nihongoconteppei.com/", note: "Tập ngắn, nói chậm, hợp N5–N4." },
  { title: "JapanesePod101", url: "https://www.japanesepod101.com/", note: "Nhiều bài theo cấp độ." },
];
const isAudio = (u: string) => /\.(mp3|wav|ogg|m4a)(\?|$)/i.test(u);

export default function PodcastPage() {
  const own = useLiveQuery(() => db.podcasts.orderBy("createdAt").reverse().toArray(), []) ?? [];
  const [f, setF] = useState({ title: "", url: "", note: "" });
  const [err, setErr] = useState("");
  async function add() {
    if (!/^https?:\/\//i.test(f.url.trim())) { setErr("Đường dẫn cần bắt đầu bằng http:// hoặc https://"); return; }
    await db.podcasts.add({ title: f.title.trim() || f.url.trim(), url: f.url.trim(), note: f.note.trim(), createdAt: Date.now() });
    setF({ title: "", url: "", note: "" }); setErr("");
  }
  const item = (p: { title: string; url: string; note: string }, id?: number) => (
    <Card key={id ?? p.url} className="flex flex-col gap-2 px-6 py-5">
      <div className="flex items-start justify-between gap-2">
        <div className="text-lg font-extrabold">{p.title}</div>
        {id != null && <GhostButton onClick={() => db.podcasts.delete(id)} className="px-3 py-1.5 text-xs text-muted">Xóa</GhostButton>}
      </div>
      {p.note && <p className="text-[13px] text-muted">{p.note}</p>}
      {isAudio(p.url)
        ? <audio controls src={p.url} className="w-full" />
        : <a href={p.url} target="_blank" rel="noopener noreferrer" className="self-start rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-[#2a2a2a]">Mở podcast ↗</a>}
    </Card>
  );
  return (
    <>
      <Card className="flex flex-col gap-3 px-8 py-7">
        <Label>Podcast</Label>
        <h1 className="text-3xl font-extrabold sm:text-[40px]">Nghe mỗi ngày</h1>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
          <input id="p-title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Tên" className={inputCls} aria-label="Tên podcast" />
          <input id="p-url" type="url" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="Đường dẫn trang hoặc file .mp3" className={inputCls} aria-label="Đường dẫn" />
          <input id="p-note" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Ghi chú" className={inputCls} aria-label="Ghi chú" />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3">
          {err && <span className="mr-auto text-sm font-bold text-[#4A2830]">{err}</span>}
          <PillButton onClick={add}>Thêm podcast</PillButton>
        </div>
      </Card>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
        {own.map((p) => item(p, p.id))}
        {SUGGESTED.map((p) => item(p))}
      </div>
    </>
  );
}
