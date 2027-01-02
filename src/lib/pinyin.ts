export const MARKS: Record<string, string> = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }

/** Bỏ dấu, trả về dạng số: nǐhǎo → ni3hao3 (dùng để so đáp án). */
export function toNumeric(py: string): string {
  const out: string[] = []
  for (const raw of py.toLowerCase().replace(/[''·\s]/g, ' ').split(' ')) {
    if (!raw) continue
    let tone = 0
    let s = ''
    for (const ch of raw.normalize('NFC')) {
      let found = false
      for (const [base, marks] of Object.entries(MARKS)) {
        const k = marks.indexOf(ch)
        if (k >= 0) {
          s += base
          tone = k + 1
          found = true
          break
        }
      }
      if (!found) {
        if (/[1-5]/.test(ch)) {
          s += ch
          tone = -1
        } else s += ch
      }
    }
    out.push(tone > 0 ? s + tone : s)
  }
  return out.join('')
}
