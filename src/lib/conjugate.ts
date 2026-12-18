/**
 * Chia động từ tiếng Nhật, theo bảng "Chia thể Động Từ" trong Drive.
 * Làm việc song song trên dạng chữ (có kanji) và cách đọc (kana).
 */

export type Group = 'I' | 'II' | 'III'

export type Form =
  | 'masu'
  | 'dict'
  | 'te'
  | 'ta'
  | 'nai'
  | 'nakatta'
  | 'potential'
  | 'imperative'
  | 'prohibitive'
  | 'volitional'
  | 'ba'
  | 'nakereba'
  | 'passive'
  | 'causative'

export const FORMS: { id: Form; name: string; hint: string }[] = [
  { id: 'dict', name: 'Thể từ điển (る)', hint: 'Vます → Vる' },
  { id: 'te', name: 'Thể て', hint: 'い・ち・り→って · に・び・み→んで · き→いて · ぎ→いで · し→して' },
  { id: 'ta', name: 'Thể た', hint: 'giống thể て, đổi て→た, で→だ' },
  { id: 'nai', name: 'Thể ない', hint: 'Nhóm I: cột い→cột あ + ない (い→わ)' },
  { id: 'nakatta', name: 'Thể なかった', hint: 'Vない → Vなかった' },
  { id: 'potential', name: 'Thể khả năng', hint: 'Nhóm I: cột え + る · Nhóm II: られる' },
  { id: 'volitional', name: 'Thể ý chí', hint: 'Nhóm I: cột お + う · Nhóm II: よう' },
  { id: 'imperative', name: 'Thể mệnh lệnh', hint: 'Nhóm I: cột え · Nhóm II: ろ' },
  { id: 'prohibitive', name: 'Thể cấm đoán', hint: 'Vる + な' },
  { id: 'ba', name: 'Thể điều kiện ば', hint: 'Nhóm I: cột え + ば · Nhóm II: れば' },
  { id: 'nakereba', name: 'Điều kiện phủ định', hint: 'Vない → Vなければ' },
  { id: 'passive', name: 'Thể bị động', hint: 'Nhóm I: cột あ + れる · Nhóm II: られる' },
  { id: 'causative', name: 'Thể sai khiến', hint: 'Nhóm I: cột あ + せる · Nhóm II: させる' },
]

const ROWS: Record<string, string[]> = {
  // [あ, い, う, え, お]
  う: ['わ', 'い', 'う', 'え', 'お'],
  く: ['か', 'き', 'く', 'け', 'こ'],
  ぐ: ['が', 'ぎ', 'ぐ', 'げ', 'ご'],
  す: ['さ', 'し', 'す', 'せ', 'そ'],
  つ: ['た', 'ち', 'つ', 'て', 'と'],
  ぬ: ['な', 'に', 'ぬ', 'ね', 'の'],
  ぶ: ['ば', 'び', 'ぶ', 'べ', 'ぼ'],
  む: ['ま', 'み', 'む', 'め', 'も'],
  る: ['ら', 'り', 'る', 'れ', 'ろ'],
}
const I_TO_U: Record<string, string> = Object.fromEntries(Object.entries(ROWS).map(([u, r]) => [r[1], u]))

const E_ROW = 'えけげせぜてでねへべぺめれ'
const I_ROW = 'いきぎしじちぢにひびぴみり'

/** Động từ nhóm II có gốc cột い (ngoại lệ, theo bảng của bạn). Dạng ます. */
const II_I_STEM = [
  '起きます', '見ます', '降ります', '浴びます', '着ます', '借ります', '足ります', 'できます', '出来ます', 'います',
  '居ます', '落ちます', '信じます', '生きます', '過ぎます', '閉じます', '似ます', '煮ます', '感じます', '伸びます',
  '飽きます', '下ります', '延びます', '用います',
]
/** Động từ nhóm I có đuôi -eる / -iる (ngoại lệ). Dạng từ điển. */
const I_RU = [
  '帰る', '入る', '走る', '知る', '切る', '要る', '減る', '限る', '参る', '喋る', 'しゃべる', '滑る', '握る', '照る',
  '蹴る', '焦る', '練る', '湿る', '茂る', '散る', '混じる', '交じる', '遮る', '嘲る', '覆る', '捻る', '陥る',
]

