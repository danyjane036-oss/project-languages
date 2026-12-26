import { useMemo, useState } from 'react'
import { Card, ArrowDot, SpeakButton } from './ui'
import { SHOP_ICONS } from './shop-icons'
import { COUNTRIES, COUNTRY, SHOP_BY_ID, SHOP_ITEMS, VOICE, buyItems, type ShopCountry, type ShopItem, type ShopKind } from '../lib/shop'
import type { Purchase } from '../lib/db'

const FONT: Record<ShopCountry, string> = { ja: 'font-jp', zh: 'font-zh', en: '', vn: '' }

export function ShopIcon({ icon, size = 30 }: { icon: string; size?: number }) {
  const d = SHOP_ICONS[icon]
  if (!d) return null
  return d.custom ? (
    <svg
      width={size}
      height={size}
      viewBox="2 2 20 20"
      fill="none"
      stroke="#111"
      strokeWidth={1.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: d.body }}
    />
  ) : (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="text-ink" dangerouslySetInnerHTML={{ __html: d.body }} />
  )
}

function ItemCircle({ item, size, owned = true }: { item: ShopItem; size: number; owned?: boolean }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full ${owned ? '' : 'border-2 border-dashed border-line'}`}
      style={{ width: size, height: size, background: owned ? COUNTRY[item.country].color : undefined }}
    >
      {owned ? <ShopIcon icon={item.icon} size={Math.round(size * 0.58)} /> : <span className="text-xl font-extrabold text-line">?</span>}
    </span>
  )
}

function CountryChips({ value, onChange, all = true }: { value: ShopCountry | 'all'; onChange: (v: ShopCountry | 'all') => void; all?: boolean }) {
  const opts: { id: ShopCountry | 'all'; label: string; color?: string }[] = [
    ...(all ? [{ id: 'all' as const, label: 'Mọi nước' }] : []),
    ...COUNTRIES.map((c) => ({ id: c.id, label: c.label, color: c.color })),
  ]
  return (
    <div role="tablist" aria-label="Chọn nước" className="flex flex-wrap gap-1.5">
      {opts.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 py-1.5 text-xs font-bold ${
            value === o.id ? 'border-ink bg-white' : 'border-line hover:border-ink'
          }`}
        >
          {o.color && <i className="h-2.5 w-2.5 rounded-full" style={{ background: o.color }} />}
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ───────────────────────── Cửa hàng ───────────────────────── */

