import { useEffect, useState } from 'react'

/** Thứ tự nét tiếng Nhật (dữ liệu KanjiVG, khung 109×109, nét là đường giữa). */
interface KanjiStrokeData {
  strokes: string[]
}

const cache = new Map<string, Promise<KanjiStrokeData>>()
function load(ch: string) {
  if (!cache.has(ch)) cache.set(ch, fetch(`/ja/strokes/${encodeURIComponent(ch)}.json`).then((r) => r.json()))
  return cache.get(ch)!
}

export function useKanjiStrokes(ch: string) {
  const [data, setData] = useState<KanjiStrokeData | null>(null)
  useEffect(() => {
    let ok = true
    setData(null)
    load(ch)
      .then((d) => ok && setData(d))
      .catch(() => ok && setData({ strokes: [] }))
    return () => {
      ok = false
    }
  }, [ch])
  return data
}

const GRID = {
  backgroundImage:
    'linear-gradient(#F0E9E1 1px, transparent 1px), linear-gradient(90deg, #F0E9E1 1px, transparent 1px), linear-gradient(45deg, transparent 49.6%, #F4EEE7 49.6%, #F4EEE7 50.4%, transparent 50.4%), linear-gradient(-45deg, transparent 49.6%, #F4EEE7 49.6%, #F4EEE7 50.4%, transparent 50.4%)',
  backgroundSize: '100% 50%, 50% 100%, 100% 100%, 100% 100%',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
}

/** Hoạt hình viết từng nét theo thứ tự tiếng Nhật, kèm số thứ tự nét. */
export function KanjiStrokeAnimation({ ch }: { ch: string }) {
  const data = useKanjiStrokes(ch)
  const [speed, setSpeed] = useState(1)
  const [run, setRun] = useState(0)
  if (!data) return <div className="h-[264px] w-[264px] rounded-[22px] border-2 border-line bg-white" />
  if (!data.strokes.length) return null
  const dur = 0.6 / speed
  const gap = 0.25 / speed
  return (
    <div className="flex flex-col items-center gap-3">
      <style>{'@keyframes kanji-draw { to { stroke-dashoffset: 0 } }'}</style>
      <svg key={`${run}-${speed}`} width="264" height="264" viewBox="0 0 109 109" className="rounded-[22px] border-2 border-line bg-white" style={GRID}>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4">
          {data.strokes.map((d, i) => (
            <path key={`o${i}`} d={d} stroke="#E9E2DA" />
          ))}
          {data.strokes.map((d, i) => (
            <path
              key={i}
              d={d}
              pathLength={1}
              stroke={i === 0 ? '#D9455F' : '#111111'}
              strokeDasharray="1"
              strokeDashoffset="1"
              style={{ animation: `kanji-draw ${dur}s ease-in-out ${i * (dur + gap)}s forwards` }}
            />
          ))}
        </g>
      </svg>
      <div className="flex flex-wrap justify-center gap-2">
        <button onClick={() => setRun((r) => r + 1)} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-white">
          ▶ Xem lại
        </button>
        <div className="flex rounded-full bg-sand p-1">
          {[0.5, 1, 2].map((s) => (
            <button key={s} onClick={() => setSpeed(s)} className={`rounded-full px-3 py-1 text-sm font-bold ${speed === s ? 'bg-white' : ''}`}>
              {s}×
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Từng bước: nét thứ n tô đỏ, các nét trước tô đen, nét sau tô nhạt. */
export function KanjiStrokeSteps({ ch }: { ch: string }) {
  const data = useKanjiStrokes(ch)
  if (!data?.strokes.length) return null
  return (
    <div className="flex flex-wrap gap-2">
      {data.strokes.map((_, i) => (
        <div key={i} className="flex flex-col items-center gap-0.5">
          <svg width="56" height="56" viewBox="0 0 109 109" className="rounded-xl border-2 border-line bg-white">
            <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5">
              {data.strokes.map((d, j) => (
                <path key={j} d={d} stroke={j < i ? '#111' : j === i ? '#D9455F' : '#ECE5DD'} />
              ))}
            </g>
          </svg>
          <span className="text-[11px] font-bold text-muted">{i + 1}</span>
        </div>
      ))}
    </div>
  )
}
