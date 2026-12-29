// Tạo src/data/ja/map.json (từ vựng, mẫu câu, nhập vai theo từng khu) từ scripts/ja/map/<thành phố>.txt.
// Chạy: node scripts/build_ja_map.mjs
//
// Cú pháp file .txt (furigana viết {漢字|かな}):
//   @ id :: tên :: tên tiếng Nhật :: mã quận :: icon :: chủ đề :: tên ngắn trên bản đồ
//   tip <một câu giới thiệu khu>
//   # tên nhóm từ
//   từ=nghĩa=loại từ; từ=nghĩa=loại từ
//   P câu có chỗ trống _ :: nghĩa có chỗ trống _ :: cách dùng :: màu chỗ trống (n/v/a) :: từ=nghĩa / từ=nghĩa
//   T người nói :: câu họ nói (có thể trống) :: nghĩa :: tình huống
//   + câu đúng :: nghĩa        - câu sai :: giải thích        R câu đáp lại :: nghĩa
import { readFileSync, writeFileSync } from 'node:fs'

const root = new URL('..', import.meta.url)
const read = (p) => readFileSync(new URL(p, root), 'utf8')
const plain = (t) => t.replace(/\{([^|}]+)\|[^}]+\}/g, '$1')
const kana = (t) => t.replace(/\{[^|}]+\|([^}]+)\}/g, '$1')

const level = {}
const vocab = JSON.parse(read('src/data/ja/vocab.json'))
for (const l of ['N3', 'N4', 'N5'])
  for (const v of vocab) if (v.level === l) for (const w of v.word.split(/[・/、]/)) level[w.trim()] = l

function parse(city) {
  const areas = []
  let area, group, talk
  read(`scripts/ja/map/${city}.txt`).split('\n').forEach((raw, i) => {
    const line = raw.trim()
    if (!line) return
    const need = (ok) => {
      if (!ok) throw new Error(`${city}.txt:${i + 1}: ${line}`)
    }
    const kind = line.startsWith('tip ') ? 'tip' : /^[@#PT+\-R] /.test(line) ? line[0] : 'w'
    const p = line.slice(kind.length).trim().split(' :: ')
    for (const m of line.matchAll(/\{([^{}]*)\}/g)) need(/^[^|]+\|[ぁ-んー]+$/.test(m[1]))
    if (kind === '@') {
      need(p.length === 7)
      const [id, name, ja, ward, icon, theme, short] = p
      areas.push((area = { id, name, ja, ward, icon, theme, short, tip: '', groups: [], patterns: [], talk: [] }))
    } else if (kind === 'tip') area.tip = p[0]
    else if (kind === '#') area.groups.push((group = { name: p[0], words: [] }))
    else if (kind === 'P') {
      need(p.length === 5 && p[0].split('_').length === 2 && p[1].split('_').length === 2)
      const [ja, vi, use, pos, fill] = p
      area.patterns.push({
        ja,
        vi,
        use,
        pos,
        fill: fill.split(' / ').map((f) => {
          const x = f.split('=')
          need(x.length === 2)
          return { ja: x[0], vi: x[1] }
        }),
      })
    } else if (kind === 'T') {
      need(p.length === 4)
      area.talk.push((talk = { who: p[0], say: p[1], vi: p[2], ask: p[3], options: [] }))
    } else if (kind === '+' || kind === '-') {
      need(p.length === 2 && (kind === '+') === (talk.options.length === 0))
      talk.options.push({ text: p[0], why: p[1] })
    } else if (kind === 'R') talk.reply = { ja: p[0], vi: p[1] }
    else
      for (const w of line.split('; ')) {
        const x = w.split('=')
        need(x.length === 3)
        const [ja, vi, cls] = x
        const l = level[plain(ja)] ?? level[plain(ja).replace(/^お/, '')] ?? level[kana(ja)]
        group.words.push({ ja, vi, cls, ...(l && { level: l }) })
      }
  })
  return areas
}

const out = Object.fromEntries(['tokyo', 'kyoto', 'osaka', 'sapporo'].map((c) => [c, parse(c)]))
writeFileSync(new URL('src/data/ja/map.json', root), JSON.stringify(out, null, 1) + '\n')
for (const [c, areas] of Object.entries(out))
  console.log(c, areas.length, 'khu', areas.flatMap((a) => a.groups.flatMap((g) => g.words)).length, 'từ', areas.flatMap((a) => a.patterns).length, 'mẫu câu')
