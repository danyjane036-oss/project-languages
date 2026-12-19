import { NavLink, useLocation } from 'react-router'
import type React from 'react'
import { LANG_COLOR } from './ui'

// Menu nổi ở cuối màn hình, chỉ hiện trên điện thoại (dưới md).
// Dùng biểu tượng thay cho chữ; tên đầy đủ nằm trong aria-label và title.

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" {...stroke}>
      <path d="M3.5 11 12 4l8.5 7" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M10 20v-5.5h4V20" />
    </svg>
  )
}

// Sushi nigiri: cơm, lát cá, dải rong biển ở giữa.
function SushiIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" {...stroke}>
      <rect x="3.5" y="12" width="17" height="7.5" rx="3.75" />
      <path d="M2.5 12.5C3.5 9 7.5 7 12 7s8.5 2 9.5 5.5Z" />
      <rect x="10" y="7" width="4" height="12.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

// Tháp đồng hồ Big Ben (London).
function BigBenIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" {...stroke}>
      <path d="M12 1.8 14.5 6h-5Z" />
      <path d="M9 6h6v15H9Z" />
      <circle cx="12" cy="10" r="1.9" />
      <path d="M12 9v1h.8" strokeWidth="1.3" />
      <path d="M11 14.5v2.5M13 14.5v2.5" strokeWidth="1.5" />
      <path d="M5.5 21h13" />
    </svg>
  )
}

// Gấu trúc: tiếng Trung.
function PandaIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" {...stroke}>
      <circle cx="6" cy="6.5" r="2.6" fill="currentColor" stroke="none" />
      <circle cx="18" cy="6.5" r="2.6" fill="currentColor" stroke="none" />
      <circle cx="12" cy="13" r="8" fill="var(--btn-bg, #FBF8F5)" />
      <ellipse cx="8.6" cy="12.4" rx="1.9" ry="2.5" transform="rotate(-25 8.6 12.4)" fill="currentColor" stroke="none" />
      <ellipse cx="15.4" cy="12.4" rx="1.9" ry="2.5" transform="rotate(25 15.4 12.4)" fill="currentColor" stroke="none" />
      <ellipse cx="12" cy="16" rx="1.3" ry="0.9" fill="currentColor" stroke="none" />
    </svg>
  )
}

// Người: trang tài khoản.
function AccountIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" {...stroke}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6" />
    </svg>
  )
}

const ITEMS: { to: string; label: string; end?: boolean; color: string; Icon: () => React.JSX.Element; also?: string[] }[] = [
  { to: '/', label: 'Trang chủ', end: true, color: '#FFE59A', Icon: HomeIcon },
  { to: '/ja', label: 'Tiếng Nhật', color: LANG_COLOR.ja, Icon: SushiIcon },
  { to: '/en', label: 'English', color: LANG_COLOR.en, Icon: BigBenIcon },
  { to: '/zh', label: '中文 · Tiếng Trung', color: LANG_COLOR.zh, Icon: PandaIcon },
  { to: '/account', label: 'Tài khoản', color: '#F2EDE7', Icon: AccountIcon, also: ['/settings', '/vocab'] },
]

export function BottomNav() {
  const { pathname } = useLocation()
  return (
    <nav
      aria-label="Menu nhanh"
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 md:hidden"
      style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-center gap-1 rounded-full border-2 border-line bg-paper p-1.5">
        {ITEMS.map(({ to, label, end, color, Icon, also }) => {
          // Từ vựng và Sao lưu nằm trong trang Tài khoản nên cũng sáng nút này.
          const extra = also?.some((p) => pathname.startsWith(p)) ?? false
          return (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            title={label}
            className={({ isActive: a }) => {
              const isActive = a || extra
              return `flex h-[52px] w-[52px] items-center justify-center rounded-full border-2 text-ink transition-colors ${
                isActive ? 'border-ink' : 'border-transparent active:bg-sand'
              }`
            }}
            style={({ isActive }) =>
              isActive || extra
                ? ({ background: color, '--btn-bg': color } as React.CSSProperties)
                : undefined
            }
          >
            <Icon />
          </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
