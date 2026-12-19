import { Link } from 'react-router'
import { Card, ArrowDot } from '../components/ui'

// Trang Tài khoản: tạm thời chưa có nội dung riêng (sẽ thiết kế sau),
// chỉ giữ lối vào các mục không có nút ở menu dưới trên điện thoại.
const LINKS = [
  { to: '/vocab', title: 'Từ vựng', desc: 'Kho thẻ từ và ôn thẻ đến hạn' },
  { to: '/settings', title: 'Sao lưu & đồng bộ', desc: 'Đăng nhập đồng bộ giữa các máy, tải file sao lưu' },
]

export default function AccountPage() {
  return (
    <>
      <Card className="flex flex-col gap-2 px-8 py-7">
        <span className="lbl">Tài khoản</span>
        <h1 className="m-0 text-3xl font-extrabold">Tài khoản của bạn</h1>
        <p className="m-0 text-[13px] text-muted">Trang này đang được thiết kế, sẽ có thêm nội dung sau.</p>
      </Card>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {LINKS.map((l) => (
          <Link
            key={l.to}
            to={l.to}
            className="card flex items-center justify-between gap-4 px-7 py-6 no-underline transition-transform hover:-translate-y-0.5"
          >
            <span className="flex flex-col gap-1">
              <span className="text-xl font-extrabold">{l.title}</span>
              <span className="text-[13px] text-muted">{l.desc}</span>
            </span>
            <ArrowDot small />
          </Link>
        ))}
      </div>
    </>
  )
}
