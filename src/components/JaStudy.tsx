import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { bind, unbind } from "wanakana";
import type { Level } from "../data/ja";
import { db, logActivity, type CardState, type SentenceGrade } from "../lib/db";
import { GRADES, nextState, whenText, isLearned, type Grade } from "../lib/srs";
import { studyItems, usesWord, shuffle, type StudyItem } from "../lib/items";
import { useCardMap, stats } from "../lib/progress";
import { Card, BackLink, Label, ModeSwitch, SpeakButton, PillButton, GhostButton, inputCls } from "./ui";

type Mode = "learn" | "fill" | "write" | "list";

export default function JaStudy({ level, kind }: { level: Level; kind: "vocab" | "kanji" }) {
  const items = useMemo(() => studyItems(level, kind), [level, kind]);
  const [params, setParams] = useSearchParams();
  const mode = (["learn", "fill", "write", "list"].includes(params.get("mode") ?? "") ? params.get("mode") : "learn") as Mode;
  const cards = useCardMap();
  const st = stats(items, cards);
  const sentenceCount = useLiveQuery(() => db.sentences.where("itemId").anyOf(items.map((i) => i.id)).count(), [items]) ?? 0;
  const name = kind === "vocab" ? "Từ vựng" : "Kanji";
  const setMode = (m: Mode, item?: string) => setParams(item ? { mode: m, item } : { mode: m });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <BackLink to="/ja">Tiếng Nhật</BackLink>
          <h1 className="mt-1 px-1 text-3xl font-extrabold sm:text-[40px]">{name} {level}</h1>
          <p className="px-1 text-[13px] text-muted">Đã học {st.learned}/{st.total} · {st.due} thẻ đến hạn · {sentenceCount} câu bạn đặt</p>
        </div>
        <ModeSwitch<Mode> label={`Chế độ học ${name}`} value={mode} onChange={(m) => setMode(m)} options={[
          { value: "learn", label: "Thẻ học", count: st.due + st.fresh },
          { value: "fill", label: "Điền vào câu" },
          { value: "write", label: "Đặt câu", count: sentenceCount },
          { value: "list", label: "Danh sách", count: items.length },
        ]} />
      </div>
      {mode === "learn" && <Flashcards items={items} onPractice={(id) => setMode("write", id)} />}
      {mode === "fill" && <FillQuiz items={items} />}
      {mode === "write" && <WriteSentence items={items} itemId={params.get("item")} onPick={(id) => setMode("write", id)} />}
      {mode === "list" && <ItemList items={items} cards={cards} onPractice={(id) => setMode("write", id)} />}
    </>
  );
}

function Front({ it }: { it: StudyItem }) {
  return <div className={`font-jp font-bold leading-none ${it.kind === "kanji" ? "text-7xl sm:text-8xl" : "text-5xl sm:text-6xl"}`}>{it.front}</div>;
}

