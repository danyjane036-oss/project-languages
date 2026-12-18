import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { JA, type Level } from "../data/ja";
import { db, type GrammarNote } from "../lib/db";
import { Card, BackLink, Label, PillButton, GhostButton, SpeakButton, inputCls } from "./ui";

type Entry = { key: string; pattern: string; structure: string; usage: string; ex: string; exVi: string; own?: GrammarNote };

// Ngữ pháp: chỉ lưu mẫu, cấu trúc, cách dùng, một ví dụ. Phần ghi chép chi tiết người dùng viết tay.
export function GrammarView({ level }: { level: Level }) {
  const own = useLiveQuery(() => db.grammarNotes.where("level").equals(level).toArray(), [level]) ?? [];
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<GrammarNote | "new" | null>(null);
  const entries: Entry[] = [
    ...own.map((g) => ({ key: `own-${g.id}`, pattern: g.pattern, structure: g.structure, usage: g.usage, ex: g.ex, exVi: g.exVi, own: g })),
    ...JA[level].grammar.map((g) => ({ key: g.id, ...g })),
  ];
  const ql = q.trim().toLowerCase();
  const shown = entries.filter((e) => !ql || [e.pattern, e.structure, e.usage, e.ex].join(" ").toLowerCase().includes(ql));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <BackLink to="/ja">Tiếng Nhật</BackLink>
          <h1 className="mt-1 px-1 text-3xl font-extrabold sm:text-[40px]">Ngữ pháp {level}</h1>
          <p className="px-1 text-[13px] text-muted">{entries.length} mẫu · ghi chép chi tiết bạn viết tay, ở đây chỉ để tra nhanh</p>
        </div>
        <PillButton onClick={() => setEditing("new")}>Thêm mẫu</PillButton>
      </div>
      {editing && <GrammarForm level={level} note={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm mẫu ngữ pháp…" className={inputCls} aria-label="Tìm mẫu ngữ pháp" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
        {shown.map((e) => (
          <Card key={e.key} className="flex flex-col gap-2 px-6 py-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-jp text-xl font-bold">{e.pattern}</h2>
              {e.own && (
                <div className="flex shrink-0 items-center gap-1">
                  <span className="rounded-full bg-sun px-2.5 py-0.5 text-xs font-bold">Của bạn</span>
                  <GhostButton onClick={() => setEditing(e.own!)} className="px-3 py-1.5 text-xs">Sửa</GhostButton>
                </div>
              )}
            </div>
            {e.structure && <div className="font-jp self-start rounded-[14px] bg-sand px-3 py-1.5 text-sm font-bold">{e.structure}</div>}
            <p className="text-sm leading-relaxed">{e.usage}</p>
            {e.ex && (
              <div className="mt-1 flex items-center gap-2 border-t border-[#ECE6DF] pt-3">
                <div className="min-w-0 flex-1">
                  <div className="font-jp">{e.ex}</div>
                  <div className="text-[13px] text-muted">{e.exVi}</div>
                </div>
                <SpeakButton text={e.ex} />
              </div>
            )}
          </Card>
        ))}
      </div>
      {!shown.length && <p className="px-1 text-sm text-muted">Không tìm thấy mẫu nào.</p>}
    </>
  );
}

function GrammarForm({ level, note, onClose }: { level: Level; note?: GrammarNote; onClose: () => void }) {
  const [f, setF] = useState({ pattern: note?.pattern ?? "", structure: note?.structure ?? "", usage: note?.usage ?? "", ex: note?.ex ?? "", exVi: note?.exVi ?? "" });
  const field = (k: keyof typeof f, label: string, ph: string, jp = false) => (
    <label className="flex flex-col gap-1">
      <span className="lbl">{label}</span>
      <input id={`g-${k}`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder={ph} className={`${inputCls} ${jp ? "font-jp" : ""}`} />
    </label>
  );
  async function save() {
    if (!f.pattern.trim()) return;
    if (note?.id) await db.grammarNotes.update(note.id, f);
    else await db.grammarNotes.add({ ...f, level, createdAt: Date.now() });
    onClose();
  }
  return (
    <Card className="flex flex-col gap-3 px-6 py-6 sm:px-8">
      <Label>{note ? "Sửa mẫu" : "Thêm mẫu ngữ pháp"}</Label>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3">
        {field("pattern", "Mẫu", "〜てから", true)}
        {field("structure", "Cấu trúc", "Vて + から", true)}
        {field("usage", "Cách dùng", "Sau khi làm A thì làm B")}
        {field("ex", "Ví dụ", "ご飯を食べてから、出かけます。", true)}
        {field("exVi", "Nghĩa ví dụ", "Ăn cơm xong rồi đi ra ngoài.")}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {note?.id && <GhostButton onClick={async () => { await db.grammarNotes.delete(note.id!); onClose(); }} className="mr-auto text-[#4A2830]">Xóa mẫu</GhostButton>}
        <GhostButton onClick={onClose}>Hủy</GhostButton>
        <PillButton onClick={save}>Lưu</PillButton>
      </div>
    </Card>
  );
}

export function ReadingView({ level }: { level: Level }) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return (
    <>
      <div>
        <BackLink to="/ja">Tiếng Nhật</BackLink>
        <h1 className="mt-1 px-1 text-3xl font-extrabold sm:text-[40px]">Bài đọc {level}</h1>
      </div>
      {JA[level].reading.map((r) => (
        <Card key={r.id} className="flex flex-col gap-4 px-6 py-6 sm:px-9 sm:py-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-jp text-xl font-bold">{r.title}</h2>
            <SpeakButton text={r.jp} label="Nghe bài" />
          </div>
          <p className="font-jp text-lg leading-[2] text-[#3E3A36]">{r.jp}</p>
          <div>
            <GhostButton onClick={() => setOpen({ ...open, [r.id]: !open[r.id] })} className="bg-sand">
              {open[r.id] ? "Ẩn bản dịch" : "Xem bản dịch"}
            </GhostButton>
          </div>
          {open[r.id] && <p className="rounded-[18px] bg-sand px-5 py-4 leading-relaxed text-[#3E3A36]">{r.vi}</p>}
        </Card>
      ))}
    </>
  );
}
