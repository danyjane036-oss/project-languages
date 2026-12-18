import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Card, Ruby, SpeakButton } from './ui'
import { db, logActivity, type WritingAttempt } from '../lib/db'
import { useKnownKanji, useSetting } from '../lib/hooks'
import { review } from '../lib/srs'
import type { UseTarget } from '../lib/use-targets'

export type { UseTarget } from '../lib/use-targets'

const GRADES: { g: WritingAttempt['grade']; name: string; bg: string; srs: 'good' | 'hard' | 'again' }[] = [
  { g: 'ok', name: 'Đúng', bg: '#B7E1D1', srs: 'good' },
  { g: 'mid', name: 'Gần đúng', bg: '#FFE59A', srs: 'hard' },
  { g: 'bad', name: 'Sai', bg: '#FFB5C1', srs: 'again' },
]
const GRADE_OF = Object.fromEntries(GRADES.map((g) => [g.g, g]))

/** Câu có dùng từ không? Chấp nhận dạng đã chia: 食べる → 食べ, 高い → 高. */
function usesWord(text: string, must: string[]) {
  return must.some((m) => {
    const w = m.replace(/[（(].*?[)）]/g, '').replace(/[〜~～]/g, '').trim()
    if (!w) return false
    if (text.includes(w)) return true
    return w.length > 1 && /[ぁ-ゖ]$/.test(w) && text.includes(w.slice(0, -1))
  })
}

/**
 * Luyện dùng từ: tự viết một câu có từ đó → xem câu mẫu → tự chấm.
 * Câu được lưu vào bảng writing, và thẻ "w:use:…" được đưa vào ôn tập ngắt quãng.
 */
export function UseWords({ targets, title = 'Luyện dùng từ' }: { targets: UseTarget[]; title?: string }) {
  const done = useLiveQuery(async () => {
    const ids = targets.map((t) => t.id)
    const rows = ids.length ? await db.writing.where('exerciseId').anyOf(ids).toArray() : []
    const m = new Map<string, WritingAttempt[]>()
    for (const r of rows) m.set(r.exerciseId, [...(m.get(r.exerciseId) ?? []), r])
    for (const list of m.values()) list.sort((a, b) => b.at - a.at)
    return m
  }, [targets])
  const [i, setI] = useState(0)
  const t = targets[Math.min(i, targets.length - 1)]
  const doneCount = done ? targets.filter((x) => done.has(x.id)).length : 0

  if (!t) return <Card className="px-8 py-7 text-muted">Chưa có từ nào để luyện.</Card>

  const go = (d: number) => setI((x) => (x + d + targets.length) % targets.length)
  const nextUndone = () => {
    for (let k = 1; k <= targets.length; k++) {
      const j = (i + k) % targets.length
      if (!done?.has(targets[j].id)) return setI(j)
    }
    go(1)
  }

  return (
    <Card className="flex flex-col gap-5 px-6 py-6 sm:px-8 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="lbl">{title}</span>
          <span className="text-sm text-muted">
            Viết một câu của riêng bạn có dùng từ này, rồi so với câu mẫu và tự chấm. Đã đặt câu {doneCount}/{targets.length} từ.
          </span>
        </div>
        {targets.length > 1 && (
          <div className="flex items-center gap-1 text-sm font-bold">
            <button onClick={() => go(-1)} className="rounded-full px-3 py-2 hover:bg-sand" aria-label="Từ trước">
              ←
            </button>
            <span className="tabular-nums text-muted">
              {i + 1}/{targets.length}
            </span>
            <button onClick={() => go(1)} className="rounded-full px-3 py-2 hover:bg-sand" aria-label="Từ sau">
              →
            </button>
            <button onClick={nextUndone} className="rounded-full bg-sand px-4 py-2 hover:bg-line">
              Từ chưa đặt câu
            </button>
          </div>
        )}
      </div>
      <UseOne key={t.id} t={t} history={done?.get(t.id) ?? []} onNext={targets.length > 1 ? nextUndone : undefined} />
    </Card>
  )
}

