import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Blob } from "../../components/Mascot";
import { ArrowDot, Bar, Card, LANG_COLOR, PillLink } from "../../components/ui";
import { useCardMap, useDueCount, useSetting, useZhCurrentLesson } from "../../lib/hooks";
import {
  setSetting,
  type Card as SrsCard,
  type LessonFlag,
} from "../../lib/db";
import { useLessonFlags } from "../../lib/progress";
import { PINYIN_LESSONS } from "../../lib/pinyin-lessons";
import { RADICAL_LESSONS, RADICALS, radicalFlag } from "../../lib/radicals";
import {
  hanzi,
  lessonName,
  lessonView,
  ZH_LEVELS,
  zhFlagKey,
  zhLessons,
  zhWords,
  type ZhLesson,
} from "../../lib/zh";
import { ExtraToggle } from "../../components/zh";
import { Corner, CornerJump } from "../../components/Corner";

export const ZH_STAGES = [
  { key: "chars", name: "Chữ Hán", color: LANG_COLOR.zh },
  { key: "words", name: "Từ vựng", color: LANG_COLOR.mix },
  { key: "grammar", name: "Ngữ pháp", color: LANG_COLOR.en },
  { key: "writing", name: "Luyện viết", color: LANG_COLOR.ja },
] as const;

export function zhProgress(
  l: ZhLesson,
  cards: Map<string, SrsCard>,
  flag?: LessonFlag,
) {
  const learned = (ids: string[]) =>
    ids.length
      ? ids.filter((id) => (cards.get(id)?.reps ?? 0) > 0).length / ids.length
      : 1;
  const p = {
    chars: learned(l.chars.map((c) => `h:${c}`)),
    words: learned(l.words.map((w) => `z:${w}`)),
    grammar: flag?.grammarDone ? 1 : 0,
    writing: flag?.writingDone ? 1 : 0,
  };
  return { ...p, done: Object.values(p).filter((x) => x >= 0.999).length };
}

type Tab = "pinyin" | number;

