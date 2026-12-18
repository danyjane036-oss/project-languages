import { NavLink, Outlet, ScrollRestoration } from "react-router";
import { LogoFace } from "./Mascot";

const NAV = [
  { to: "/", label: "Trang chủ", end: true },
  { to: "/ja", label: "Tiếng Nhật" },
  { to: "/podcast", label: "Podcast" },
  { to: "/settings", label: "Cài đặt" },
];

export default function Layout() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1280px] flex-col gap-5 p-4 sm:p-6"
      style={{ paddingTop: "max(1rem, env(safe-area-inset-top))", paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
      <header className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-7">
        <NavLink to="/" className="flex items-center gap-3 rounded-full">
          <LogoFace size={44} />
          <span>
            <span className="font-jp block text-2xl font-bold leading-none">英花</span>
            <span className="lbl mt-1 block text-[10px]">Eika · Language room</span>
          </span>
        </NavLink>
        <nav aria-label="Menu chính" className="-mx-1 flex max-w-full gap-1 overflow-x-auto px-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) => `whitespace-nowrap rounded-full px-3 py-2.5 text-sm font-bold sm:px-4 ${isActive ? "bg-ink text-white" : "hover:bg-sand"}`}>
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="flex flex-1 flex-col gap-5">
        <Outlet />
      </main>
      <footer className="px-2 text-center text-[13px] text-[#5C5751]">
        Dữ liệu học chỉ nằm trong trình duyệt này. Thỉnh thoảng hãy vào <NavLink to="/settings" className="font-bold underline">Cài đặt</NavLink> để sao lưu.
      </footer>
      <ScrollRestoration />
    </div>
  );
}
