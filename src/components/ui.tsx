import type { ReactNode } from "react";
import { Link } from "react-router";
import { speak } from "../lib/speech";

export const LANG_COLOR = { ja: "#FFB5C1", zh: "#B7E1D1", en: "#A9D3FF", mix: "#FFE59A" } as const;

export function Card({ children, className = "", ...rest }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLElement>) {
  return <section className={`card ${className}`} {...rest}>{children}</section>;
}

export function ArrowDot({ small = false }: { small?: boolean }) {
  const s = small ? "h-7 w-7 text-sm" : "h-8 w-8 text-base";
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full bg-sun font-extrabold text-ink ${s}`}>→</span>
  );
}

export function PillLink({ to, children, className = "" }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-3 whitespace-nowrap rounded-full bg-ink py-3 pl-6 pr-3 font-bold text-white hover:bg-[#2a2a2a] ${className}`}>
      {children}
      <ArrowDot small />
    </Link>
  );
}

export function PillButton({ onClick, children, className = "", disabled }: { onClick: () => void; children: ReactNode; className?: string; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={`rounded-full bg-ink px-6 py-3 font-bold text-white hover:bg-[#2a2a2a] disabled:opacity-40 ${className}`}>
      {children}
    </button>
  );
}

export function GhostButton({ onClick, children, className = "", disabled }: { onClick: () => void; children: ReactNode; className?: string; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className={`rounded-full px-4 py-2.5 text-sm font-bold hover:bg-sand disabled:opacity-40 ${className}`}>
      {children}
    </button>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="inline-block rounded-full px-3 py-1.5 text-sm font-bold text-muted hover:bg-sand">← {children}</Link>;
}

export function Bar({ value, color = LANG_COLOR.ja, label }: { value: number; color?: string; label?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function SpeakButton({ text, lang = "ja-JP", label = "Nghe" }: { text: string; lang?: string; label?: string }) {
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); speak(text, lang); }} aria-label={label} title={label}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand hover:bg-line">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M11 5 6 9H3v6h3l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M18.5 5.5a9 9 0 0 1 0 13" />
      </svg>
    </button>
  );
}

// Câu tiếng Nhật có furigana, viết dạng {漢字|かんじ}. Chuỗi không có dấu {} thì hiện bình thường.
export function Ruby({ text, show = true, className = "" }: { text: string; show?: boolean; className?: string }) {
  const parts = text.split(/(\{[^|}]+\|[^}]+\})/g);
  return (
    <span className={`font-jp ${className}`}>
      {parts.map((p, i) => {
        const m = p.match(/^\{([^|}]+)\|([^}]+)\}$/);
        if (!m) return <span key={i}>{p}</span>;
        return show
          ? <ruby key={i}>{m[1]}<rt className="text-[0.5em] text-[#5C5751]">{m[2]}</rt></ruby>
          : <span key={i}>{m[1]}</span>;
      })}
    </span>
  );
}

// Khung nút chuyển chế độ: nền sand, nút đang chọn nền ink
export function ModeSwitch<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; label: string;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div role="tablist" aria-label={label} className="grid w-full grid-cols-2 gap-1 rounded-[22px] bg-paper p-1 sm:flex sm:w-auto sm:flex-wrap sm:rounded-full">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="tab" aria-selected={on} onClick={() => onChange(o.value)}
            className={`rounded-full px-4 py-2.5 text-sm font-bold ${on ? "bg-ink text-white" : "hover:bg-line"}`}>
            {o.label}
            {o.count != null && <span className={`ml-1.5 ${on ? "text-white/60" : "text-muted/70"}`}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`lbl ${className}`}>{children}</div>;
}

export const inputCls = "w-full rounded-[18px] border-2 border-line bg-white px-4 py-3 outline-none focus:border-ink";
