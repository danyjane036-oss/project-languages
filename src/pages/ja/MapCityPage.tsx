import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { LogoFace } from '../../components/Mascot'
import { BackLink, Card, PillLink } from '../../components/ui'
import { FuriToggle } from '../../components/topics'
import { Furi, MapCredit, MapIcon, MapPin, Mixed, type PinState } from '../../components/map'
import { useSetting } from '../../lib/hooks'
import { setSetting } from '../../lib/db'
import { CITY_AREAS, CITY_SHAPES, CITY_VIEW, stopOf, useMapProgress, wordCount } from '../../lib/map'
import Placeholder from '../Placeholder'

export default function MapCityPage() {
  const { city = '' } = useParams()
  // key: đổi thành phố thì bỏ lựa chọn khu cũ
  return CITY_AREAS[city] ? <City key={city} city={city} /> : <Placeholder lang="404" />
}

function City({ city }: { city: string }) {
  const stop = stopOf(city)!
  const areas = CITY_AREAS[city]
  const { view, sea, pins } = CITY_VIEW[city]
  const [vx, vy, vw, vh] = view
  const saved = useSetting(`ja.mapArea.${city}`, areas[0].id)
  const [picked, setPicked] = useState<string | null>(null)
  const area = areas.find((a) => a.id === (picked ?? saved)) ?? areas[0]
  const { areaDone, doneCount } = useMapProgress()
  const n = doneCount(city)
  const pct = ([x, y]: [number, number]) => ({ left: `${((x - vx) / vw) * 100}%`, top: `${((y - vy) / vh) * 100}%` })
  const stateOf = (id: string): PinState => (id === area.id ? 'now' : areaDone(city, id) ? 'done' : 'idle')

  return (
    <>
      <Card className="flex flex-col gap-4 px-6 py-6 sm:px-8">
        <BackLink to="/ja/map">Bản đồ Nhật Bản</BackLink>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="m-0 flex flex-wrap items-baseline gap-x-3 text-3xl font-extrabold">
              {stop.name}
              <span className="text-2xl font-bold">
                <Furi text={stop.ja} />
              </span>
            </h1>
            <p className="m-0 leading-relaxed text-[#3E3A36]">
              Mỗi khu là một chủ đề.{' '}
              {n === areas.length ? `Bạn đã nhận dấu mộc ${stop.name}.` : n ? `Bạn đã xong ${n}/${areas.length} khu.` : `Học đủ ${areas.length} khu thì nhận dấu mộc ${stop.name}.`}
            </p>
          </div>
          <FuriToggle />
        </div>
      </Card>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="relative overflow-hidden rounded-[28px] bg-line">
          <svg viewBox={view.join(' ')} className="block w-full" aria-hidden="true">
            {sea && <path d={sea} className="fill-sky" />}
            {CITY_SHAPES[city].map((w) => {
              const a = areas.find((x) => x.ward === w.id)
              const st = a ? stateOf(a.id) : 'idle'
              return (
                <path
                  key={w.id}
                  d={w.d}
                  stroke="#5C5751"
                  strokeWidth=".7"
                  strokeLinejoin="round"
                  className={`transition-colors ${st === 'now' ? 'fill-sun' : st === 'done' ? 'fill-pink' : 'fill-paper'}`}
                />
              )
            })}
            {areas.map((a) => {
              const { pin, dot } = pins[a.id]
              return (
                dot && (
                  <g key={a.id}>
                    <path d={`M${dot}L${pin}`} stroke="#111" strokeWidth=".7" opacity=".55" />
                    <circle cx={dot[0]} cy={dot[1]} r="2.4" />
                  </g>
                )
              )
            })}
          </svg>
          {areas.map((a) => (
            <MapPin
              key={a.id}
              x={((pins[a.id].pin[0] - vx) / vw) * 100}
              y={((pins[a.id].pin[1] - vy) / vh) * 100}
              icon={a.icon}
              label={a.short}
              full={`${a.name}: ${a.theme}`}
              state={stateOf(a.id)}
              selected={a.id === area.id}
              halo="#FBF8F5"
              onClick={() => {
                setPicked(a.id)
                void setSetting(`ja.mapArea.${city}`, a.id)
              }}
            />
          ))}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -mt-9 ml-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-ink bg-paper transition-all duration-700 ease-in-out motion-reduce:transition-none lg:-mt-12 lg:ml-3 lg:h-11 lg:w-11"
            style={pct(pins[area.id].pin)}
          >
            <LogoFace size={26} />
          </span>
        </div>

        <div className="flex flex-col gap-5">
          <Card className="flex flex-col gap-4 px-6 py-6">
            <div className="flex items-center gap-4" aria-live="polite">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] bg-sun">
                <MapIcon icon={area.icon} size={36} />
              </span>
              <div className="flex flex-col">
                <h2 className="m-0 text-xl font-extrabold">{area.theme}</h2>
                <span className="text-lg font-bold leading-[1.8]">
                  <Furi text={area.ja} /> <span className="text-sm text-muted">{area.name}</span>
                </span>
              </div>
            </div>
            <p className="m-0 text-sm leading-relaxed">
              <Mixed text={area.tip} />
            </p>
            <p className="m-0 text-xs leading-relaxed text-muted">
              {wordCount(area)} từ vựng · {area.patterns.length} mẫu câu · {area.talk.length} tình huống nhập vai
            </p>
            <div>
              <PillLink to={`/ja/map/${city}/${area.id}`}>{areaDone(city, area.id) ? 'Ôn lại khu này' : 'Vào học'}</PillLink>
            </div>
          </Card>
          <Card className="flex flex-col gap-4 px-6 py-6">
            <h2 className="m-0 text-xl font-extrabold">Tất cả chủ đề</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {areas.map((a) => (
                <Link
                  key={a.id}
                  to={`/ja/map/${city}/${a.id}`}
                  className="flex min-h-16 flex-col gap-1.5 rounded-[18px] border-2 border-line bg-white p-3 no-underline hover:border-ink"
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-2xl ${areaDone(city, a.id) ? 'bg-pink' : 'bg-sand'}`}>
                    <MapIcon icon={a.icon} size={22} />
                  </span>
                  <span className="text-sm font-extrabold leading-tight md:text-xs">{a.theme}</span>
                  <span className="text-xs text-muted md:text-2xs">
                    {a.name} · {wordCount(a)} từ{areaDone(city, a.id) ? ' · đã xong' : ''}
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
      <MapCredit>{city === 'tokyo' ? '地球地図日本, 国土地理院.' : '国土数値情報（行政区域）, 国土交通省 (CC BY 4.0), đã đơn giản hóa.'}</MapCredit>
    </>
  )
}
