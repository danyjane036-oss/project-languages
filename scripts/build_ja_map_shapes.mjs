// Tạo src/data/ja/map-shapes.json: hình 47 tỉnh Nhật Bản và các quận của Tokyo, Kyoto, Osaka, Sapporo.
// Chỉ cần chạy lại khi thêm thành phố. Các gói dưới đây không nằm trong package.json của web:
//   mkdir /tmp/geo && cd /tmp/geo && npm i jpn-atlas@1.0.2 @makechart/japanmapadv@0.0.4 topojson-client topojson-simplify d3-geo
//   node scripts/build_ja_map_shapes.mjs /tmp/geo
// Nguồn: jpn-atlas (BSD-3, 国土地理院 地球地図日本); @makechart/japanmapadv (国土数値情報 行政区域, 国土交通省, CC BY 4.0).
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const dir = process.argv[2]
const req = createRequire(`${dir}/`)
const { feature } = req('topojson-client')
const { presimplify, simplify, filter, filterWeight } = req('topojson-simplify')
const { geoPath, geoTransform } = req('d3-geo')
const json = (p) => JSON.parse(readFileSync(`${dir}/node_modules/${p}`, 'utf8'))
const affine = (k, x0, y0, tx = 0, ty = 0) =>
  geoPath(geoTransform({ point(x, y) { this.stream.point((x - x0) * k + tx, (y - y0) * k + ty) } })).digits(1)
/** Khung bao của một vòng (chuỗi path). */
const box = (d) => {
  const n = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)]
  const x = n.map((m) => +m[1])
  const y = n.map((m) => +m[2])
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]
}
const area = (d) => {
  const b = box(d)
  return (b[2] - b[0]) * (b[3] - b[1])
}
const rings = (d) => d.split(/(?=M)/)

const atlas = json('jpn-atlas/japan/japan.json')

// Cả nước. Bỏ các đảo phía đông Hokkaido; Okinawa chỉ lấy đảo chính, phóng to vào khung riêng ở góc dưới bên phải.
let t = simplify(presimplify({ ...atlas, objects: { p: atlas.objects.prefectures } }), 2.2)
t = filter(t, filterWeight(t, 14))
const country = feature(t, t.objects.p).features.map((f) => {
  let r = rings(geoPath().digits(1)(f))
  if (f.id === '01') r = r.filter((q) => box(q)[0] <= 570)
  if (f.id === '47') {
    const main = r.sort((a, b) => area(b) - area(a))[0]
    const b = box(main)
    const cx = (b[0] + b[2]) / 2
    const cy = (b[1] + b[3]) / 2
    r = [main.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${((x - cx) * 2.7 + 532).toFixed(1)},${((y - cy) * 2.7 + 432).toFixed(1)}`)]
  }
  return { id: f.id, d: r.join('') }
})

/** Gộp các mảnh cùng mã, kèm khung bao của mảnh lớn nhất để vẽ hình riêng của quận. */
function wards(features, path) {
  const m = new Map()
  for (const f of features) {
    const id = String(f.id ?? f.properties.code)
    m.set(id, (m.get(id) ?? '') + path(f))
  }
  return [...m].map(([id, d]) => ({ id, d, box: box(rings(d).sort((a, b) => area(b) - area(a))[0]).map((v) => Math.round(v)) }))
}

let tk = {
  ...atlas,
  objects: {
    w: {
      type: 'GeometryCollection',
      geometries: atlas.objects.municipalities.geometries.filter((g) => /^13(1|203|204|210|219|208|228|229|221|222|206|214|215|211|209|224|225|223)/.test(g.id)),
    },
  },
}
tk = simplify(presimplify(tk), 0.004)
const cities = { tokyo: wards(feature(tk, tk.objects.w).features, affine(30, 457.868, 307.6726, 20, 20)) }

// Mỗi thành phố được phóng vào khung 320 × 286.
for (const [city, pref, re, k, x0, y0] of [
  ['kyoto', '26', /^261/, 1.4545, 625, 690],
  ['osaka', '27', /^271[0-2]/, 1, 470, 545],
  ['sapporo', '01', /^011/, 5.82, 186, 363],
]) {
  const m = json(`@makechart/japanmapadv/map/prefecture/${pref}.json`)
  const geometries = m.objects.ward.geometries.filter((g) => re.test(g.id ?? g.properties.code))
  cities[city] = wards(feature(m, { type: 'GeometryCollection', geometries }).features, affine(k, x0, y0))
}

const out = JSON.stringify({ country, cities })
writeFileSync(new URL('../src/data/ja/map-shapes.json', import.meta.url), out + '\n')
console.log(country.length, 'tỉnh;', Object.entries(cities).map(([c, w]) => `${c} ${w.length} quận`).join(', '), `; ${out.length} byte`)
