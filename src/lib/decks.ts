import { db, getSetting, type Card } from './db'
import { findCardId, listFinds } from './corner'
import { applyEdit, exampleOf, getLesson, kanji as kanjiDb, kanjiGroups, lessons, topics, vocab, type Example } from './ja'
import type { WordEdit } from './db'
import { grammarLessons, type GrammarPoint } from './grammar'
import { hanzi, lessonName, lessonView, zhWordClassText, wordsOfLesson, zhLesson, zhWord, zhWords, type ZhWord } from './zh'

/* ───────── Tiếng Trung ───────── */

function zhWordItem(w: ZhWord): Item {
  return {
    cardId: `z:${w.id}`,
    lang: 'zh',
    kind: 'vocab',
    front: w.hanzi,
    reading: w.pinyin,
    readings: [w.num],
    num: w.num,
    audio: w.audio,
    meaning: w.vi,
    hanviet: w.hanviet,
    sub: [zhWordClassText(w), w.trad && `phồn thể ${w.trad}`, w.classifiers.length ? `lượng từ ${w.classifiers.join('、')}` : '', lessonName(w.lesson)].filter(Boolean).join(' · '),
    extra: w.extra,
  }
}

function hanziItem(ch: string): Item | undefined {
  const h = hanzi[ch]
  if (!h) return undefined
  return {
    cardId: `h:${ch}`,
    lang: 'zh',
    kind: 'kanji',
    front: ch,
    reading: h.pinyin,
    readings: [h.num],
    num: h.num,
    meaning: zhWords
      .filter((w) => w.hanzi.includes(ch))
      .slice(0, 3)
      .map((w) => `${w.hanzi} (${w.vi})`)
      .join(' · '),
    hanviet: h.hanviet,
    sub: h.ja ? (h.jaSame ? `= kanji ${h.ja}` : `kanji tiếng Nhật: ${h.ja}`) : '',
    extra: h.extra,
  }
}

function zhItemFromCardId(id: string): Item | undefined {
  if (id.startsWith('h:')) return hanziItem(id.slice(2))
  const w = zhWord(id.slice(2))
  return w ? zhWordItem(w) : undefined
}


/** Một thẻ flashcard hiển thị được (từ vựng, kanji hoặc mẫu ngữ pháp). */
export interface Item {
  cardId: string
  lang: 'ja' | 'zh'
  kind: 'vocab' | 'kanji' | 'grammar'
  /** Tiếng Trung: pinyin dạng số (zhong1 guo2) + có ghi âm cả từ hay không */
  num?: string
  audio?: boolean
  front: string // chữ hiển thị (kanji / từ)
  reading: string // cách đọc chuẩn (kana); với kanji: âm On/Kun đầu tiên
  readings: string[] // các cách đọc chấp nhận khi gõ
  meaning: string
  hanviet: string
  sub?: string // dòng phụ (loại từ, On/Kun…)
  example?: Example
  /** Từ hoặc câu tự ghi ở "Từ và câu bên ngoài" */
  own?: 'word' | 'sentence'
  /** Tiếng Trung: phần thêm, không có trong danh sách từ mới của sách */
  extra?: boolean
}

export interface DeckInfo {
  id: string
  name: string
  group: string
  count: number
}

const cleanReading = (s: string) =>
  s
    .replace(/[（(].*?[)）]/g, '')
    .replace(/「.*?」/g, '')
    .replace(/[～〜~\s・.\-]/g, '')
    .trim()

function vocabItem(w: (typeof vocab)[number], edits: Map<string, WordEdit>): Item {
  const e = applyEdit(w, edits)
  const reading = e.reading && !/[a-z]/i.test(e.reading) ? e.reading : e.word
  return {
    cardId: `v:${w.id}`,
    lang: 'ja',
    kind: 'vocab',
    front: e.word,
    reading,
    readings: reading.split(/[/／、,]/).map(cleanReading).filter(Boolean),
    meaning: e.meaning,
    hanviet: e.hanviet,
    sub: [e.type, e.group && `nhóm ${e.group}`, `${w.level} · bài ${w.lesson}`].filter(Boolean).join(' · '),
    example: exampleOf(w.word),
  }
}

function kanjiItem(ch: string): Item | undefined {
  const k = kanjiDb[ch]
  if (!k) return undefined
  const readings = [...k.on, ...k.kun].map((r) => cleanReading(r.split('.')[0])).filter(Boolean)
  return {
    cardId: `k:${ch}`,
    lang: 'ja',
    kind: 'kanji',
    front: ch,
    reading: k.on[0] ?? k.kun[0]?.replace(/[.-]/g, '') ?? '',
    readings,
    meaning: k.words
      .slice(0, 3)
      .map((w) => `${w.word} (${w.meaning})`)
      .join(' · '),
    hanviet: k.hanviet,
    sub: `On: ${k.on.join('、') || '—'}   Kun: ${k.kun.join('、') || '—'}`,
  }
}

