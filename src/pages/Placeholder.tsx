import { Blob } from '../components/Mascot'
import { Card, LANG_COLOR, PillLink } from '../components/ui'

const TEXT = {
  en: {
    color: LANG_COLOR.en,
    title: 'English room is coming next',
    body: 'This section will focus on speaking and writing practice (your TOEIC L&R is already 850). It will be built after the Japanese section.',
    back: 'Back to home',
  },
  zh: {
    color: LANG_COLOR.zh,
    title: 'Tiếng Trung · HSK 3.0',
    body: 'Phần tiếng Trung sẽ mở khi bạn bắt đầu học. Từ vựng sẽ theo chuẩn HSK 3.0 (9 cấp).',
    back: 'Về trang chủ',
  },
  '404': {
    color: LANG_COLOR.mix,
    title: 'Không tìm thấy trang này',
    body: 'Đường dẫn không tồn tại. Quay về trang chủ nhé.',
    back: 'Về trang chủ',
  },
}

export default function Placeholder({ lang }: { lang: keyof typeof TEXT }) {
  const t = TEXT[lang]
  return (
    <Card className="flex flex-col items-start gap-5 px-10 py-14">
      <Blob color={t.color} size={88} />
      <h1 className="m-0 text-4xl font-extrabold">{t.title}</h1>
      <p className="m-0 max-w-[560px] text-base leading-relaxed text-muted">{t.body}</p>
      <PillLink to="/">{t.back}</PillLink>
    </Card>
  )
}
