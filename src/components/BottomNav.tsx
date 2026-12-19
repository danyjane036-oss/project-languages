import { NavLink } from 'react-router'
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

// Đám mây có mũi tên: sao lưu / đồng bộ.
function BackupIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" {...stroke}>
      <path d="M7 18.5h-.5a4 4 0 0 1-.6-7.95 6 6 0 0 1 11.6-1.3A4.5 4.5 0 0 1 17.5 18.5H17" />
      <path d="M12 20v-7.5M9 15l3-3 3 3" />
    </svg>
  )
}

const ITEMS = [
  { to: '/', label: 'Trang chủ', end: true, color: '#FFE59A', Icon: HomeIcon },
  { to: '/ja', label: 'Tiếng Nhật', color: LANG_COLOR.ja, Icon: SushiIcon },
  { to: '/en', label: 'English', color: LANG_COLOR.en, Icon: BigBenIcon },
  { to: '/settings', label: 'Sao lưu', color: LANG_COLOR.zh, Icon: BackupIcon },
]

export function BottomNav() {
  return (
    <nav
      aria-label="Menu nhanh"
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 md:hidden"
      style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
    >
      <div className="flex items-center gap-1.5 rounded-full border-2 border-line bg-paper p-1.5">
        {ITEMS.map(({ to, label, end, color, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            title={label}
            className={({ isActive }) =>
              `flex h-14 w-14 items-center justify-center rounded-full border-2 text-ink transition-colors ${
                isActive ? 'border-ink' : 'border-transparent active:bg-sand'
              }`
            }
            style={({ isActive }) => (isActive ? { background: color } : undefined)}
          >
            <Icon />
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