export default function ZhOverview() {
  const cards = useCardMap();
  const flags = useLessonFlags();
  const due = useDueCount("zh");
  const cur = useZhCurrentLesson();
  const showExtra = useSetting<boolean>("zh.showExtra", true);
  const navigate = useNavigate();
  const pinyinDone = PINYIN_LESSONS.filter(
    (l) => flags?.get(`zhp:${l.n}`)?.grammarDone,
  ).length;
  const radicalDone = RADICAL_LESSONS.filter(
    (l) => flags?.get(radicalFlag(l.n))?.grammarDone,
  ).length;
  const learnedChars = cards
    ? [...cards.values()].filter(
        (c) => c.lang === "zh" && c.kind === "kanji" && c.reps > 0,
      ).length
    : 0;
  const learnedWords = cards
    ? [...cards.values()].filter(
        (c) => c.lang === "zh" && c.kind === "vocab" && c.reps > 0,
      ).length
    : 0;
  const [picked, setPicked] = useState<Tab | null>(null);
  const curLevel = zhLessons.find((l) => l.n === cur)?.level ?? ZH_LEVELS[0];
  const tab: Tab =
    picked ??
    (flags && pinyinDone < PINYIN_LESSONS.length ? "pinyin" : curLevel);
  const tabs: { id: Tab; name: string; note: string }[] = [
    {
      id: "pinyin",
      name: "Giai đoạn 0",
      note: "Phát âm, bộ thủ",
    },
    ...ZH_LEVELS.map((lv) => ({
      id: lv,
      name: `HSK ${lv}`,
      note: `${zhLessons.filter((l) => l.level === lv).length} bài`,
    })),
  ];
  const totalChars = Object.keys(hanzi).length;
  const sameAsJa = Object.values(hanzi).filter((h) => h.jaSame).length;
  const diffJa = Object.values(hanzi).filter((h) => h.ja && !h.jaSame).length;

  return (
    <>
      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[999_1_560px] flex-col gap-5 px-6 py-6 sm:px-9 sm:py-8">
          <div className="flex items-center gap-4">
            <Blob color={LANG_COLOR.zh} size={72} />
            <div className="flex flex-col">
              <span className="lbl">Phòng tiếng Trung · HSK 3.0</span>
              <h1 className="m-0 font-zh text-[40px] font-bold leading-tight">
                中文
              </h1>
            </div>
          </div>
          <p className="m-0 max-w-[640px] leading-relaxed text-[#3E3A36]">
            Bắt đầu từ con số 0: <b>Phát âm, bộ thủ → HSK 1 → HSK 2 → HSK 3 → HSK 4</b>. Số bài, từ mới và
            điểm ngữ pháp khớp với <b>giáo trình HSK mới (3.0)</b>, nên bạn học song song với sách được. Từ
            không có trong danh sách từ mới của sách gắn nhãn{" "}
            <b className="rounded-full bg-sky px-1.5 text-xs">thêm</b>. Mỗi bài
            đi theo <b>Chữ Hán → Từ vựng → Ngữ pháp → Luyện viết</b>, không khoá
            chặng nào.
          </p>
          <div className="rounded-[20px] bg-paper px-5 py-4 text-sm leading-relaxed">
            <b>Lợi thế của bạn:</b> trong {totalChars} chữ Hán của HSK 1–4 có{" "}
            <b>{sameAsJa}</b> chữ viết giống hệt kanji tiếng Nhật và{" "}
            <b>{diffJa}</b> chữ có kanji tương ứng nhưng khác dạng (giản thể).
            Mỗi chữ đều có âm Hán Việt.
          </div>
          <div
            className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
            role="tablist"
            aria-label="Chọn giai đoạn"
          >
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setPicked(t.id)}
                className={`flex flex-col items-start rounded-[18px] border-2 px-3 py-2.5 text-left sm:px-5 ${
                  tab === t.id
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-white hover:border-ink"
                }`}
              >
                <span className="text-lg font-extrabold">{t.name}</span>
                <span
                  className={`text-xs font-semibold ${tab === t.id ? "text-[#ddd]" : "text-muted"}`}
                >
                  {t.note}
                </span>
              </button>
            ))}
          </div>
          <CornerJump lang="zh" />
        </Card>
        <Card className="flex flex-[1_1_300px] flex-col gap-4 !bg-mint px-7 py-7">
          <span className="lbl !text-[#24423A]">Đang học</span>
          <span className="text-3xl font-extrabold">{lessonName(cur)}</span>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              [due?.length ?? 0, "thẻ cần ôn"],
              [learnedChars, "chữ đã học"],
              [learnedWords, "từ đã học"],
            ].map(([n, t]) => (
              <div key={t} className="rounded-2xl bg-white/60 px-2 py-3">
                <div className="text-2xl font-extrabold">{n}</div>
                <div className="text-2xs font-bold text-[#24423A]">{t}</div>
              </div>
            ))}
          </div>
          <PillLink
            to={
              pinyinDone < PINYIN_LESSONS.length
                ? "/zh/pinyin"
                : `/zh/lesson/${cur}`
            }
          >
            {pinyinDone < PINYIN_LESSONS.length ? "Học phát âm" : "Vào bài"}
          </PillLink>
        </Card>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {[
          {
            to: "/zh/practice",
            t: "Luyện nghe thanh điệu",
            s: "Ghi âm người thật",
            c: LANG_COLOR.en,
          },
          {
            to: "/vocab?deck=zdue",
            t: "Ôn thẻ đến hạn",
            s: `${due?.length ?? 0} thẻ`,
            c: LANG_COLOR.mix,
          },
          {
            to: "/vocab?lang=zh",
            t: "Flashcard HSK 1–4",
            s: "Lật thẻ · gõ pinyin · nghe · thanh điệu",
            c: LANG_COLOR.ja,
          },
        ].map((q) => (
          <Link
            key={q.to}
            to={q.to}
            className="card flex items-center gap-4 px-5 py-5 no-underline transition-transform hover:-translate-y-0.5"
          >
            <span
              className="h-11 w-11 shrink-0 rounded-full"
              style={{ background: q.c }}
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-extrabold">{q.t}</span>
              <span className="text-xs text-muted">{q.s}</span>
            </span>
            <ArrowDot small />
          </Link>
        ))}
      </div>

      <Corner lang="zh" />

      {tab === "pinyin" && (
        <Card className="flex flex-col gap-6 px-5 py-6 sm:px-8 sm:py-7">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="lbl">Giai đoạn 0 · Phát âm và bộ thủ</span>
              <span className="text-xl font-extrabold">
                {pinyinDone + radicalDone}/{PINYIN_LESSONS.length + RADICAL_LESSONS.length} bài
              </span>
            </div>
            <Link
              to="/zh/pinyin"
              className="inline-flex items-center gap-2 text-sm font-bold no-underline"
            >
              Mở Giai đoạn 0 <ArrowDot small />
            </Link>
          </div>
          {[
            {
              name: `Phát âm · ${pinyinDone}/${PINYIN_LESSONS.length}`,
              path: "/zh/pinyin",
              flag: (n: number) => `zhp:${n}`,
              list: PINYIN_LESSONS as { n: number; title: string }[],
            },
            {
              name: `${RADICALS.length} bộ thủ · ${radicalDone}/${RADICAL_LESSONS.length}`,
              path: "/zh/radicals",
              flag: radicalFlag,
              list: RADICAL_LESSONS as { n: number; title: string }[],
            },
          ].map((g) => (
            <div key={g.path} className="flex flex-col gap-2">
              <span className="font-extrabold">{g.name}</span>
              <div className="flex flex-wrap gap-2">
                {g.list.map((l) => {
                  const d = flags?.get(g.flag(l.n))?.grammarDone;
                  return (
                    <Link
                      key={l.n}
                      to={`${g.path}/${l.n}`}
                      className={`rounded-full border-2 px-4 py-2 text-sm font-bold no-underline ${d ? "border-transparent bg-mint" : "border-line bg-white hover:border-ink"}`}
                    >
                      {d ? "✓ " : ""}
                      {l.n}. {l.title}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </Card>
      )}

      {ZH_LEVELS.filter((lv) => lv === tab).map((lv) => {
        const ws = zhWords.filter((w) => w.level === lv);
        return (
          <Card key={lv} className="flex flex-col gap-5 px-5 py-6 sm:px-8 sm:py-7">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="lbl">
                  Giai đoạn {lv} · HSK {lv}
                </span>
                <span className="text-xl font-extrabold">
                  {zhLessons.filter((l) => l.level === lv).length} bài · {ws.filter((w) => !w.extra).length} từ{" "}
                  {lv === 4 ? "trong sách, phần 1 (bài 1–10)" : "trong sách"}
                  {lv < 4 && showExtra ? ` + ${ws.filter((w) => w.extra).length} từ ngoài sách` : ""}
                </span>
                {lv < 4 && <ExtraToggle />}
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-bold">
                {ZH_STAGES.map((s) => (
                  <span key={s.key} className="flex items-center gap-1.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ background: s.color }}
                    />{" "}
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
              {zhLessons
                .filter((l) => l.level === lv)
                .map((raw) => {
                  const l = lessonView(raw, showExtra);
                  const p = cards
                    ? zhProgress(l, cards, flags?.get(zhFlagKey(l.n)))
                    : undefined;
                  const isCur = cur === l.n;
                  return (
                    <div
                      key={l.n}
                      className={`flex flex-col gap-3 rounded-[22px] border-2 bg-white p-4 ${isCur ? "border-ink" : "border-line"}`}
                    >
                      <Link
                        to={`/zh/lesson/${l.n}`}
                        className="flex flex-col no-underline"
                      >
                        <span className="flex items-baseline justify-between">
                          <span className="text-lg font-extrabold">
                            Bài {l.local}
                          </span>
                          <span className="text-xs font-bold text-muted">
                            {l.words.length} từ · {l.chars.length} chữ
                          </span>
                        </span>
                        <span className="text-sm font-bold">{l.title}</span>
                      </Link>
                      <div className="flex flex-col gap-1.5">
                        {ZH_STAGES.map((s) => (
                          <div key={s.key} className="flex items-center gap-2">
                            <span className="w-[7em] shrink-0 text-2xs font-bold text-muted">
                              {s.name}
                            </span>
                            <div className="flex-1">
                              <Bar
                                pct={(p?.[s.key] ?? 0) * 100}
                                color={s.color}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold">
                          {p?.done ?? 0}/4 chặng
                        </span>
                        {isCur ? (
                          <span className="rounded-full bg-sun px-2.5 py-1 text-2xs font-extrabold">
                            Đang học
                          </span>
                        ) : (
                          <button
                            onClick={async () => {
                              await setSetting("zh.lesson", l.n);
                              navigate(`/zh/lesson/${l.n}`);
                            }}
                            className="rounded-full px-2.5 py-1 text-2xs font-extrabold text-muted hover:bg-sand"
                          >
                            Học bài này
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </Card>
        );
      })}
    </>
  );
}
