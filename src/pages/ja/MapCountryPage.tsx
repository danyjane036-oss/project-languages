import { useEffect, useRef, useState } from 'react'
import { LogoFace } from '../../components/Mascot'
import { BackLink, Card, PillLink } from '../../components/ui'
import { FuriToggle } from '../../components/topics'
import { Furi, MapCredit, MapIcon, MapPin, type PinState } from '../../components/map'
import { setSetting } from '../../lib/db'
import { useSetting } from '../../lib/hooks'
import { CITY_AREAS, COUNTRY_SHAPES, COUNTRY_VIEW, STOPS, useMapProgress, wordCount } from '../../lib/map'

const [VX, VY, VW, VH] = COUNTRY_VIEW
const FLIGHT_FROM = 6 // từ Fukuoka trở đi là đường bay

/** Đường nối chặng i với chặng i + 1. */
function legPath(i: number) {
  const [ax, ay] = STOPS[i].dot
  const [bx, by] = STOPS[i + 1].dot
  if (i === FLIGHT_FROM) return `M${ax} ${ay}C${ax + 20} ${ay + 110} ${bx - 120} ${by + 22} ${bx} ${by}`
  if (i === FLIGHT_FROM + 1) return `M${ax} ${ay}C600 370 640 200 ${bx} ${by}`
  return `M${ax} ${ay}Q${(ax + bx) / 2} ${(ay + by) / 2 - 6} ${bx} ${by}`
}