export function ShopView({
  owned,
  cart,
  setCart,
  balance,
  onOpenBook,
}: {
  owned: Map<string, Purchase>
  cart: string[]
  setCart: (c: string[]) => void
  balance: number
  onOpenBook: () => void
}) {
  const [kind, setKind] = useState<ShopKind | 'all'>('all')
  const [country, setCountry] = useState<ShopCountry | 'all'>('all')
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState<number | null>(null)

  const list = SHOP_ITEMS.filter((i) => (kind === 'all' || i.kind === kind) && (country === 'all' || i.country === country))
  const total = cart.reduce((s, id) => s + (SHOP_BY_ID.get(id)?.price ?? 0), 0)
  const enough = total <= balance

  function toggle(id: string) {
    setDone(null)
    setCart(cart.includes(id) ? cart.filter((x) => x !== id) : [...cart, id])
  }
  async function checkout() {
    if (!cart.length || !enough) return
    await buyItems(cart)
    setDone(cart.length)
    setCart([])
    setOpen(false)
  }

  return (
    <>
      <Card className="flex flex-col gap-4 px-4 py-5 sm:px-7 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Loại" className="flex gap-1 rounded-full bg-sand p-1">
            {(
              [
                ['all', 'Tất cả'],
                ['food', 'Ẩm thực'],
                ['item', 'Vật phẩm'],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={kind === k}
                onClick={() => setKind(k)}
                className={`rounded-full px-4 py-2 text-sm font-bold ${kind === k ? 'bg-ink text-white' : 'hover:bg-line'}`}
              >
                {l}
              </button>
            ))}
          </div>
          <CountryChips value={country} onChange={setCountry} />
        </div>

        {done !== null && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] bg-mint px-4 py-3 text-sm font-bold">
            <span>Đã mua {done} món và dán vào Sổ sưu tầm.</span>
            <button type="button" onClick={onOpenBook} className="inline-flex items-center gap-2 font-extrabold">
              Mở sổ <ArrowDot small />
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
          {list.map((it) => {
            const has = owned.has(it.id)
            const inCart = cart.includes(it.id)
            return (
              <div
                key={it.id}
                className={`flex flex-col items-center gap-1 rounded-[18px] border-2 bg-white px-1.5 pb-2 pt-2.5 text-center ${
                  inCart ? 'border-ink' : 'border-line'
                }`}
              >
                <ItemCircle item={it} size={52} />
                <span className={`${FONT[it.country]} text-xs font-bold leading-tight`}>{it.name}</span>
                {it.vi && <span className="text-2xs leading-tight text-muted">{it.vi}</span>}
                <div className="mt-auto flex w-full items-center justify-between gap-1 px-1 pt-1">
                  <span className="whitespace-nowrap text-2xs sm:text-xs font-extrabold">{it.price} 花</span>
                  {has ? (
                    <span className="text-2xs font-extrabold text-muted">Đã có</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggle(it.id)}
                      aria-label={inCart ? `Bỏ ${it.vi ?? it.name} khỏi giỏ` : `Thêm ${it.vi ?? it.name} vào giỏ`}
                      aria-pressed={inCart}
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                        inCart ? 'bg-mint text-ink' : 'bg-ink text-white hover:bg-[#2a2a2a]'
                      }`}
                    >
                      {inCart ? '✓' : '+'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {cart.length > 0 && (
        <div className="sticky bottom-[92px] z-30 md:bottom-4">
          <Card className="flex flex-col gap-3 border-2 border-ink px-4 py-3 sm:px-6">
            {open && (
              <div className="flex flex-col gap-2 border-b-2 border-dashed border-line pb-3">
                <span className="lbl">Giỏ hàng</span>
                {cart.map((id) => {
                  const it = SHOP_BY_ID.get(id)!
                  return (
                    <div key={id} className="flex items-center gap-3">
                      <ItemCircle item={it} size={40} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-extrabold">{it.vi ?? it.name}</span>
                        <span className="text-xs text-muted">{it.price} 花</span>
                      </span>
                      <button type="button" onClick={() => toggle(id)} className="rounded-full bg-sand px-3 py-1.5 text-xs font-bold hover:bg-line">
                        Bỏ
                      </button>
                    </div>
                  )
                })}
                <div className="flex justify-between text-sm">
                  <span className="text-muted">Còn lại sau khi mua</span>
                  <b>{(balance - total).toLocaleString('vi-VN')} 花</b>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 flex-col text-left">
                <span className="text-sm font-extrabold">
                  Giỏ: {cart.length} món · {total.toLocaleString('vi-VN')} 花
                </span>
                <span className={`text-xs ${enough ? 'text-muted' : 'font-bold text-[#a3324e]'}`}>
                  {enough ? (open ? 'Thu gọn' : 'Xem giỏ hàng') : `Còn thiếu ${(total - balance).toLocaleString('vi-VN')} 花`}
                </span>
              </button>
              <button
                type="button"
                onClick={checkout}
                disabled={!enough}
                className="flex items-center gap-2 rounded-full bg-ink py-2.5 pl-5 pr-2.5 text-sm font-bold text-white hover:bg-[#2a2a2a] disabled:opacity-40"
              >
                Thanh toán <ArrowDot small />
              </button>
            </div>
          </Card>
        </div>
      )}
    </>
  )
}

/* ───────────────────────── Sổ sưu tầm ───────────────────────── */

export function BookView({ owned, cart, onAddToCart }: { owned: Map<string, Purchase>; cart: string[]; onAddToCart: (id: string) => void }) {
  const [country, setCountry] = useState<ShopCountry>('ja')
  const items = useMemo(() => SHOP_ITEMS.filter((i) => i.country === country), [country])
  const [sel, setSel] = useState<string | null>(null)
  const cur = items.find((i) => i.id === sel) ?? items.find((i) => owned.has(i.id)) ?? items[0]
  const have = items.filter((i) => owned.has(i.id)).length
  const c = COUNTRY[country]

  return (
    <Card className="flex flex-col gap-4 px-4 py-5 sm:px-7 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <span className="lbl">Sổ sưu tầm</span>
          <span className="text-lg font-extrabold">
            {owned.size} / {SHOP_ITEMS.length} món đã dán
          </span>
        </div>
        <CountryChips value={country} onChange={(v) => (setCountry(v as ShopCountry), setSel(null))} all={false} />
      </div>

      <div className="flex flex-wrap overflow-hidden rounded-[22px] border-2 border-ink bg-white">
        {/* trang trái: các món */}
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-3 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <span className={`${FONT[country]} text-lg font-bold`}>{c.title}</span>
            <span className="text-sm font-bold text-muted">
              {have} / {items.length}
            </span>
          </div>
          {(['food', 'item'] as const).map((k) => (
            <div key={k} className="flex flex-col gap-2">
              <span className="lbl">{k === 'food' ? 'Ẩm thực' : 'Vật phẩm'}</span>
              <div className="grid grid-cols-4 gap-1.5">
                {items
                  .filter((i) => i.kind === k)
                  .map((it) => {
                    const has = owned.has(it.id)
                    const active = cur?.id === it.id
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => setSel(it.id)}
                        aria-pressed={active}
                        className={`flex flex-col items-center gap-1 rounded-[18px] border-2 px-1 py-2 ${active ? 'border-ink bg-sand' : 'border-transparent hover:bg-sand'}`}
                      >
                        <ItemCircle item={it} size={46} owned={has} />
                        <span className={`${FONT[country]} text-xs font-bold leading-tight ${has ? '' : 'text-muted'}`}>{it.name}</span>
                        {!has && <span className="text-3xs font-bold text-muted">{it.price} 花</span>}
                      </button>
                    )
                  })}
              </div>
            </div>
          ))}
        </div>

        {/* trang phải: chi tiết (trên điện thoại nằm trên cùng để thấy ngay khi chọn món) */}
        {cur && (
          <div className="order-first flex min-w-0 flex-[1_1_300px] flex-col gap-4 border-b-2 border-dashed border-line p-4 sm:p-6 md:order-none md:border-b-0 md:border-l-2">
            <div className="flex items-center gap-4">
              <ItemCircle item={cur} size={96} owned={owned.has(cur.id)} />
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className={`${FONT[cur.country]} text-3xl font-bold leading-tight`}>{cur.name}</span>
                {cur.reading && <span className={`${FONT[cur.country]} text-sm text-muted`}>{cur.reading}</span>}
                {cur.vi && <span className="font-extrabold">{cur.vi}</span>}
              </div>
              {VOICE[cur.country] && (
                <span className="ml-auto">
                  <SpeakButton text={cur.name} lang={VOICE[cur.country]} />
                </span>
              )}
            </div>
            <p className="m-0 rounded-[18px] bg-sand p-4 text-sm leading-relaxed text-[#3E3A36]">{cur.note}</p>
            {owned.has(cur.id) ? (
              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="rounded-full bg-sand px-3 py-1.5">Mua ngày {new Date(owned.get(cur.id)!.at).toLocaleDateString('vi-VN')}</span>
                <span className="rounded-full bg-sand px-3 py-1.5">{owned.get(cur.id)!.price} 花</span>
              </div>
            ) : cart.includes(cur.id) ? (
              <span className="text-sm font-bold text-muted">Đã có trong giỏ. Mở Cửa hàng để thanh toán.</span>
            ) : (
              <button
                type="button"
                onClick={() => onAddToCart(cur.id)}
                className="flex items-center gap-2 self-start rounded-full bg-ink py-2.5 pl-5 pr-2.5 text-sm font-bold text-white hover:bg-[#2a2a2a]"
              >
                Thêm vào giỏ · {cur.price} 花 <ArrowDot small />
              </button>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}
