import { useState, type ReactNode } from 'react'
import { db, type Clip, type Lang } from '../lib/db'
import { cleanUrl, hostOf, useClips } from '../lib/corner'
import { DownIcon, ErrorText, Field, MoreButton, OutIcon, Pill, PlusIcon, Undo } from './corner-parts'
import { Card, LANG_COLOR } from './ui'

const VI = {
  jump: 'Link và ghi chú',
  links: 'Link tài liệu',
  linksSub: 'Trang web, video, file bạn tìm được.',
  notes: 'Ghi chú',
  notesSub: 'Điều cần nhớ, mẹo, câu hỏi để tra sau.',
  addLink: 'Thêm link',
  addNote: 'Thêm ghi chú',
  urlHint: 'Dán link vào đây',
  name: 'Tên (không bắt buộc)',
  nameHint: 'Để trống thì lấy tên trang web',
  memo: 'Ghi thêm (không bắt buộc)',
  memoHint: 'Ví dụ: hay ở phút 5, bài đọc dễ',
  body: 'Nội dung',
  bodyHint: 'Dòng đầu tiên sẽ in đậm làm tiêu đề',
  badUrl: 'Link này chưa đúng. Hãy dán cả địa chỉ, ví dụ https://tadoku.org',
  badNote: 'Bạn chưa ghi gì.',
  save: 'Lưu',
  cancel: 'Hủy',
  pin: 'Ghim lên đầu',
  unpin: 'Bỏ ghim',
  pinned: 'Đã ghim',
  edit: 'Sửa',
  del: 'Xóa',
  more: 'Thao tác khác',
  deleted: 'Đã xóa.',
  undo: 'Hoàn tác',
  all: 'Xem tất cả',
  less: 'Thu gọn',
  noLinks: 'Chưa có link nào.',
  noNotes: 'Chưa có ghi chú nào.',
}
const EN: typeof VI = {
  jump: 'Links and notes',
  links: 'Links',
  linksSub: 'Sites, videos and files you came across.',
  notes: 'Notes',
  notesSub: 'Things to remember, tips, questions to look up.',
  addLink: 'Add a link',
  addNote: 'Add a note',
  urlHint: 'Paste a link here',
  name: 'Name (optional)',
  nameHint: 'Leave empty to use the site name',
  memo: 'Comment (optional)',
  memoHint: 'For example: great from minute 5',
  body: 'Note',
  bodyHint: 'The first line becomes the title',
  badUrl: 'That link does not look right. Paste the full address, such as https://youglish.com',
  badNote: 'The note is empty.',
  save: 'Save',
  cancel: 'Cancel',
  pin: 'Pin to top',
  unpin: 'Unpin',
  pinned: 'Pinned',
  edit: 'Edit',
  del: 'Delete',
  more: 'More actions',
  deleted: 'Deleted.',
  undo: 'Undo',
  all: 'See all',
  less: 'Show fewer',
  noLinks: 'No links yet.',
  noNotes: 'No notes yet.',
}
const textOf = (lang: Lang) => (lang === 'en' ? EN : VI)
const ANCHOR = 'links-notes'
const SHOWN = 3

/** Nút ở đầu trang, nhảy xuống phần link và ghi chú. */
export function CornerJump({ lang }: { lang: Lang }) {
  return (
    <Pill className="self-start" onClick={() => document.getElementById(ANCHOR)?.scrollIntoView({ block: 'start' })}>
      {textOf(lang).jump} <DownIcon />
    </Pill>
  )
}

/** Hai thẻ "Link tài liệu" và "Ghi chú" của một ngoại ngữ. */
export function Corner({ lang }: { lang: Lang }) {
  return (
    <div id={ANCHOR} className="flex scroll-mt-4 flex-wrap items-start gap-5">
      <ClipCard lang={lang} kind="link" />
      <ClipCard lang={lang} kind="note" />
    </div>
  )
}

