/** Bản đồ học từ: mỗi thành phố chia thành các khu, mỗi khu một chủ đề (dữ liệu sinh bởi scripts/build_ja_map.mjs). */
import mapRaw from '../data/ja/map.json'
import shapesRaw from '../data/ja/map-shapes.json'
import { useLessonFlags } from './progress'
import type { Pos } from './ja'

export interface MapWord {
  ja: string // có furigana {漢字|かな}
  vi: string
  cls: string // N, V I/II/III, Aい, Aな, Adv
  level?: string
}
export interface MapPattern {
  ja: string // có một chỗ trống "_"
  vi: string
  use: string
  pos: Pos
  fill: { ja: string; vi: string }[]
}
export interface MapTalk {
  who: string
  say: string
  vi: string
  ask: string
  options: { text: string; why: string }[] // câu đầu là câu đúng
  reply?: { ja: string; vi: string }
}
export interface MapArea {
  id: string
  name: string
  ja: string
  ward: string
  icon: string
  theme: string
  short: string
  tip: string
  groups: { name: string; words: MapWord[] }[]
  patterns: MapPattern[]
  talk: MapTalk[]
}
type Point = [number, number]
export interface Shape {
  id: string
  d: string
  box?: number[]
}
export interface Stop {
  id: string
  name: string
  ja: string
  pref: string
  icon: string
  dot: Point // vị trí thật
  pin: Point // chỗ đặt nút
}

export const CITY_AREAS = mapRaw as unknown as Record<string, MapArea[]>
export const COUNTRY_SHAPES = shapesRaw.country as Shape[]
export const CITY_SHAPES = shapesRaw.cities as unknown as Record<string, Shape[]>

/** Thứ tự là tuyến đường đi. Thành phố chưa có trong CITY_AREAS thì hiện "Sắp có". */
export const STOPS: Stop[] = [
  { id: 'narita', name: 'Narita', ja: '{成田|なりた}', pref: '12', icon: 'airplane-landing-01', dot: [484, 309], pin: [552, 212] },
  { id: 'tokyo', name: 'Tokyo', ja: '{東京|とうきょう}', pref: '13', icon: 'train-01', dot: [462, 312], pin: [560, 304] },
  { id: 'hakone', name: 'Hakone', ja: '{箱根|はこね}', pref: '14', icon: 'hot-tube', dot: [446, 325], pin: [468, 400] },
  { id: 'kyoto', name: 'Kyoto', ja: '{京都|きょうと}', pref: '26', icon: 'torii', dot: [366, 328], pin: [352, 262] },
  { id: 'osaka', name: 'Osaka', ja: '{大阪|おおさか}', pref: '27', icon: 'takoyaki', dot: [361, 340], pin: [398, 416] },
  { id: 'hiroshima', name: 'Hiroshima', ja: '{広島|ひろしま}', pref: '34', icon: 'ferry-boat', dot: [285, 345], pin: [280, 262] },
  { id: 'fukuoka', name: 'Fukuoka', ja: '{福岡|ふくおか}', pref: '40', icon: 'shopping-bag-01', dot: [237, 366], pin: [204, 312] },
  { id: 'okinawa', name: 'Okinawa', ja: '{沖縄|おきなわ}', pref: '47', icon: 'beach', dot: [514, 449], pin: [582, 404] },
  { id: 'sapporo', name: 'Sapporo', ja: '{札幌|さっぽろ}', pref: '01', icon: 'snowflake', dot: [500, 82], pin: [553, 48] },
]
export const COUNTRY_VIEW = [156, 8, 468, 466]

/** Khung nhìn, phần biển vẽ dưới các quận, và chỗ đặt nút của từng khu. */
export const CITY_VIEW: Record<string, { view: number[]; sea?: string; pins: Record<string, { pin: Point; dot?: Point }> }> = {
  tokyo: {
    view: [4, 14, 318, 284],
    sea: 'M188 168L300 168L340 186V310H236L200 205Z',
    pins: {
      nerima: { pin: [94, 58] },
      toyosu: { pin: [258, 158] },
      setagaya: { pin: [88, 190] },
      harajuku: { pin: [146, 174] },
      ueno: { pin: [216, 83] },
      shinjuku: { pin: [139, 110] },
      marunouchi: { pin: [189, 146] },
      kichijoji: { pin: [38, 122] },
    },
  },
  kyoto: {
    view: [0, 0, 320, 286],
    pins: {
      higashiyama: { pin: [262, 152], dot: [210, 163] },
      sakyo: { pin: [240, 62] },
      kamigyo: { pin: [168, 84], dot: [176, 112] },
      shimogyo: { pin: [142, 164], dot: [173, 160] },
      fushimi: { pin: [205, 230] },
      ukyo: { pin: [76, 112] },
    },
  },
  osaka: {
    view: [0, 0, 320, 286],
    sea: 'M-5 100L20 98L130 140V230L70 290H-5Z',
    pins: {
      chuo: { pin: [222, 128], dot: [174, 150] },
      naniwa: { pin: [144, 178], dot: [147, 183] },
      konohana: { pin: [72, 118], dot: [72, 142] },
      kita: { pin: [160, 74], dot: [157, 97] },
      tennoji: { pin: [218, 206], dot: [186, 182] },
      minato: { pin: [76, 196], dot: [82, 180] },
    },
  },
  sapporo: {
    view: [0, 0, 320, 286],
    pins: {
      chuo: { pin: [190, 142] },
      kita: { pin: [206, 40] },
      toyohira: { pin: [262, 170], dot: [244, 169] },
      minami: { pin: [110, 205] },
      nishi: { pin: [130, 92] },
      higashi: { pin: [272, 76] },
    },
  },
}

export const stopOf = (id: string | undefined) => STOPS.find((s) => s.id === id)
export const wordCount = (a: MapArea) => a.groups.reduce((n, g) => n + g.words.length, 0)
export const mapFlagId = (city: string, area: string) => `map:ja:${city}:${area}`

/** Khu đã xong (đã nhập vai hết) và thành phố đã đủ dấu mộc. */
export function useMapProgress() {
  const flags = useLessonFlags()
  const areaDone = (city: string, area: string) => !!flags?.get(mapFlagId(city, area))?.mapDone
  const doneCount = (city: string) => (CITY_AREAS[city] ?? []).filter((a) => areaDone(city, a.id)).length
  const cityDone = (city: string) => !!CITY_AREAS[city] && doneCount(city) === CITY_AREAS[city].length
  return { areaDone, doneCount, cityDone }
}
