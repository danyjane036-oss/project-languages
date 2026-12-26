import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Card, ArrowDot } from '../components/ui'
import { LogoFace } from '../components/Mascot'
import { BookView, ShopView } from '../components/Shop'
import { useStats } from '../lib/hooks'
import { spentOf, usePurchases } from '../lib/shop'

// Lối vào các mục không có nút ở menu dưới trên điện thoại.
const LINKS = [
  { to: '/vocab', title: 'Từ vựng' },
  { to: '/settings', title: 'Sao lưu & đồng bộ' },
]

const TABS = [
  { id: 'shop', label: 'Cửa hàng' },
  { id: 'book', label: 'Sổ sưu tầm' },
] as const
type Tab = (typeof TABS)[number]['id']

export default function AccountPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'book' ? 'book' : 'shop'
  const setTab = (t: Tab) => setParams(t === 'shop' ? {} : { tab: t }, { replace: true })

  const stats = useStats()
  const purchases = usePurchases()
  const owned = useMemo(() => new Map((purchases ?? []).map((p) => [p.id, p])), [purchases])
  const balance = (stats?.total ?? 0) - spentOf(purchases)
  const [cart, setCart] = useState<string[]>([])

  return (
    <>
      <Card className="flex flex-col gap-4 px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sun sm:h-14 sm:w-14">
            <LogoFace size={30} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="lbl whitespace-nowrap max-sm:!text-xs max-sm:!tracking-normal">Tài khoản</span>
            <span className="whitespace-nowrap text-xl font-extrabold leading-tight sm:text-2xl">Cấp {stats?.level ?? 1}</span>
            <span className="whitespace-nowrap text-2xs font-bold text-muted sm:text-xs">{stats?.levelName}</span>
          </div>
          <div className="flex flex-col rounded-[20px] bg-sun px-3.5 py-2.5 sm:px-5">
            <span className="text-3xs font-extrabold text-[#3A352C] sm:text-2xs">ĐIỂM HOA CÒN LẠI</span>
            <span className="text-xl font-extrabold sm:text-2xl">{balance.toLocaleString('vi-VN')} 花</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Mục tài khoản" className="flex gap-1 rounded-full bg-sand p-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-full px-4 py-2.5 text-sm font-bold ${tab === t.id ? 'bg-ink text-white' : 'hover:bg-line'}`}
              >
                {t.label}
                {t.id === 'shop' && cart.length > 0 && <span className={tab === t.id ? 'text-white/60' : 'text-muted'}> {cart.length}</span>}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="inline-flex items-center gap-2 rounded-full border-2 border-line py-1.5 pl-4 pr-1.5 text-sm font-bold no-underline hover:border-ink"
              >
                {l.title} <ArrowDot small />
              </Link>
            ))}
          </div>
        </div>
        <span className="text-xs text-muted">
          Điểm hoa tích được khi học, dùng để mua món ăn và vật phẩm của 4 nước. Mua xong, món được dán vào Sổ sưu tầm. Cấp độ tính theo tổng điểm đã tích, không giảm khi mua.
        </span>
      </Card>

      {tab === 'shop' ? (
        <ShopView owned={owned} cart={cart} setCart={setCart} balance={balance} onOpenBook={() => setTab('book')} />
      ) : (
        <BookView owned={owned} cart={cart} onAddToCart={(id) => (setCart(cart.includes(id) ? cart : [...cart, id]), setTab('shop'))} />
      )}
    </>
  )
}
