import { NavLink, Outlet, Link } from 'react-router'
import { LogoFace } from './Mascot'
import { BottomNav } from './BottomNav'

const NAV: { to: string; label: string; end?: boolean; soon?: boolean }[] = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/ja', label: '日本語' },
  { to: '/en', label: 'English' },
  { to: '/zh', label: '中文' },
  { to: '/vocab', label: 'Từ vựng' },
  { to: '/settings', label: 'Sao lưu' },
  { to: '/account', label: 'Tài khoản' },
]

export function Layout() {
  return (
    <div className="min-h-screen p-4 pb-28 sm:p-6 sm:pb-28 md:pb-6">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-5">
        <header className="card flex flex-wrap items-center justify-between gap-4 py-3.5 pl-6 pr-4">
          <Link to="/" className="flex items-center gap-3 no-underline">
            <LogoFace size={42} />
            <span className="flex flex-col leading-tight">
              <span className="font-jp text-2xl font-bold tracking-[.06em]">英花</span>
              <span className="text-3xs font-extrabold tracking-[.24em] text-[#5C5751]">EIKA · LANGUAGE ROOM</span>
            </span>
          </Link>
          <nav aria-label="Điều hướng chính" className="hidden flex-wrap items-center gap-1 md:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `rounded-full px-3 py-2.5 text-xs font-bold no-underline lg:px-4 lg:text-sm ${
                    isActive ? 'bg-ink text-white' : 'hover:bg-sand'
                  } ${n.soon ? 'text-[#5C5751]' : ''}`
                }
              >
                {n.label}
                {n.soon && <span className="ml-1.5 rounded-full bg-mint px-2 py-0.5 text-2xs text-ink">sắp có</span>}
              </NavLink>
            ))}
          </nav>
        </header>
        <main className="flex flex-col gap-5">
          <Outlet />
        </main>
        <footer className="pb-4 text-center text-xs text-[#5C5751]">
          Dữ liệu học được lưu trên máy này. Vào Tài khoản › “Sao lưu &amp; đồng bộ” để đăng nhập đồng bộ giữa các máy và tải file sao lưu định kỳ.
        </footer>
      </div>
      <BottomNav />
    </div>
  )
}