function ClipCard({ lang, kind }: { lang: Lang; kind: Clip['kind'] }) {
  const t = textOf(lang)
  const link = kind === 'link'
  const clips = useClips(lang, kind)
  const [form, setForm] = useState<Clip | 'new' | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const [gone, setGone] = useState<Clip | null>(null)
  const list = clips ?? []

  const save = async (v: Pick<Clip, 'title' | 'text' | 'url'>) => {
    if (form && form !== 'new') await db.clips.update(form.id, v)
    else await db.clips.add({ id: crypto.randomUUID(), lang, kind, at: Date.now(), ...v })
    setForm(null)
    setGone(null)
  }
  const actions = (c: Clip) =>
    open === c.id && (
      <div className="flex flex-wrap gap-2">
        <Pill
          onClick={() => {
            void db.clips.update(c.id, { pinned: !c.pinned })
            setOpen(null)
          }}
        >
          {c.pinned ? t.unpin : t.pin}
        </Pill>
        <Pill
          onClick={() => {
            setForm(c)
            setOpen(null)
          }}
        >
          {t.edit}
        </Pill>
        <Pill
          tone="pink"
          onClick={async () => {
            await db.clips.delete(c.id)
            setGone(c)
            setOpen(null)
            setForm((f) => (f === c ? null : f))
          }}
        >
          {t.del}
        </Pill>
      </div>
    )
  const tail = (c: Clip) => (
    <>
      {c.pinned && <span className="shrink-0 rounded-full bg-sun px-2.5 py-0.5 text-xs font-extrabold">{t.pinned}</span>}
      <MoreButton open={open === c.id} label={`${t.more}: ${c.title}`} onClick={() => setOpen((o) => (o === c.id ? null : c.id))} />
    </>
  )

  return (
    <Card className="flex min-w-0 flex-[1_1_min(100%,440px)] flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-[1_1_200px] flex-col">
          <h2 className="m-0 text-xl font-extrabold">{link ? t.links : t.notes}</h2>
          <span className="text-sm text-muted">{link ? t.linksSub : t.notesSub}</span>
        </div>
        {!form && (
          <Pill tone="dark" onClick={() => setForm('new')}>
            <PlusIcon /> {link ? t.addLink : t.addNote}
          </Pill>
        )}
      </div>

      {form && (
        <FormBox key={form === 'new' ? 'new' : form.id}>
          {link ? (
            <LinkForm t={t} from={form === 'new' ? undefined : form} onSave={save} onCancel={() => setForm(null)} />
          ) : (
            <NoteForm t={t} lang={lang} from={form === 'new' ? undefined : form} onSave={save} onCancel={() => setForm(null)} />
          )}
        </FormBox>
      )}
      {gone && (
        <Undo
          text={t.deleted}
          action={t.undo}
          onClick={async () => {
            await db.clips.put(gone)
            setGone(null)
          }}
        />
      )}
      {clips && !list.length && !form && <p className="m-0 text-sm text-muted">{link ? t.noLinks : t.noNotes}</p>}

      {list.length > 0 && (
        <ul className={`m-0 flex list-none flex-col p-0 ${link ? '' : 'gap-3'}`}>
          {(all ? list : list.slice(0, SHOWN)).map((c) =>
            link ? (
              <li key={c.id} className="flex flex-col gap-2 border-t-2 border-[#ECE6DF] py-2.5">
                <div className="flex items-center gap-2">
                  <a href={c.url} target="_blank" rel="noreferrer" className="flex min-w-0 flex-1 items-center gap-3 no-underline">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: LANG_COLOR[lang] }}>
                      <OutIcon />
                    </span>
                    <span className="flex min-w-0 flex-col [overflow-wrap:anywhere]">
                      <b className="font-extrabold leading-snug">{c.title}</b>
                      {c.text && <span className="text-sm text-muted">{c.text}</span>}
                      {hostOf(c.url!) !== c.title && <span className="text-xs text-[#5C5751]">{hostOf(c.url!)}</span>}
                    </span>
                  </a>
                  {tail(c)}
                </div>
                {actions(c)}
              </li>
            ) : (
              <li key={c.id} className="flex flex-col gap-1.5 rounded-[20px] border-2 border-line bg-white pb-4 pl-5 pr-2 pt-2">
                <div className="flex items-center gap-2">
                  <h3 className={`m-0 min-w-0 flex-1 text-base font-extrabold leading-snug [overflow-wrap:anywhere] ${noteFont(lang)}`}>{c.title}</h3>
                  {tail(c)}
                </div>
                {c.text && <p className={`m-0 whitespace-pre-line pr-3 text-sm leading-relaxed text-[#3E3A36] [overflow-wrap:anywhere] ${noteFont(lang)}`}>{c.text}</p>}
                <span className="text-xs text-[#5C5751]">{new Date(c.at).toLocaleDateString(lang === 'en' ? 'en-GB' : 'vi-VN')}</span>
                {actions(c)}
              </li>
            ),
          )}
        </ul>
      )}
      {list.length > SHOWN && (
        <Pill className="self-start" onClick={() => setAll((x) => !x)}>
          {all ? t.less : `${t.all} (${list.length})`}
        </Pill>
      )}
    </Card>
  )
}