function topicItems(id: string, edits: Map<string, WordEdit>): Item[] {
  const t = topics.find((x) => x.id === id)
  if (!t) return []
  return t.words.map((w) => {
    const e = applyEdit(w, edits)
    const reading = e.reading || e.word
    return {
      cardId: `v:${w.id}`,
      lang: 'ja' as const,
      kind: 'vocab' as const,
      front: e.word,
      reading,
      readings: [cleanReading(reading)],
      meaning: e.meaning,
      hanviet: e.hanviet,
      sub: t.name,
    }
  })
}

/** Mẫu ngữ pháp: thẻ "g:<id mẫu>", chỉ có khi bạn bấm "Chưa nhớ" ở bài ngữ pháp. */
export const grammarCardId = (p: Pick<GrammarPoint, 'id'>) => `g:${p.id}`
const grammarItems = new Map(
  grammarLessons.flatMap((l) =>
    l.points.map((p): [string, Item] => [
      grammarCardId(p),
      {
        cardId: grammarCardId(p),
        lang: 'ja',
        kind: 'grammar',
        front: p.pattern,
        reading: p.pattern,
        readings: [],
        meaning: p.meaning,
        hanviet: '',
        sub: [p.form, l.key.replace(':', ' · bài ')].filter(Boolean).join(' | '),
        example: p.examples[0],
      },
    ]),
  ),
)

const byId = new Map(vocab.map((w) => [w.id, w]))

/** Tìm thẻ hiển thị từ id thẻ (dùng cho bộ "đến hạn" và "đánh dấu sao"). */
export function itemFromCardId(id: string, edits: Map<string, WordEdit>): Item | undefined {
  if (id.startsWith('k:')) return kanjiItem(id.slice(2))
  if (id.startsWith('g:')) return grammarItems.get(id)
  if (!id.startsWith('v:')) return undefined
  const wid = id.slice(2)
  const w = byId.get(wid)
  if (w) return vocabItem(w, edits)
  for (const t of topics) {
    if (wid.startsWith(t.id + '-')) return topicItems(t.id, edits).find((i) => i.cardId === id)
  }
  return undefined
}

export async function videoWordItems(): Promise<Item[]> {
  const vids = await db.videos.toArray()
  const out: Item[] = []
  const seen = new Set<string>()
  for (const v of vids)
    for (const w of v.words) {
      if (seen.has(w.word)) continue
      seen.add(w.word)
      const reading = w.reading || w.word
      out.push({
        cardId: `v:vid-${w.word}`,
        lang: 'ja',
        kind: 'vocab',
        front: w.word,
        reading,
        readings: [cleanReading(reading)],
        meaning: w.meaning,
        hanviet: '',
        sub: `Từ video · ${v.title || v.channel}`,
      })
    }
  return out
}

/** Từ và câu tự ghi ở trang từ vựng. */
async function findItems(lang: 'ja' | 'zh'): Promise<Item[]> {
  return (await listFinds(lang)).map((f) => ({
    cardId: findCardId(f),
    lang,
    kind: 'vocab',
    own: f.kind,
    front: f.text,
    reading: f.reading,
    readings: lang === 'ja' ? f.reading.split(/[/／、,]/).map(cleanReading).filter(Boolean) : [],
    meaning: f.meaning,
    hanviet: '',
    sub: f.source,
  }))
}