export interface Verb {
  word: string // dạng từ điển, có kanji nếu có
  reading: string // dạng từ điển bằng kana
  group: Group
  /** Nhóm ghi trong file, nếu khác với nhóm tự xác định. */
  sheetGroup?: string
}

const lastKana = (s: string) => s.slice(-1)

/** Làm sạch chữ trong file: bỏ 「...」, (~を), chọn dạng đầu trong "A/B". */
export function cleanVerbText(s: string) {
  return s
    .replace(/「[^」]*」/g, '')
    .replace(/[（(][^)）]*[~～〜][^)）]*[)）]/g, '')
    .replace(/\s/g, '')
    .split(/[/／]/)[0]
}

function normalizeGroup(g: string): Group | undefined {
  const t = g.replace(/Nhóm\s*/i, '').trim()
  if (t === 'I' || t === 'II' || t === 'III') return t
  return undefined
}

/** Từ một dòng trong file (dạng ます hoặc từ điển) tạo ra động từ dạng từ điển. */
export function toVerb(rawWord: string, rawReading: string, sheetGroup: string): Verb | null {
  let word = cleanVerbText(rawWord)
  let reading = cleanVerbText(rawReading || rawWord)
  // Cách đọc lỗi (có chữ Latin) hoặc khác dạng với chữ (ます / từ điển): dùng chữ.
  if (/[a-z]/i.test(reading) || word.endsWith('ます') !== reading.endsWith('ます')) reading = word
  const sg = normalizeGroup(sheetGroup)

  // Danh từ + (する): 研究(する)
  const suru = /[（(]する[)）]$/
  if (suru.test(word) || suru.test(reading)) {
    word = word.replace(suru, '') + 'する'
    reading = reading.replace(suru, '') + 'する'
    return { word, reading, group: 'III', sheetGroup: sg && sg !== 'III' ? sheetGroup : undefined }
  }

  let group: Group
  if (word.endsWith('ます')) {
    const masuWord = word
    const stemW = word.slice(0, -2)
    const stemR = reading.endsWith('ます') ? reading.slice(0, -2) : stemW
    if (masuWord.endsWith('来ます')) {
      // 来ます, 持って来ます
      return {
        word: masuWord.slice(0, -2) + 'る',
        reading: stemR.slice(0, -1) + 'くる',
        group: 'III',
        sheetGroup: sg && sg !== 'III' ? sheetGroup : undefined,
      }
    }
    if (stemW.endsWith('し') && (stemW === 'し' || /(?:[一-鿿]{2,}|[ァ-ヶーをし])し$/.test(stemW))) {
      // します, 食事します, コピーします
      group = 'III'
      word = stemW.slice(0, -1) + 'する'
      reading = stemR.slice(0, -1) + 'する'
      return { word, reading, group, sheetGroup: sg && sg !== group ? sheetGroup : undefined }
    }
    const last = lastKana(stemR)
    if (E_ROW.includes(last) || II_I_STEM.includes(masuWord)) {
      group = 'II'
      word = stemW + 'る'
      reading = stemR + 'る'
    } else if (I_TO_U[last]) {
      group = 'I'
      word = stemW.slice(0, -1) + (I_TO_U[lastKana(stemW)] ?? I_TO_U[last])
      reading = stemR.slice(0, -1) + I_TO_U[last]
    } else {
      return null
    }
  } else {
    if (word.endsWith('する') || word === 'する') {
      return { word, reading, group: 'III', sheetGroup: sg && sg !== 'III' ? sheetGroup : undefined }
    }
    if (word.endsWith('来る') || (reading.endsWith('くる') && sg === 'III')) {
      return { word, reading, group: 'III' }
    }
    if (sg === 'III' && /^[\u4e00-\u9fff]+$/.test(word)) {
      // danh từ ghi nhóm III nhưng thiếu する: 想像 → 想像する
      return { word: word + 'する', reading: reading + 'する', group: 'III' }
    }
    const last = lastKana(reading)
    if (!ROWS[last]) return null
    if (last === 'る') {
      const prev = reading.slice(-2, -1)
      const ruVerb = E_ROW.includes(prev) || I_ROW.includes(prev)
      group = ruVerb && !I_RU.includes(word) && !I_RU.includes(reading) ? 'II' : 'I'
    } else {
      group = 'I'
    }
  }
  return { word, reading, group, sheetGroup: sg && sg !== group ? sheetGroup : undefined }
}