/** Ghi chú trộn tiếng Việt với chữ Hán: chữ Việt giữ Nunito, chữ Hán lấy font của ngôn ngữ. */
const noteFont = (lang: Lang) => (lang === 'zh' ? "[font-family:Nunito,'Noto_Sans_SC',sans-serif]" : '')

function FormBox({ children }: { children: ReactNode }) {
  return <div className="rounded-[22px] bg-sand p-4 sm:p-5">{children}</div>
}

interface FormProps {
  t: typeof VI
  from?: Clip
  onSave: (v: Pick<Clip, 'title' | 'text' | 'url'>) => void
  onCancel: () => void
}

function Buttons({ t, onCancel }: { t: typeof VI; onCancel: () => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Pill tone="dark" submit>
        {t.save}
      </Pill>
      <Pill onClick={onCancel}>{t.cancel}</Pill>
    </div>
  )
}

function LinkForm({ t, from, onSave, onCancel }: FormProps) {
  const [url, setUrl] = useState(from?.url ?? '')
  const [title, setTitle] = useState(from?.title ?? '')
  const [text, setText] = useState(from?.text ?? '')
  const [bad, setBad] = useState(false)
  return (
    <form
      className="flex flex-col gap-3.5"
      onSubmit={(e) => {
        e.preventDefault()
        const u = cleanUrl(url)
        if (!u) return setBad(true)
        onSave({ url: u, title: title.trim() || hostOf(u), text: text.trim() })
      }}
    >
      <Field
        label="Link"
        url
        autoFocus
        value={url}
        placeholder={t.urlHint}
        onChange={(v) => {
          setUrl(v)
          setBad(false)
        }}
      />
      {bad && <ErrorText>{t.badUrl}</ErrorText>}
      <Field label={t.name} value={title} placeholder={t.nameHint} onChange={setTitle} />
      <Field label={t.memo} value={text} placeholder={t.memoHint} onChange={setText} />
      <Buttons t={t} onCancel={onCancel} />
    </form>
  )
}

function NoteForm({ t, lang, from, onSave, onCancel }: FormProps & { lang: Lang }) {
  const [body, setBody] = useState(from ? [from.title, from.text].filter(Boolean).join('\n') : '')
  const [bad, setBad] = useState(false)
  return (
    <form
      className="flex flex-col gap-3.5"
      onSubmit={(e) => {
        e.preventDefault()
        const [title, ...rest] = body.trim().split('\n')
        if (!title) return setBad(true)
        onSave({ title: title.trim(), text: rest.join('\n').trim() })
      }}
    >
      <Field
        label={t.body}
        rows={5}
        autoFocus
        value={body}
        placeholder={t.bodyHint}
        className={noteFont(lang)}
        onChange={(v) => {
          setBody(v)
          setBad(false)
        }}
      />
      {bad && <ErrorText>{t.badNote}</ErrorText>}
      <Buttons t={t} onCancel={onCancel} />
    </form>
  )
}
