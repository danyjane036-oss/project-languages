import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Blob } from '../components/Mascot'
import { ArrowDot, BackLink, Card, LANG_COLOR } from '../components/ui'
import { db, logActivity, type Video } from '../lib/db'
import { PODCAST_CHANNELS } from '../lib/links'

/* Kiểu tối thiểu cho YouTube IFrame API */
interface YTPlayer {
  getCurrentTime(): number
  seekTo(s: number, allow: boolean): void
  setPlaybackRate(r: number): void
  playVideo(): void
  pauseVideo(): void
  destroy(): void
}
declare global {
  interface Window {
    YT?: { Player: new (el: HTMLElement, opts: object) => YTPlayer }
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<void> | null = null
function loadYT(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve()
  apiPromise ??= new Promise((res) => {
    window.onYouTubeIframeAPIReady = () => res()
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    document.head.appendChild(s)
  })
  return apiPromise
}

export function parseVideoId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/) ?? url.match(/^([\w-]{11})$/)
  return m ? m[1] : null
}

async function fetchTitle(url: string): Promise<{ title?: string; author?: string }> {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`)
    if (!r.ok) return {}
    const j = await r.json()
    return { title: j.title, author: j.author_name }
  } catch {
    return {}
  }
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export default function ListeningPage() {
  const videos = useLiveQuery(() => db.videos.orderBy('addedAt').reverse().toArray(), [])
  const [sel, setSel] = useState<number | null>(null)
  const [url, setUrl] = useState('')
  const [level, setLevel] = useState('N4')
  const [err, setErr] = useState('')
  const [filter, setFilter] = useState<'all' | Video['status']>('all')
  const current = videos?.find((v) => v.id === sel) ?? videos?.[0]

  async function add(e: React.FormEvent) {
    e.preventDefault()
    const id = parseVideoId(url.trim())
    if (!id) return setErr('Không nhận ra link YouTube này.')
    setErr('')
    const meta = await fetchTitle(`https://www.youtube.com/watch?v=${id}`)
    const newId = await db.videos.add({
      videoId: id,
      url: url.trim(),
      title: meta.title ?? `Video ${id}`,
      channel: meta.author ?? '',
      level,
      status: 'new',
      notes: '',
      words: [],
      listens: 0,
      addedAt: Date.now(),
    })
    setSel(newId as number)
    setUrl('')
  }

  const list = (videos ?? []).filter((v) => filter === 'all' || v.status === filter)

  return (
    <>
      <Card className="flex flex-wrap items-center justify-between gap-5 px-8 py-6">
        <div className="flex items-center gap-4">
          <Blob color={LANG_COLOR.zh} size={64} />
          <div className="flex flex-col gap-1">
            <BackLink to="/ja">日本語</BackLink>
            <h1 className="m-0 text-3xl font-extrabold">Luyện nghe · Podcast</h1>
          </div>
        </div>
        <form onSubmit={add} className="flex flex-[1_1_420px] flex-wrap justify-end gap-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Dán link YouTube…"
            aria-label="Link YouTube"
            className="min-w-[260px] flex-1 rounded-full border-2 border-line bg-white px-5 py-3 outline-none focus:border-ink"
          />
          <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Cấp độ" className="rounded-full border-2 border-line bg-white px-3">
            {['N5', 'N4', 'N3', 'N2'].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          <button className="rounded-full bg-ink px-6 py-3 font-bold text-white">Thêm video</button>
          {err && <span className="w-full text-right text-sm font-bold text-[#C0384E]">{err}</span>}
        </form>
      </Card>

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-5">
          {current ? (
            <Player key={current.id} v={current} />
          ) : (
            <Card className="flex flex-col items-start gap-3 px-8 py-10">
              <span className="text-xl font-extrabold">Chưa có video nào</span>
              <span className="text-muted">Mở một kênh bên phải, chọn một tập podcast, copy link rồi dán vào ô phía trên.</span>
            </Card>
          )}
        </div>
        <div className="flex flex-[1_1_300px] flex-col gap-5">
          <Card className="flex flex-col gap-3 px-5 py-5">
            <div className="flex items-center justify-between">
              <span className="lbl">Danh sách</span>
              <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="rounded-full bg-sand px-3 py-1 text-sm font-bold">
                <option value="all">Tất cả</option>
                <option value="new">Chưa nghe</option>
                <option value="watching">Đang nghe</option>
                <option value="done">Đã xong</option>
              </select>
            </div>
            {list.map((v) => (
              <button
                key={v.id}
                onClick={() => setSel(v.id!)}
                className={`flex gap-3 rounded-2xl p-2 text-left ${current?.id === v.id ? 'bg-sand' : 'hover:bg-paper'}`}
              >
                <img src={`https://i.ytimg.com/vi/${v.videoId}/mqdefault.jpg`} alt="" className="h-14 w-24 shrink-0 rounded-xl object-cover" />
                <span className="flex min-w-0 flex-col">
                  <span className="line-clamp-2 text-sm font-bold">{v.title}</span>
                  <span className="text-xs text-muted">
                    {v.level} · {v.status === 'done' ? '✓ xong' : v.status === 'watching' ? 'đang nghe' : 'mới'} · {v.listens} lượt
                  </span>
                </span>
              </button>
            ))}
            {list.length === 0 && <span className="text-sm text-muted">Trống.</span>}
          </Card>
          <Card className="flex flex-col gap-2 px-5 py-5">
            <span className="lbl">Kênh gợi ý</span>
            {PODCAST_CHANNELS.map((c) => (
              <a key={c.name} href={c.search} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-2xl px-2 py-2 font-bold no-underline hover:bg-paper">
                {c.name} <span>↗</span>
              </a>
            ))}
            <Link to="/vocab?deck=video" className="mt-2 inline-flex items-center gap-2 text-sm font-bold no-underline">
              Ôn từ đã lưu từ video <ArrowDot small />
            </Link>
          </Card>
        </div>
      </div>
    </>
  )
}