/** Lấy danh sách thẻ của một bộ. */
export async function loadDeck(deck: string, edits: Map<string, WordEdit>, cards: Map<string, Card>): Promise<Item[]> {
  const [kind, ...rest] = deck.split(':')
  const arg = rest.join(':')
  const now = Date.now()
  switch (kind) {
    case 'zl':
      return wordsOfLesson(Number(arg), await getSetting('zh.showExtra', true)).map(zhWordItem)
    case 'zc': {
      const l = zhLesson(Number(arg))
      return (l ? lessonView(l, await getSetting('zh.showExtra', true)).chars : []).map(hanziItem).filter((x): x is Item => !!x)
    }
    case 'mine':
      return findItems('ja')
    case 'zmine':
      return findItems('zh')
    case 'zstar':
    case 'zdue': {
      const own = new Map((await findItems('zh')).map((i) => [i.cardId, i]))
      return [...cards.values()]
        .filter((c) => c.lang === 'zh' && c.kind !== 'writing' && (kind === 'zstar' ? c.starred : c.state !== 'new' && c.due <= now))
        .sort((a, b) => a.due - b.due)
        .map((c) => own.get(c.id) ?? zhItemFromCardId(c.id))
        .filter((x): x is Item => !!x)
    }
    case 'l':
      return (getLesson(arg)?.words ?? []).map((w) => vocabItem(w, edits))
    case 'lk':
      return (getLesson(arg)?.kanji ?? []).map(kanjiItem).filter((x): x is Item => !!x)
    case 'kg':
      return (kanjiGroups.find((g) => g.id === arg)?.kanji ?? []).map(kanjiItem).filter((x): x is Item => !!x)
    case 't':
      return topicItems(arg, edits)
    case 'video':
      return videoWordItems()
    case 'star': {
      const own = new Map((await findItems('ja')).map((i) => [i.cardId, i]))
      return [...cards.values()]
        .filter((c) => c.starred)
        .map((c) => own.get(c.id) ?? itemFromCardId(c.id, edits))
        .filter((x): x is Item => !!x)
    }
    case 'due':
    default: {
      const extra = new Map([...(await videoWordItems()), ...(await findItems('ja'))].map((i) => [i.cardId, i]))
      return [...cards.values()]
        .filter((c) => c.lang === 'ja' && c.state !== 'new' && c.due <= now)
        .sort((a, b) => a.due - b.due)
        .map((c) => extra.get(c.id) ?? itemFromCardId(c.id, edits))
        .filter((x): x is Item => !!x)
    }
  }
}

export function deckName(deck: string): string {
  const [kind, ...rest] = deck.split(':')
  const arg = rest.join(':')
  switch (kind) {
    case 'zl':
      return `${lessonName(Number(arg))} · Từ vựng`
    case 'zc':
      return `${lessonName(Number(arg))} · Chữ Hán`
    case 'zdue':
      return 'Tiếng Trung · thẻ đến hạn'
    case 'zstar':
      return 'Tiếng Trung · đánh dấu sao'
    case 'l':
      return `Từ vựng ${arg.replace(':', ' · Bài ')}`
    case 'lk':
      return `Kanji ${arg.replace(':', ' · Bài ')}`
    case 'kg': {
      const g = kanjiGroups.find((x) => x.id === arg)
      return `Kanji ${g?.level} · nhóm ${g?.name}`
    }
    case 't':
      return topics.find((t) => t.id === arg)?.name ?? 'Chủ đề'
    case 'mine':
      return 'Từ và câu bên ngoài'
    case 'zmine':
      return 'Tiếng Trung · từ và câu bên ngoài'
    case 'video':
      return 'Từ lưu từ video'
    case 'star':
      return 'Thẻ đánh dấu sao'
    default:
      return 'Thẻ đến hạn ôn'
  }
}

export function zhDecks(showExtra = true): DeckInfo[] {
  const out: DeckInfo[] = []
  const ns = [...new Set(zhWords.map((w) => w.lesson))].sort((a, b) => a - b)
  for (const n of ns) {
    const l = zhLesson(n)
    out.push({ id: `zl:${n}`, name: `Bài ${l?.local ?? n} · ${l?.title ?? ''}`, group: `HSK ${l?.level ?? 1} · Từ vựng`, count: wordsOfLesson(n, showExtra).length })
  }
  for (const n of ns) {
    const l = zhLesson(n)
    const chars = l ? lessonView(l, showExtra).chars : []
    if (chars.length) out.push({ id: `zc:${n}`, name: `Bài ${l!.local} · ${l!.title}`, group: `HSK ${l!.level} · Chữ Hán`, count: chars.length })
  }
  return out
}

export function allDecks(): DeckInfo[] {
  const out: DeckInfo[] = []
  for (const l of lessons) {
    out.push({ id: `l:${l.key}`, name: `Bài ${l.number}`, group: `Từ vựng ${l.level}`, count: l.words.length })
  }
  for (const l of lessons) {
    if (l.kanji.length) out.push({ id: `lk:${l.key}`, name: `Bài ${l.number}`, group: `Kanji ${l.level} theo bài`, count: l.kanji.length })
  }
  for (const g of kanjiGroups) {
    if (g.level === 'N5') out.push({ id: `kg:${g.id}`, name: `Nhóm ${g.name}`, group: 'Kanji N5 theo nhóm', count: g.kanji.length })
    // N3: chữ Soumatome đã có trong từng bài; nhóm Kanji 700 và chữ thêm thì học theo nhóm
    if (g.level === 'N3' && !g.id.startsWith('n3-sou-'))
      out.push({ id: `kg:${g.id}`, name: g.name, group: 'Kanji N3 thêm (Kanji 700)', count: g.kanji.length })
  }
  for (const t of topics) out.push({ id: `t:${t.id}`, name: t.name, group: 'Chủ đề', count: t.words.length })
  return out
}