function conjOne(dict: string, group: Group, form: Form, isKana: boolean, iku: boolean): string {
  if (group === 'III') {
    const kuru = !dict.endsWith('する')
    if (kuru) {
      const base = dict.slice(0, -2)
      const k = isKana ? { ku: 'く', ki: 'き', ko: 'こ' } : { ku: '来', ki: '来', ko: '来' }
      const map: Record<Form, string> = {
        masu: `${k.ki}ます`, dict: `${k.ku}る`, te: `${k.ki}て`, ta: `${k.ki}た`, nai: `${k.ko}ない`,
        nakatta: `${k.ko}なかった`, potential: `${k.ko}られる`, imperative: `${k.ko}い`, prohibitive: `${k.ku}るな`,
        volitional: `${k.ko}よう`, ba: `${k.ku}れば`, nakereba: `${k.ko}なければ`, passive: `${k.ko}られる`,
        causative: `${k.ko}させる`,
      }
      return base + map[form]
    }
    const base = dict.slice(0, -2)
    const map: Record<Form, string> = {
      masu: 'します', dict: 'する', te: 'して', ta: 'した', nai: 'しない', nakatta: 'しなかった', potential: 'できる',
      imperative: 'しろ', prohibitive: 'するな', volitional: 'しよう', ba: 'すれば', nakereba: 'しなければ',
      passive: 'される', causative: 'させる',
    }
    return base + map[form]
  }
  if (group === 'II') {
    const s = dict.slice(0, -1)
    const map: Record<Form, string> = {
      masu: 'ます', dict: 'る', te: 'て', ta: 'た', nai: 'ない', nakatta: 'なかった', potential: 'られる',
      imperative: 'ろ', prohibitive: 'るな', volitional: 'よう', ba: 'れば', nakereba: 'なければ', passive: 'られる',
      causative: 'させる',
    }
    return s + map[form]
  }
  // Nhóm I
  const u = lastKana(dict)
  const s = dict.slice(0, -1)
  const r = ROWS[u]
  const aru = dict === 'ある' || dict === '有る'
  const teMap: Record<string, string> = { う: 'って', つ: 'って', る: 'って', む: 'んで', ぶ: 'んで', ぬ: 'んで', く: 'いて', ぐ: 'いで', す: 'して' }
  const te = iku ? 'って' : teMap[u]
  const ta = te.replace('て', 'た').replace('で', 'だ')
  const nai = aru ? null : r[0] + 'ない'
  switch (form) {
    case 'masu':
      return s + r[1] + 'ます'
    case 'dict':
      return dict
    case 'te':
      return s + te
    case 'ta':
      return s + ta
    case 'nai':
      return aru ? 'ない' : s + nai
    case 'nakatta':
      return aru ? 'なかった' : s + r[0] + 'なかった'
    case 'potential':
      return s + r[3] + 'る'
    case 'imperative':
      return s + r[3]
    case 'prohibitive':
      return dict + 'な'
    case 'volitional':
      return s + r[4] + 'う'
    case 'ba':
      return s + r[3] + 'ば'
    case 'nakereba':
      return aru ? 'なければ' : s + r[0] + 'なければ'
    case 'passive':
      return s + r[0] + 'れる'
    case 'causative':
      return s + r[0] + 'せる'
  }
}

export function conjugate(v: Verb, form: Form): { word: string; reading: string } {
  const iku = v.word.endsWith('行く') || v.reading === 'いく'
  return {
    word: conjOne(v.word, v.group, form, false, iku),
    reading: conjOne(v.reading, v.group, form, true, iku),
  }
}

/** Câu trả lời đúng nếu khớp dạng chữ hoặc cách đọc (bỏ khoảng trắng). */
export function checkAnswer(v: Verb, form: Form, answer: string) {
  const a = answer.replace(/\s|　/g, '')
  const c = conjugate(v, form)
  return a === c.word || a === c.reading
}