function Flashcards({ items, onPractice }: { items: StudyItem[]; onPractice: (id: string) => void }) {
  const [queue, setQueue] = useState<StudyItem[] | null>(null);
  const [states, setStates] = useState<Map<string, CardState>>(new Map());
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);

  useEffect(() => {
    db.cards.bulkGet(items.map((i) => i.id)).then((rows) => {
      const m = new Map<string, CardState>();
      rows.forEach((r) => r && m.set(r.id, r));
      const now = Date.now();
      const due = items.filter((i) => m.has(i.id) && m.get(i.id)!.due <= now).sort((a, b) => m.get(a.id)!.due - m.get(b.id)!.due);
      const fresh = items.filter((i) => !m.has(i.id));
      setStates(m);
      setQueue([...due, ...fresh]);
    });
  }, [items]);

  const it = queue?.[0];

  async function grade(g: Grade) {
    if (!it || !queue) return;
    const s = nextState(it.id, states.get(it.id), g);
    await db.cards.put(s);
    logActivity();
    setStates(new Map(states).set(it.id, s));
    const rest = queue.slice(1);
    // Quên: đưa lại vào cuối hàng để ôn lại trong buổi này
    setQueue(g === 1 ? [...rest, it] : rest);
    setFlipped(false);
    setDone((d) => d + 1);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === " " && it) { e.preventDefault(); setFlipped((f) => !f); }
      if (flipped && ["1", "2", "3", "4"].includes(e.key)) grade(Number(e.key) as Grade);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!queue) return <Card className="px-7 py-6 text-muted">Đang tải…</Card>;
  if (!it) {
    return (
      <Card className="flex flex-col items-center gap-3 px-8 py-10 text-center">
        <div className="text-2xl font-extrabold">Xong rồi!</div>
        <p className="text-muted">Bạn đã ôn {done} thẻ. Không còn thẻ đến hạn hay thẻ mới.</p>
        <p className="text-sm text-muted">Thử "Điền vào câu" hoặc "Đặt câu" để luyện thêm.</p>
      </Card>
    );
  }
  const prev = states.get(it.id);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between px-1 text-[13px] font-bold text-muted">
        <span>{prev ? "Ôn lại" : "Thẻ mới"}</span>
        <span>Còn {queue.length} thẻ · đã ôn {done}</span>
      </div>
      <Card className="flex min-h-[52vh] cursor-pointer select-none flex-col items-center justify-center gap-3 px-6 py-8 text-center sm:min-h-[360px]"
        role="button" tabIndex={0} aria-label={flipped ? "Ẩn nghĩa" : "Xem nghĩa"} onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => { if (e.key === "Enter") setFlipped((f) => !f); }}>
        <Front it={it} />
        {flipped ? (
          <>
            {it.hv && <div className="text-sm font-extrabold tracking-wide">{it.hv}</div>}
            <div className="font-jp text-xl text-muted">{it.reading}</div>
            <div className="text-xl font-bold">{it.meaning}</div>
            <div className="mt-3 flex items-center gap-2 rounded-[18px] bg-sand px-4 py-3 text-left">
              <div>
                <div className="font-jp text-lg">{it.ex}</div>
                <div className="text-[13px] text-muted">{it.exVi}</div>
              </div>
              <SpeakButton text={it.ex} />
            </div>
          </>
        ) : <div className="mt-2 text-[13px] text-muted">Chạm để xem nghĩa · phím cách</div>}
      </Card>
      {flipped ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {GRADES.map(({ g, label, color }) => (
            <button key={g} type="button" onClick={() => grade(g)} style={{ background: color }}
              className="flex flex-col items-center rounded-2xl px-4 py-3 font-extrabold text-ink">
              <span>{label} <span className="hidden text-xs text-ink/50 sm:inline">({g})</span></span>
              <span className="text-xs font-bold text-ink/70">{whenText(nextState(it.id, prev, g).due)}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-3">
          <PillButton onClick={() => setFlipped(true)}>Xem nghĩa</PillButton>
          <GhostButton onClick={() => onPractice(it.id)} className="bg-paper">Đặt câu với {it.kind === "kanji" ? "chữ" : "từ"} này</GhostButton>
        </div>
      )}
    </div>
  );
}