function Player({ v }: { v: Video }) {
  const box = useRef<HTMLDivElement>(null)
  const player = useRef<YTPlayer | null>(null)
  const [rate, setRate] = useState(1)
  const [a, setA] = useState<number | null>(null)
  const [b, setB] = useState<number | null>(null)
  const [notes, setNotes] = useState(v.notes)
  const [w, setW] = useState({ word: '', reading: '', meaning: '' })

  useEffect(() => {
    let cancelled = false
    loadYT().then(() => {
      if (cancelled || !box.current || !window.YT) return
      const el = document.createElement('div')
      box.current.innerHTML = ''
      box.current.appendChild(el)
      player.current = new window.YT.Player(el, {
        videoId: v.videoId,
        width: '100%',
        height: '100%',
        playerVars: { rel: 0, modestbranding: 1, cc_load_policy: 1 },
        events: {
          onStateChange: (e: { data: number }) => {
            if (e.data === 1 && v.status === 'new') db.videos.update(v.id!, { status: 'watching' })
          },
        },
      })
    })
    return () => {
      cancelled = true
      player.current?.destroy()
      player.current = null
    }
  }, [v.videoId, v.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // vòng lặp A–B
  useEffect(() => {
    if (a == null || b == null) return
    const t = setInterval(() => {
      const p = player.current
      if (p && p.getCurrentTime() >= b) p.seekTo(a, true)
    }, 200)
    return () => clearInterval(t)
  }, [a, b])

  const now = () => player.current?.getCurrentTime() ?? 0
  const btn = 'rounded-full px-4 py-2 text-sm font-bold'

  return (
    <>
      <Card className="flex flex-col gap-4 px-5 py-5">
        <div ref={box} className="aspect-video w-full overflow-hidden rounded-[20px] bg-ink" />
        <div className="flex flex-wrap items-center gap-2">
          <button className={`${btn} bg-sand`} onClick={() => player.current?.seekTo(Math.max(0, now() - 5), true)}>
            ⟲ 5 giây
          </button>
          <div className="flex rounded-full bg-sand p-1">
            {[0.75, 0.9, 1, 1.25].map((r) => (
              <button
                key={r}
                onClick={() => {
                  setRate(r)
                  player.current?.setPlaybackRate(r)
                }}
                className={`rounded-full px-3 py-1 text-sm font-bold ${rate === r ? 'bg-ink text-white' : ''}`}
              >
                {r}×
              </button>
            ))}
          </div>
          <button className={`${btn} ${a != null ? 'bg-sun' : 'bg-sand'}`} onClick={() => setA(now())}>
            A {a != null && fmt(a)}
          </button>
          <button className={`${btn} ${b != null ? 'bg-sun' : 'bg-sand'}`} onClick={() => a != null && setB(Math.max(now(), a + 1))}>
            B {b != null && fmt(b)}
          </button>
          {(a != null || b != null) && (
            <button
              className={`${btn} text-muted`}
              onClick={() => {
                setA(null)
                setB(null)
              }}
            >
              Bỏ lặp
            </button>
          )}
          <span className="flex-1" />
          <button
            className={`${btn} ${v.status === 'done' ? 'bg-mint' : 'bg-ink text-white'}`}
            onClick={async () => {
              await db.videos.update(v.id!, { status: 'done', listens: v.listens + 1 })
              await logActivity('ja', 'listening', 1, 10)
            }}
          >
            {v.status === 'done' ? `✓ Nghe thêm lượt nữa (${v.listens})` : 'Đánh dấu đã nghe xong (+10)'}
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="text-lg font-extrabold">{v.title}</span>
            <span className="text-sm text-muted">
              {v.channel} · {v.level}
            </span>
          </div>
          <button
            onClick={() => confirm('Xoá video này khỏi danh sách?') && db.videos.delete(v.id!)}
            className="text-sm font-bold text-muted underline"
          >
            Xoá
          </button>
        </div>
      </Card>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-5">
        <Card className="flex flex-col gap-3 px-6 py-6">
          <span className="lbl">Ghi chú</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={() => db.videos.update(v.id!, { notes })}
            rows={7}
            placeholder="Tóm tắt nội dung, câu hay, chỗ nghe chưa ra…"
            className="w-full resize-y rounded-[18px] border-2 border-line bg-white px-4 py-3 font-jp outline-none focus:border-ink"
          />
          <span className="text-xs text-muted">Tự lưu khi bạn bấm ra ngoài.</span>
        </Card>
        <Card className="flex flex-col gap-3 px-6 py-6">
          <span className="lbl">Từ mới trong video · {v.words.length}</span>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (!w.word.trim()) return
              await db.videos.update(v.id!, { words: [...v.words, { word: w.word.trim(), reading: w.reading.trim(), meaning: w.meaning.trim() }] })
              setW({ word: '', reading: '', meaning: '' })
            }}
            className="grid grid-cols-[1fr_1fr_1.3fr_auto] gap-2"
          >
            {(['word', 'reading', 'meaning'] as const).map((f) => (
              <input
                key={f}
                value={w[f]}
                onChange={(e) => setW({ ...w, [f]: e.target.value })}
                placeholder={f === 'word' ? 'Từ' : f === 'reading' ? 'Cách đọc' : 'Nghĩa'}
                className="min-w-0 rounded-full border-2 border-line bg-white px-3 py-2 font-jp text-sm outline-none focus:border-ink"
              />
            ))}
            <button className="rounded-full bg-ink px-3 text-sm font-bold text-white">＋</button>
          </form>
          {v.words.map((x, i) => (
            <div key={i} className="flex items-center gap-3 border-b border-[#ECE6DF] py-1.5 text-sm">
              <span className="min-w-[80px] font-jp text-base font-bold">{x.word}</span>
              <span className="min-w-[80px] font-jp text-muted">{x.reading}</span>
              <span className="flex-1">{x.meaning}</span>
              <button onClick={() => db.videos.update(v.id!, { words: v.words.filter((_, j) => j !== i) })} className="text-muted" aria-label="Xoá từ">
                ✕
              </button>
            </div>
          ))}
          <span className="text-xs text-muted">Các từ này được đưa vào bộ flashcard “Từ lưu từ video”.</span>
        </Card>
      </div>
    </>
  )
}