export default function MapCountryPage() {
  const saved = useSetting('ja.mapCity', 'tokyo')
  const [picked, setPicked] = useState<string | null>(null)
  const at = Math.max(0, STOPS.findIndex((s) => s.id === (picked ?? saved)))
  const stop = STOPS[at]
  const { cityDone, doneCount } = useMapProgress()
  const legs = useRef<(SVGPathElement | null)[]>([])
  const eika = useRef<SVGGElement>(null)
  const pos = useRef(-1) // chặng Eika đang đứng; -1 = chưa đặt
  const stamps = STOPS.filter((s) => cityDone(s.id)).length

  // Eika đi dọc tuyến đường tới nơi vừa chọn. Lần đầu mở trang thì đứng luôn ở đó.
  useEffect(() => {
    const place = (x: number, y: number) => eika.current?.setAttribute('transform', `translate(${x} ${y})`)
    const from = pos.current
    pos.current = at
    if (from < 0 || from === at || picked == null || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      place(...STOPS[at].dot)
      return
    }
    const dir = at > from ? 1 : -1
    const path: SVGPathElement[] = []
    for (let i = from; i !== at; i += dir) path.push(legs.current[dir > 0 ? i : i - 1]!)
    const len = path.map((p) => p.getTotalLength())
    const total = len.reduce((a, b) => a + b, 0)
    const time = Math.min(2600, 700 + total * 3)
    let start: number | undefined
    let raf = requestAnimationFrame(function step(t) {
      start ??= t
      const k = Math.min(1, (t - start) / time)
      let d = (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2) * total
      let j = 0
      while (j < len.length - 1 && d > len[j]) d -= len[j++]
      const p = path[j].getPointAtLength(dir > 0 ? d : len[j] - d)
      place(p.x, p.y)
      if (k < 1) raf = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(raf)
  }, [at, picked])

  const stateOf = (i: number): PinState => (i === at ? 'now' : !CITY_AREAS[STOPS[i].id] ? 'soon' : cityDone(STOPS[i].id) ? 'done' : 'idle')
  const areas = CITY_AREAS[stop.id]

  return (
    <>
      <Card className="flex flex-col gap-4 px-6 py-6 sm:px-8">
        <BackLink to="/ja">日本語</BackLink>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 text-3xl font-extrabold">Bản đồ Nhật Bản</h1>
            <p className="m-0 max-w-[620px] leading-relaxed text-[#3E3A36]">
              Đi qua từng thành phố. Mỗi khu là một chủ đề, có từ vựng và mẫu câu dùng hằng ngày.
            </p>
          </div>
          <FuriToggle />
        </div>
      </Card>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="relative overflow-hidden rounded-[28px] bg-sky">
          <svg viewBox={COUNTRY_VIEW.join(' ')} className="block w-full" aria-hidden="true">
            <rect x="498" y="394" width="116" height="68" rx="12" fill="none" stroke="#111" strokeDasharray="3 3" />
            {COUNTRY_SHAPES.map((p) => {
              const i = STOPS.findIndex((s) => s.pref === p.id)
              const st = i < 0 ? 'idle' : stateOf(i)
              return (
                <path
                  key={p.id}
                  d={p.d}
                  stroke="#5C5751"
                  strokeWidth=".5"
                  strokeLinejoin="round"
                  className={`transition-colors ${st === 'now' ? 'fill-sun' : st === 'done' ? 'fill-pink' : 'fill-paper'}`}
                />
              )
            })}
            {STOPS.slice(0, -1).map((s, i) => (
              <path
                key={s.id}
                ref={(el) => {
                  legs.current[i] = el
                }}
                d={legPath(i)}
                fill="none"
                stroke="#111"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeDasharray={i >= FLIGHT_FROM ? '1 5' : undefined}
              />
            ))}
            {STOPS.map((s) => (
              <g key={s.id}>
                <path d={`M${s.dot}L${s.pin}`} stroke="#111" strokeWidth=".8" opacity=".55" />
                <circle cx={s.dot[0]} cy={s.dot[1]} r="3.2" />
              </g>
            ))}
            <g ref={eika}>
              <circle r="15" stroke="#111" strokeWidth="1.6" className="fill-paper" />
              <g transform="translate(-12 -12)">
                <LogoFace size={24} />
              </g>
            </g>
          </svg>
          {STOPS.map((s, i) => (
            <MapPin
              key={s.id}
              x={((s.pin[0] - VX) / VW) * 100}
              y={((s.pin[1] - VY) / VH) * 100}
              icon={s.icon}
              label={s.name}
              full={CITY_AREAS[s.id] ? s.name : `${s.name}, sắp có`}
              state={stateOf(i)}
              selected={i === at}
              halo={s.id === 'sapporo' ? 'transparent' : '#A9D3FF'}
              onClick={() => {
                setPicked(s.id)
                void setSetting('ja.mapCity', s.id)
              }}
            />
          ))}
        </div>

        <div className="flex flex-col gap-5">
          <Card className="flex flex-col gap-4 px-6 py-6">
            <div className="flex items-center gap-4" aria-live="polite">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] bg-sun">
                <MapIcon icon={stop.icon} size={36} />
              </span>
              <div className="flex flex-col">
                <h2 className="m-0 text-xl font-extrabold">{stop.name}</h2>
                <span className="text-lg font-bold leading-[1.8]">
                  <Furi text={stop.ja} />
                </span>
              </div>
            </div>
            {areas ? (
              <>
                <p className="m-0 text-sm leading-relaxed text-muted">
                  {areas.length} khu theo chủ đề · {areas.reduce((n, a) => n + wordCount(a), 0)} từ · {areas.reduce((n, a) => n + a.patterns.length, 0)} mẫu câu
                  <br />
                  Đã xong {doneCount(stop.id)}/{areas.length} khu
                </p>
                <div>
                  <PillLink to={`/ja/map/${stop.id}`}>Khám phá {stop.name}</PillLink>
                </div>
              </>
            ) : (
              <p className="m-0 text-sm leading-relaxed text-muted">Thành phố này đang được soạn. Bạn chọn Tokyo, Kyoto, Osaka hoặc Sapporo để học trước.</p>
            )}
          </Card>
          <Card className="flex flex-col gap-4 px-6 py-6">
            <div className="flex flex-col gap-1">
              <h2 className="m-0 text-xl font-extrabold">Hộ chiếu của bạn</h2>
              <span className="text-xs text-muted">Học đủ các khu của một thành phố thì nhận dấu mộc. Bạn có {stamps} dấu.</span>
            </div>
            <div className="grid grid-cols-5 gap-x-1 gap-y-3">
              {STOPS.map((s) => {
                const on = cityDone(s.id)
                return (
                  <div key={s.id} className="flex flex-col items-center gap-1 text-center">
                    <span
                      className={`flex h-12 w-12 items-center justify-center rounded-full border-2 ${
                        on ? '-rotate-6 border-ink bg-pink' : 'border-dashed border-[#B9AFA5] text-[#8B8178] [&>svg[stroke]]:stroke-current'
                      }`}
                    >
                      <MapIcon icon={s.icon} size={24} />
                    </span>
                    <span className="text-2xs font-bold leading-tight md:text-3xs">
                      {s.name}
                      <span className="sr-only">{on ? ', đã có dấu mộc' : ', chưa có dấu mộc'}</span>
                    </span>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>
      </div>
      <MapCredit>地球地図日本, 国土地理院.</MapCredit>
    </>
  )
}
