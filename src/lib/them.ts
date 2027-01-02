/**
 * Bài tự thêm: các file .txt trong thư mục bai-tu-them/ (cách viết ở bai-tu-them/README.md).
 * Dòng viết sai bị bỏ qua và ghi vào `themIssues` để báo ở trang chủ, không làm hỏng web.
 * Id của từ lấy từ cấp, bài và chữ gốc, nên sửa nghĩa hay cách đọc không mất tiến độ.
 */
import type { Row } from '../data/en/phrases'
import type { GrammarLesson, GrammarPoint } from './grammar'
import type { Pos, Word } from './ja'
import { toNumeric } from './pinyin'
import type { Hanzi, PySentence, ZhLesson, ZhWord } from './zh'

const load = (files: Record<string, string>) =>
  Object.entries(files)
    .map(([path, text]) => ({ file: path.replace(/^\/bai-tu-them\//, ''), text }))
    .sort((a, b) => a.file.localeCompare(b.file, 'en', { numeric: true }))
const jaFiles = load(import.meta.glob<string>('/bai-tu-them/nhat/*.txt', { query: '?raw', import: 'default', eager: true }))
const zhFiles = load(import.meta.glob<string>('/bai-tu-them/trung/*.txt', { query: '?raw', import: 'default', eager: true }))
const enFiles = load(import.meta.glob<string>('/bai-tu-them/anh/*.txt', { query: '?raw', import: 'default', eager: true }))

export const themIssues: { file: string; line: number; text: string }[] = []

/** Tách theo dấu |, trừ dấu | nằm trong {漢字|かんじ}. Nhận cả dấu ｜ của bàn phím Nhật, Trung. */
const split = (line: string) => (line.match(/(?:\{[^}]*\}|[^|])+|(?<=\|)(?=\||$)/g) ?? []).map((x) => x.trim())

interface Point {
  cells: string[]
  explain: string[]
  examples: { cells: string[]; line: number }[]
}
interface Parsed {
  meta: Record<string, string>
  words: { cells: string[]; line: number }[]
  points: Point[]
}

function parse(file: string, text: string): Parsed {
  const out: Parsed = { meta: {}, words: [], points: [] }
  let section = ''
  text
    .replace(/^\uFEFF/, '')
    .normalize('NFC')
    .split(/\r?\n/)
    .forEach((raw, i) => {
      const line = raw.trim().replace(/｜/g, '|').replace(/｛/g, '{').replace(/｝/g, '}')
      const n = i + 1
      if (!line || line.startsWith('//')) return
      const head = line.match(/^[=＝]{2,}\s*(.+)$/)
      if (head) {
        const name = head[1].toLowerCase()
        section = name.startsWith('từ') ? 'words' : name.startsWith('ngữ') ? 'grammar' : ''
        if (!section) themIssues.push({ file, line: n, text: 'tên phần phải là “Từ vựng” hoặc “Ngữ pháp”' })
      } else if (!section) {
        const m = line.match(/^([^:：|]+)[:：]\s*(.+)$/)
        if (m) out.meta[m[1].trim().toLowerCase()] = m[2]
        else themIssues.push({ file, line: n, text: 'dòng này phải nằm dưới “== Từ vựng” hoặc “== Ngữ pháp”' })
      } else if (section === 'words') out.words.push({ cells: split(line), line: n })
      else if (/^[#＃]/.test(line)) out.points.push({ cells: split(line.replace(/^[#＃]+\s*/, '')), explain: [], examples: [] })
      else {
        const p = out.points[out.points.length - 1]
        if (!p) themIssues.push({ file, line: n, text: 'mẫu ngữ pháp phải bắt đầu bằng dấu #' })
        else if (/^[-–—・]\s/.test(line)) p.examples.push({ cells: split(line.replace(/^[-–—・]\s+/, '')), line: n })
        else p.explain.push(line)
      }
    })
  return out
}

/* ───────── Tiếng Nhật ───────── */

/** Loại từ viết tắt → [loại, nhóm] như trong từ vựng có sẵn */
const JA_TYPE: Record<string, [string, string, Pos]> = {
  n: ['N', '', 'n'],
  v: ['V', '', 'v'],
  v1: ['V', 'I', 'v'],
  v2: ['V', 'II', 'v'],
  v3: ['V', 'III', 'v'],
  a: ['A', '', 'a'],
  ai: ['A', 'い', 'a'],
  ana: ['A', 'な', 'a'],
  adv: ['Adv', '', 'd'],
}

function readJa() {
  const words: Word[] = []
  const pos: Record<string, Pos> = {}
  const grammar: GrammarLesson[] = []
  for (const { file, text } of jaFiles) {
    const m = file.match(/(N[345])-0*(\d+)\.txt$/i)
    if (!m) {
      themIssues.push({ file, line: 0, text: 'tên file phải có dạng N3-40.txt (cấp N5, N4 hoặc N3)' })
      continue
    }
    const [level, number] = [m[1].toUpperCase(), m[2]]
    const p = parse(file, text)
    for (const { cells, line } of p.words) {
      const [word, reading, meaning, type = '', hanviet = ''] = cells
      if (!word || !meaning) {
        themIssues.push({ file, line, text: 'cần đủ: từ | cách đọc | nghĩa' })
        continue
      }
      const t = type ? JA_TYPE[type.toLowerCase()] : undefined
      if (type && !t) themIssues.push({ file, line, text: `không có loại từ “${type}”, hãy dùng N, V1, V2, V3, Ai, Ana hoặc Adv` })
      const id = `them-${level}-${number}-${word}`.toLowerCase()
      if (words.some((w) => w.id === id)) {
        themIssues.push({ file, line, text: `từ “${word}” bị lặp lại` })
        continue
      }
      words.push({ id, level, lesson: number, word, reading: reading === word ? '' : reading, meaning, type: t?.[0] ?? '', group: t?.[1] ?? '', hanviet: hanviet.toUpperCase() })
      if (t) pos[id] = t[2]
    }
    const points: GrammarPoint[] = p.points.map(({ cells: [pattern, meaning = '', form = ''], explain, examples }) => ({
      id: `them-${level}-${number}-${pattern}`.toLowerCase(),
      pattern,
      meaning,
      form,
      explain,
      notes: [],
      dm: 'Bạn tự thêm',
      examples: examples.flatMap(({ cells: [ja, vi], line }) => {
        if (ja && vi) return [{ ja, vi }]
        themIssues.push({ file, line, text: 'ví dụ cần đủ: câu tiếng Nhật | nghĩa' })
        return []
      }),
      make: [],
    }))
    if (!p.words.length) themIssues.push({ file, line: 0, text: 'chưa có từ vựng nào nên bài mới chưa hiện được' })
    grammar.push({ key: `${level}:${number}`, title: p.meta['tên'] ?? '', intro: p.meta['giới thiệu'] ?? '', points, reading: null, drills: [] })
  }
  return { words, pos, grammar }
}
export const themJa = readJa()

/** Ngữ pháp tự thêm: bài mới thì thêm bài, bài đã có thì nối vào cuối. */
export function addGrammar(base: GrammarLesson[]): GrammarLesson[] {
  const out = [...base]
  for (const g of themJa.grammar) {
    const i = out.findIndex((l) => l.key === g.key)
    if (i < 0) {
      if (g.title || g.points.length) out.push(g)
    } else out[i] = { ...out[i], points: [...out[i].points, ...g.points] }
  }
  return out
}

/* ───────── Tiếng Trung ───────── */

const HAN = /\p{Script=Han}/u
const ZH_TYPE: Record<string, string> = { n: 'n', v: 'v', a: 'a', adv: 'd' }
/** "shí táng" → ["shi2", "tang2"]; thanh nhẹ là số 5 */
const syllables = (py: string) =>
  py
    .toLowerCase()
    .replace(/[^\p{L}\d\s:]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((s) => toNumeric(s))
    .map((s) => (/[1-5]$/.test(s) ? s : `${s}5`))

export function addZh(baseWords: ZhWord[], baseHanzi: Record<string, Hanzi>, baseLessons: ZhLesson[]) {
  const words = [...baseWords]
  const hanzi = { ...baseHanzi }
  const lessons = [...baseLessons]
  for (const { file, text } of zhFiles) {
    const m = file.match(/HSK(\d)-0*(\d+)\.txt$/i)
    if (!m) {
      themIssues.push({ file, line: 0, text: 'tên file phải có dạng HSK4-11.txt' })
      continue
    }
    const [level, local] = [Number(m[1]), Number(m[2])]
    const p = parse(file, text)
    const [zh = '', title = ''] = split(p.meta['tên'] ?? '')
    const at = lessons.findIndex((l) => l.level === level && l.local === local)
    // số bài toàn cục của bài tự thêm: 4011 = HSK 4 bài 11, không trùng với bài có sẵn
    const n = at >= 0 ? lessons[at].n : level * 1000 + local
    const ids: string[] = []
    const chars: string[] = []
    for (const { cells, line } of p.words) {
      const [han, py = '', vi, type = '', hanviet = ''] = cells
      const syl = syllables(py)
      const cs = [...(han ?? '')].filter((c) => HAN.test(c))
      if (!han || !vi || syl.length !== cs.length) {
        themIssues.push({ file, line, text: !han || !vi ? 'cần đủ: chữ Hán | pinyin | nghĩa' : `“${han}” có ${cs.length} chữ nhưng pinyin có ${syl.length} âm (mỗi âm cách nhau một dấu cách)` })
        continue
      }
      const old = words.find((w) => w.hanzi === han)
      if (old) {
        themIssues.push({ file, line, text: `“${han}” đã có sẵn trên web ở HSK ${old.level} nên không thêm lần nữa` })
        continue
      }
      const pos = ZH_TYPE[type.toLowerCase()]
      if (type && !pos) themIssues.push({ file, line, text: `không có loại từ “${type}”, hãy dùng N, V, A hoặc Adv` })
      const hv = hanviet.toUpperCase().split(/\s+/)
      const id = `zhthem-${han}`
      ids.push(id)
      words.push({
        id, hanzi: han, trad: '', pinyin: py.replace(/\s+/g, ''), num: syl.join(' '), vi, en: [], pos: pos ? [pos] : [], classifiers: [],
        hanviet: hanviet.toUpperCase(), lesson: n, level, audio: false, order: words.length, extra: false,
      })
      cs.forEach((c, i) => {
        if (hanzi[c]) hanzi[c] = { ...hanzi[c], words: [...hanzi[c].words, han] }
        else {
          chars.push(c)
          hanzi[c] = {
            char: c, trad: '', pinyin: py.trim().split(/\s+/)[i], num: syl[i], hanviet: hv.length === cs.length ? hv[i] : '', ja: '', jaSame: false,
            words: [han], lesson: n, level, strokes: null, extra: false,
          }
        }
      })
    }
    const grammar = p.points.map(({ cells: [pattern, mean], explain, examples }) => ({
      pattern,
      mean,
      explain: explain.join(' '),
      examples: examples.flatMap(({ cells, line }) => {
        const [sentence, py = '', vi] = cells
        const marks = py.replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean)
        const count = [...(sentence ?? '')].filter((c) => HAN.test(c)).length
        if (!sentence || !vi || marks.length !== count) {
          themIssues.push({ file, line, text: vi ? `câu có ${count} chữ nhưng pinyin có ${marks.length} âm` : 'ví dụ cần đủ: câu tiếng Trung | pinyin | nghĩa' })
          return []
        }
        let k = 0
        return [{ zh: sentence, vi, py: [...sentence].map((c): [string, string] => [c, HAN.test(c) ? marks[k++] : '']) as PySentence }]
      }),
    }))
    if (at >= 0) {
      const l = lessons[at]
      lessons[at] = { ...l, words: [...l.words, ...ids], chars: [...l.chars, ...chars], grammar: [...l.grammar, ...grammar] }
    } else if (!ids.length) themIssues.push({ file, line: 0, text: 'chưa có từ vựng nào nên bài mới chưa hiện được' })
    else lessons.push({ n, level, local, zh, title: title || zh, topic: p.meta['chủ đề'] ?? 'Bài tự thêm', grammar, exercises: [], words: ids, chars })
  }
  lessons.sort((a, b) => a.level - b.level || a.local - b.local)
  return { words, hanzi, lessons }
}

/* ───────── Tiếng Anh ───────── */

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export function themEn(taken: string[]): { id: string; name: string; rows: Row[] }[] {
  const ids = new Set(taken)
  const themes: { id: string; name: string; rows: Row[] }[] = []
  for (const { file, text } of enFiles) {
    let name = 'My own phrases'
    const rows: Row[] = []
    text
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .forEach((raw, i) => {
        const line = raw.trim().replace(/｜/g, '|')
        if (!line || line.startsWith('//')) return
        const head = line.match(/^theme\s*:\s*(.+)$/i)
        if (head) {
          name = head[1]
          return
        }
        const [phrase, meaning, example] = split(line)
        const m = example?.match(/^(.*?)\s*\[(.+?)\]\s*(.*)$/)
        if (!phrase || !meaning || !m) {
          themIssues.push({ file, line: i + 1, text: 'cần đủ: cụm từ | nghĩa | câu ví dụ có cụm từ trong [ ]' })
          return
        }
        const id = `them-${slug(phrase)}`
        if (ids.has(id) || ids.has(slug(phrase))) {
          themIssues.push({ file, line: i + 1, text: `“${phrase}” đã có sẵn trên web nên không thêm lần nữa` })
          return
        }
        ids.add(id)
        rows.push([id, phrase, meaning, m[1], m[2], m[3]])
      })
    if (rows.length) themes.push({ id: `them-${slug(name)}-${themes.length}`, name, rows })
  }
  return themes
}