const ROUND = 10;
function FillQuiz({ items }: { items: StudyItem[] }) {
  const makeRound = () => shuffle(items).slice(0, ROUND);
  const [round, setRound] = useState(makeRound);
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const it = round[i];
  const choices = useMemo(() => it ? shuffle([it.front, ...shuffle(items.filter((o) => o.front !== it.front)).slice(0, 3).map((o) => o.front)]) : [], [it, items]);

  if (!it) {
    const all = right === round.length;
    return (
      <Card className="flex flex-col items-center gap-3 px-8 py-10 text-center">
        <div className="text-4xl font-extrabold">{right}/{round.length}{all ? " 🎉" : ""}</div>
        <p className="text-muted">{all ? "Đúng hết rồi, giỏi quá!" : "Làm thêm một lượt nữa nhé."}</p>
        <PillButton onClick={() => { setRound(makeRound()); setI(0); setRight(0); setPicked(null); }}>Lượt mới</PillButton>
      </Card>
    );
  }
  const parts = it.ex.split(it.front);
  const choose = (c: string) => {
    if (picked) return;
    setPicked(c);
    if (c === it.front) setRight((r) => r + 1);
    logActivity();
  };
  return (
    <Card className="flex flex-col gap-5 px-6 py-6 sm:px-8 sm:py-7">
      <div className="flex items-center justify-between text-[13px] font-bold text-muted">
        <span>Câu {i + 1}/{round.length}</span><span>Đúng {right}</span>
      </div>
      <div className="font-jp text-2xl leading-relaxed sm:text-3xl">
        {picked ? it.ex : parts.map((p, k) => (
          <span key={k}>{p}{k < parts.length - 1 && <span className="mx-1 inline-block min-w-[2.5em] border-b-[3px] border-ink text-center">？</span>}</span>
        ))}
      </div>
      <div className="text-muted">{it.exVi}</div>
      <div className="grid grid-cols-2 gap-3">
        {choices.map((c) => {
          const isRight = picked && c === it.front, isWrong = picked === c && c !== it.front;
          return (
            <button key={c} type="button" onClick={() => choose(c)} disabled={!!picked && !isRight && !isWrong}
              className={`font-jp rounded-2xl border-2 px-4 py-4 text-2xl ${isRight ? "border-transparent bg-mint" : isWrong ? "border-transparent bg-pink" : "border-line bg-white hover:border-ink"} disabled:opacity-60`}>
              {c}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-sand px-4 py-3">
          <div>
            <b>{picked === it.front ? "Đúng rồi!" : "Chưa đúng."}</b>{" "}
            <span className="font-jp">{it.front}</span> ({it.reading}): {it.meaning}
          </div>
          <PillButton onClick={() => { setI(i + 1); setPicked(null); }}>Câu tiếp</PillButton>
        </div>
      )}
    </Card>
  );
}

const SENT_GRADES: { g: SentenceGrade; label: string; cls: string }[] = [
  { g: "right", label: "Đúng", cls: "bg-mint" },
  { g: "close", label: "Gần đúng", cls: "bg-sun" },
  { g: "wrong", label: "Sai", cls: "bg-pink" },
];

function WriteSentence({ items, itemId, onPick }: { items: StudyItem[]; itemId: string | null; onPick: (id: string) => void }) {
  const it = items.find((x) => x.id === itemId) ?? items[0];
  const [romaji, setRomaji] = useState(false);
  const [lastId, setLastId] = useState<number | null>(null);
  const [warn, setWarn] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const mine = useLiveQuery(() => db.sentences.where("itemId").equals(it.id).reverse().sortBy("createdAt"), [it.id]) ?? [];

  useEffect(() => {
    const el = ta.current;
    if (!el || !romaji) return;
    bind(el, { IMEMode: true });
    return () => unbind(el);
  }, [romaji]);
  useEffect(() => { setLastId(null); setWarn(false); if (ta.current) ta.current.value = ""; }, [it.id]);

  async function save() {
    const t = (ta.current?.value ?? "").trim();
    if (!t) return;
    const id = await db.sentences.add({ itemId: it.id, text: t, createdAt: Date.now() });
    logActivity();
    setLastId(id as number);
    setWarn(!usesWord(t, it));
    if (ta.current) ta.current.value = "";
  }
  const random = () => onPick(shuffle(items.filter((x) => x.id !== it.id))[0].id);

  return (
    <div className="flex flex-wrap gap-5">
      <Card className="flex flex-[999_1_560px] flex-col gap-4 px-6 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-wrap gap-2">
          <select value={it.id} onChange={(e) => onPick(e.target.value)} className={`${inputCls} min-w-0 flex-1 py-2.5`} aria-label="Chọn từ">
            {items.map((x) => <option key={x.id} value={x.id}>{x.front} · {x.meaning}</option>)}
          </select>
          <GhostButton onClick={random} className="bg-sand">Ngẫu nhiên</GhostButton>
        </div>
        <div className="flex items-center gap-4">
          <Front it={it} />
          <div className="min-w-0">
            {it.hv && <div className="text-sm font-extrabold">{it.hv}</div>}
            <div className="font-jp text-muted">{it.reading}</div>
            <div className="font-bold">{it.meaning}</div>
          </div>
          <span className="ml-auto"><SpeakButton text={it.speakText} /></span>
        </div>
        <div className="rounded-[18px] bg-sand px-4 py-3 text-sm">
          <span className="lbl">Câu mẫu</span>
          <div className="font-jp mt-1 text-base">{it.ex}</div>
          <div className="text-[13px] text-muted">{it.exVi}</div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label htmlFor="sent" className="font-extrabold">Đặt câu của bạn với「<span className="font-jp">{it.front}</span>」</label>
            <label className="flex items-center gap-2 text-[13px] font-bold text-muted">
              <input type="checkbox" checked={romaji} onChange={(e) => setRomaji(e.target.checked)} className="h-4 w-4 accent-ink" /> Gõ romaji
            </label>
          </div>
          <textarea id="sent" ref={ta} rows={3} key={romaji ? "romaji" : "kana"} defaultValue=""
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save(); }}
            placeholder={romaji ? "Gõ romaji, ví dụ: kinou sushi wo tabemashita" : "Viết câu tiếng Nhật…"}
            className={`${inputCls} font-jp text-lg`} />
          <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
            {warn && <span className="mr-auto text-sm font-bold text-[#4A2830]">Chưa thấy「{it.front}」trong câu, bạn xem lại nhé.</span>}
            <PillButton onClick={save}>Lưu câu</PillButton>
          </div>
        </div>
        {lastId != null && (
          <div className="rounded-[18px] border-2 border-line px-4 py-3">
            <div className="text-sm font-bold">Tự chấm câu vừa viết (so với câu mẫu):</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {SENT_GRADES.map((g) => (
                <button key={g.g} type="button" className={`rounded-full px-5 py-2.5 text-sm font-extrabold ${g.cls}`}
                  onClick={async () => { await db.sentences.update(lastId, { grade: g.g }); setLastId(null); }}>{g.label}</button>
              ))}
            </div>
          </div>
        )}
      </Card>
      <Card className="flex-[1_1_300px] px-6 py-6">
        <Label>Câu bạn đã đặt · {mine.length}</Label>
        {mine.length ? (
          <ul className="mt-3 flex flex-col">
            {mine.map((s) => {
              const g = SENT_GRADES.find((x) => x.g === s.grade);
              return (
                <li key={s.id} className="flex items-start gap-3 border-b border-[#ECE6DF] py-3 last:border-0">
                  <div className="min-w-0 flex-1">
                    <div className="font-jp text-lg">{s.text}</div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                      {g && <span className={`rounded-full px-2 py-0.5 font-bold text-ink ${g.cls}`}>{g.label}</span>}
                      {new Date(s.createdAt).toLocaleDateString("vi-VN")}
                    </div>
                  </div>
                  <GhostButton onClick={() => db.sentences.delete(s.id!)} className="text-xs text-muted">Xóa</GhostButton>
                </li>
              );
            })}
          </ul>
        ) : <p className="mt-3 text-sm text-muted">Chưa có câu nào. Viết câu đầu tiên ở bên cạnh nhé.</p>}
      </Card>
    </div>
  );
}