function UseOne({ t, history, onNext }: { t: UseTarget; history: WritingAttempt[]; onNext?: () => void }) {
  const known = useKnownKanji()
  const furi = useSetting<'all' | 'smart' | 'none'>('ja.furigana', 'smart')
  const [text, setText] = useState('')
  const [checked, setChecked] = useState(false)
  const [graded, setGraded] = useState<WritingAttempt['grade'] | null>(null)
  const ok = useMemo(() => usesWord(text, t.must), [text, t.must])

  async function grade(g: (typeof GRADES)[number]) {
    setGraded(g.g)
    await db.writing.add({ exerciseId: t.id, answer: text.trim(), grade: g.g, at: Date.now() })
    await review(`w:${t.id}`, 'ja', 'writing', g.srs)
    await logActivity('ja', 'writing', 1, 3)
  }
  function again() {
    setText('')
    setChecked(false)
    setGraded(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4 rounded-[22px] bg-sand px-5 py-4">
        <span className="font-jp text-5xl font-bold leading-none">{t.head}</span>
        <div className="flex min-w-0 flex-1 flex-col">
          {t.hanviet && <span className="text-sm font-extrabold">{t.hanviet}</span>}
          {t.reading && t.reading !== t.head && <span className="font-jp text-muted">{t.reading}</span>}
          <span className="font-bold">{t.meaning}</span>
        </div>
        <SpeakButton text={t.reading || t.head} />
      </div>

      {t.hints && t.hints.length > 0 && (
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="self-center font-bold text-muted">Từ có chữ này:</span>
          {t.hints.slice(0, 6).map((h) => (
            <span key={h.word + h.reading} className="rounded-full border-2 border-line bg-white px-3 py-1">
              <span className="font-jp font-bold">{h.word}</span> <span className="text-muted">{h.meaning}</span>
            </span>
          ))}
        </div>
      )}

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        lang="ja"
        disabled={!!graded}
        placeholder={`Viết câu tiếng Nhật có「${t.head}」…`}
        className="w-full resize-y rounded-2xl border-2 border-line bg-white px-4 py-3 font-jp text-lg outline-none focus:border-ink disabled:opacity-70"
      />

      {!checked ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted">{text && !ok ? `Câu chưa có「${t.head}」.` : ''}</span>
          <button
            onClick={() => setChecked(true)}
            disabled={!text.trim()}
            className="rounded-full bg-ink px-6 py-3 text-sm font-extrabold text-white hover:bg-[#2a2a2a] disabled:opacity-40"
          >
            Xem câu mẫu và tự chấm
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {!ok && <div className="rounded-2xl bg-sun/60 px-4 py-2.5 text-sm">Mình chưa thấy「{t.head}」trong câu của bạn. Bạn xem lại nhé.</div>}
          {t.example ? (
            <div className="flex items-start gap-3 rounded-2xl bg-paper px-4 py-3">
              <SpeakButton text={t.example.ja} />
              <div className="flex flex-col">
                <span className="text-xs font-extrabold text-muted">CÂU MẪU</span>
                <span className="text-xl leading-[2.1]">
                  <Ruby text={t.example.ja} mode={furi} known={known} />
                </span>
                <span className="text-sm text-muted">{t.example.vi}</span>
              </div>
            </div>
          ) : (
            <span className="text-sm text-muted">Từ này chưa có câu mẫu. Bạn tự đọc lại câu của mình rồi chấm nhé.</span>
          )}
          {graded ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full px-4 py-2 text-sm font-extrabold" style={{ background: GRADE_OF[graded].bg }}>
                Đã lưu · {GRADE_OF[graded].name}
              </span>
              <button onClick={again} className="rounded-full px-4 py-2 text-sm font-bold hover:bg-sand">
                Viết câu khác
              </button>
              {onNext && (
                <button onClick={onNext} className="rounded-full bg-ink px-5 py-2.5 text-sm font-extrabold text-white hover:bg-[#2a2a2a]">
                  Từ tiếp theo →
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {GRADES.map((g) => (
                <button key={g.g} onClick={() => grade(g)} className="rounded-full px-5 py-3 text-sm font-extrabold" style={{ background: g.bg }}>
                  {g.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {history.length > 0 && (
        <div className="flex flex-col">
          <span className="lbl">Câu bạn đã đặt · {history.length}</span>
          {history.slice(0, 5).map((h) => (
            <div key={h.id} className="flex items-start gap-3 border-b border-[#ECE6DF] py-2.5 last:border-0">
              <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: GRADE_OF[h.grade]?.bg }} title={GRADE_OF[h.grade]?.name} />
              <span className="flex-1 font-jp text-lg">{h.answer}</span>
              <span className="shrink-0 text-xs text-muted">{new Date(h.at).toLocaleDateString('vi-VN')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
