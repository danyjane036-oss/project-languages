import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { Blob } from '../../components/Mascot'
import { ArrowDot, BackLink, Card, LANG_COLOR } from '../../components/ui'
import { FuriSelect, MarkText, Quiz, StarButton } from '../../components/topics'
import { similarGroups, starredEntry, useStars, type Level, type SimilarGroup } from '../../lib/topics'

const LEVELS: { id: Level; note: string; color: string }[] = [
  { id: 'N5', note: 'Trợ từ, mời rủ, thứ tự thời gian', color: LANG_COLOR.ja },
  { id: 'N4', note: 'Cho nhận, điều kiện, mục đích, phỏng đoán', color: LANG_COLOR.mix },
  { id: 'N3', note: 'So sánh lại với mẫu N4, N5 đã học', color: LANG_COLOR.zh },
]
const ORDER: Record<string, number> = { N5: 0, N4: 1, N3: 2 }

export default function SimilarPage() {
  const { level } = useParams()
  const lv = LEVELS.find((l) => l.id === level?.toUpperCase())
  return lv ? <LevelView level={lv.id} /> : <Home />
}

function Head({ back, children }: { back: { to: string; label: string }; children?: ReactNode }) {
  return (
    <Card className="flex flex-col gap-4 px-6 py-6 sm:px-8">
      <div className="flex items-center gap-4">
        <Blob color={LANG_COLOR.mix} size={64} />
        <div className="flex flex-col gap-1">
          <BackLink to={back.to}>{back.label}</BackLink>
          <h1 className="m-0 text-3xl font-extrabold">Ngữ pháp tương đồng</h1>
        </div>
      </div>
      {children}
    </Card>
  )
}

function Home() {
  const stars = useStars()
  const list = stars
    .map(starredEntry)
    .filter((x) => !!x)
    .sort((a, b) => ORDER[a.level] - ORDER[b.level])
  return (
    <>
      <Head back={{ to: '/ja', label: '日本語' }}>
        <p className="m-0 max-w-[640px] leading-relaxed text-[#3E3A36]">
          Các mẫu ngữ pháp dễ nhầm được đặt cạnh nhau để so sánh. Phần N3 có nhắc lại mẫu N4, N5 giống nghĩa để bạn thấy chỗ khác.
        </p>
      </Head>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
        {LEVELS.map((l) => {
          const gs = similarGroups.filter((g) => g.level === l.id)
          return (
            <Link key={l.id} to={`/ja/similar/${l.id}`} className="card flex flex-col gap-3 px-6 py-6 no-underline transition-transform hover:-translate-y-0.5">
              <div className="flex items-center gap-3">
                <span className="h-11 w-11 shrink-0 rounded-full" style={{ background: l.color }} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-2xl font-extrabold">{l.id}</span>
                  <span className="text-[13px] text-muted">{gs.length} nhóm so sánh</span>
                </span>
                <ArrowDot small />
              </div>
              <span className="text-sm text-[#3E3A36]">{l.note}</span>
              <div className="flex flex-wrap gap-1.5">
                {gs.map((g) => (
                  <span key={g.id} className="rounded-full bg-sand px-2.5 py-1 font-jp text-xs font-bold">
                    {g.title}
                  </span>
                ))}
              </div>
            </Link>
          )
        })}
      </div>
      <Card className="flex flex-col gap-3 px-4 py-6 sm:px-8">
        <div className="flex flex-col gap-1">
          <span className="lbl">Ngữ pháp đánh sao · {list.length}</span>
          <span className="text-sm text-muted">
            Những mẫu bạn thấy khó hoặc muốn học lại. Bấm nút sao ở ngữ pháp trong từng bài hoặc ở các nhóm so sánh để thêm vào đây.
          </span>
        </div>
        {list.length === 0 ? (
          <p className="m-0 rounded-2xl bg-sand px-4 py-3 text-sm text-muted">Chưa có ngữ pháp nào được đánh sao.</p>
        ) : (
          <div className="flex flex-col">
            {list.map((e) => (
              <div key={e.id} className="flex items-center gap-3 border-b border-[#ECE6DF] py-3 last:border-0">
                <StarButton id={e.id} />
                <Link to={e.to} className="flex min-w-0 flex-1 flex-col no-underline">
                  <span className="font-jp text-lg font-bold">{e.pattern}</span>
                  <span className="text-sm">{e.meaning}</span>
                  <span className="text-xs font-bold text-muted">
                    {e.level} · {e.where}
                  </span>
                </Link>
                <ArrowDot small />
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  )
}

function LevelView({ level }: { level: Level }) {
  const groups = similarGroups.filter((g) => g.level === level)
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [hash])
  return (
    <>
      <Head back={{ to: '/ja/similar', label: 'Ngữ pháp tương đồng' }}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Chọn cấp độ">
            {LEVELS.map((l) => (
              <Link
                key={l.id}
                role="tab"
                aria-selected={l.id === level}
                to={`/ja/similar/${l.id}`}
                className={`rounded-[18px] border-2 px-5 py-2 text-center text-lg font-extrabold no-underline ${
                  l.id === level ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'
                }`}
              >
                {l.id}
              </Link>
            ))}
          </div>
          <FuriSelect />
        </div>
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <a key={g.id} href={`#${g.id}`} className="rounded-full bg-sand px-3 py-1.5 font-jp text-sm font-bold no-underline hover:bg-line">
              {g.title}
            </a>
          ))}
        </div>
      </Head>
      {groups.map((g) => (
        <GroupCard key={g.id} g={g} />
      ))}
    </>
  )
}

function GroupCard({ g }: { g: SimilarGroup }) {
  const [quiz, setQuiz] = useState(false)
  return (
    <Card className="flex flex-col gap-4 px-4 py-6 sm:px-8">
      <h2 id={g.id} className="m-0 scroll-mt-4 font-jp text-2xl font-bold">{g.title}</h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
        {g.items.map((it) => (
          <div key={it.id} className="flex flex-col gap-2 rounded-[22px] border-2 border-line bg-white p-4">
            <div className="flex items-start gap-2">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="rounded-2xl bg-mint px-3 py-1 font-jp text-lg font-bold">{it.pattern}</span>
                  {it.level !== g.level && (
                    <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-extrabold text-muted">đã học ở {it.level}</span>
                  )}
                </span>
                <span className="font-extrabold">→ {it.meaning}</span>
              </div>
              <StarButton id={`sim:${it.id}`} />
            </div>
            <span className="text-sm leading-relaxed text-[#3E3A36]">{it.use}</span>
            <div className="rounded-2xl bg-sand px-3 py-2">
              <div className="text-[17px] leading-[1.9]">
                <MarkText text={it.ex.ja} />
              </div>
              <div className="text-xs text-muted">{it.ex.vi}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1.5 rounded-[22px] bg-sun/60 px-5 py-4">
        <span className="lbl !text-ink">Khác nhau ở đâu</span>
        <ul className="m-0 flex flex-col gap-1.5 pl-5 leading-relaxed">
          {g.diff.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </div>
      {g.quiz.length > 0 &&
        (quiz ? (
          <Quiz items={g.quiz} />
        ) : (
          <button onClick={() => setQuiz(true)} className="self-start rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-[#2a2a2a]">
            Luyện nhanh · {g.quiz.length} câu
          </button>
        ))}
    </Card>
  )
}