function ItemList({ items, cards, onPractice }: { items: StudyItem[]; cards: Map<string, CardState>; onPractice: (id: string) => void }) {
  const [q, setQ] = useState("");
  const counts = useLiveQuery(async () => {
    const m = new Map<string, number>();
    await db.sentences.where("itemId").anyOf(items.map((i) => i.id)).each((s) => m.set(s.itemId, (m.get(s.itemId) ?? 0) + 1));
    return m;
  }, [items]) ?? new Map<string, number>();
  const ql = q.trim().toLowerCase();
  const shown = items.filter((it) => !ql || [it.front, it.reading, it.meaning, it.hv ?? ""].join(" ").toLowerCase().includes(ql));

  return (
    <Card className="flex flex-col gap-4 px-5 py-5 sm:px-7 sm:py-6">
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo chữ, cách đọc hoặc nghĩa…" className={inputCls} aria-label="Tìm" />
      {items[0]?.kind === "kanji" ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2">
          {shown.map((it) => {
            const learned = isLearned(cards.get(it.id));
            return (
              <Link key={it.id} to={`/ja/kanji/${encodeURIComponent(it.front)}`} title={`${it.hv}: ${it.meaning}`}
                className={`flex h-14 w-14 flex-col items-center justify-center rounded-2xl border-2 ${learned ? "border-transparent bg-pink" : "border-line bg-white hover:border-ink"}`}>
                <span className="font-jp text-2xl leading-none">{it.front}</span>
                <span className="mt-0.5 text-[8px] font-extrabold">{it.hv}</span>
              </Link>
            );
          })}
        </div>
      ) : (
        <ul className="flex flex-col">
          {shown.map((it) => (
            <li key={it.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[#ECE6DF] py-3 last:border-0">
              <span className="font-jp min-w-[5em] text-xl font-bold">{it.front}</span>
              <span className="font-jp text-muted">{it.reading}</span>
              <span className="min-w-0 flex-1">{it.meaning}</span>
              {isLearned(cards.get(it.id)) && <span className="rounded-full bg-sun px-2.5 py-0.5 text-xs font-bold">Đã học</span>}
              <button type="button" onClick={() => onPractice(it.id)} className="rounded-full bg-sand px-3 py-1.5 text-xs font-bold hover:bg-line">
                {counts.get(it.id) ?? 0} câu · Đặt câu
              </button>
            </li>
          ))}
        </ul>
      )}
      {!shown.length && <p className="text-sm text-muted">Không tìm thấy.</p>}
    </Card>
  );
}
