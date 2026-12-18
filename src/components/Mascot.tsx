/** Nhân vật 英花 (vẽ theo ảnh của bạn): tóc tết vòng, kính gọng đen, áo bèo xanh nhạt, kẹp hoa. */
export function Mascot({ size = 270, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={(size * 260) / 240}
      viewBox="0 0 240 260"
      role="img"
      aria-label="Nhân vật 英花"
      className={className}
    >
      <path d="M40 120C30 50 80 18 120 18s90 32 80 102c-2 40-10 70-22 80H62c-12-10-20-40-22-80Z" fill="#2B2422" />
      <rect x="108" y="176" width="24" height="26" fill="#F3D8C6" />
      <path d="M44 260c0-44 32-64 76-64s76 20 76 64Z" fill="#DCEBFA" />
      <path
        d="M84 204q9 12 18 0q9 12 18 0q9 12 18 0q9 12 18 0"
        fill="none"
        stroke="#A9D3FF"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <g fill="#A9D3FF">
        <circle cx="76" cy="236" r="4" />
        <circle cx="96" cy="250" r="3" />
        <circle cx="150" cy="240" r="4" />
        <circle cx="170" cy="252" r="3" />
        <circle cx="122" cy="232" r="3" />
      </g>
      <ellipse cx="120" cy="120" rx="66" ry="64" fill="#FCEADF" />
      <path d="M54 120C50 72 86 48 118 50c-10 28-32 50-64 70Z" fill="#2B2422" />
      <path d="M186 120c4-48-32-72-64-70 10 28 32 50 64 70Z" fill="#2B2422" />
      <path d="M56 112c-8 30-6 56 6 74-2-30 0-50 6-72Z" fill="#2B2422" />
      <path d="M184 112c8 30 6 56-6 74 2-30 0-50-6-72Z" fill="#2B2422" />
      <g fill="#3B312E" stroke="#1E1817" strokeWidth="1.5">
        <ellipse cx="68" cy="64" rx="11" ry="8" transform="rotate(-50 68 64)" />
        <ellipse cx="82" cy="47" rx="11" ry="8" transform="rotate(-35 82 47)" />
        <ellipse cx="100" cy="36" rx="11" ry="8" transform="rotate(-15 100 36)" />
        <ellipse cx="120" cy="32" rx="11" ry="8" />
        <ellipse cx="140" cy="36" rx="11" ry="8" transform="rotate(15 140 36)" />
        <ellipse cx="158" cy="47" rx="11" ry="8" transform="rotate(35 158 47)" />
      </g>
      <g transform="translate(172 58)">
        <g fill="#FFB5C1">
          <circle cx="0" cy="-8" r="6" />
          <circle cx="7.6" cy="-2.5" r="6" />
          <circle cx="4.7" cy="6.5" r="6" />
          <circle cx="-4.7" cy="6.5" r="6" />
          <circle cx="-7.6" cy="-2.5" r="6" />
        </g>
        <circle r="4" fill="#FFE59A" />
      </g>
      <path d="M70 116l-14-4M170 116l14-4" stroke="#1A1A1A" strokeWidth="4" strokeLinecap="round" />
      <rect x="70" y="106" width="40" height="32" rx="11" fill="#FFFFFF" fillOpacity=".35" stroke="#1A1A1A" strokeWidth="4" />
      <rect x="130" y="106" width="40" height="32" rx="11" fill="#FFFFFF" fillOpacity=".35" stroke="#1A1A1A" strokeWidth="4" />
      <path d="M110 120q10-7 20 0" fill="none" stroke="#1A1A1A" strokeWidth="4" />
      <ellipse cx="91" cy="123" rx="5" ry="7" fill="#111" />
      <ellipse cx="149" cy="123" rx="5" ry="7" fill="#111" />
      <ellipse cx="82" cy="150" rx="11" ry="6" fill="#FFB5C1" opacity=".85" />
      <ellipse cx="158" cy="150" rx="11" ry="6" fill="#FFB5C1" opacity=".85" />
      <path d="M110 156q10 10 20 0" fill="none" stroke="#C4566A" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M55 146v8" stroke="#C9C2BC" strokeWidth="2" />
      <circle cx="55" cy="159" r="5" fill="#FFFFFF" stroke="#C9C2BC" strokeWidth="2" />
    </svg>
  )
}

export function LogoFace({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="40 20 160 170" aria-hidden="true">
      <path d="M44 120C36 56 82 24 120 24s84 32 76 96c-2 36-8 60-18 70H62C52 180 46 156 44 120Z" fill="#2B2422" />
      <ellipse cx="120" cy="122" rx="64" ry="62" fill="#FCEADF" />
      <path d="M54 118C52 72 86 48 118 50 108 76 88 98 54 118Z" fill="#2B2422" />
      <path d="M186 118C188 72 154 48 122 50 132 76 152 98 186 118Z" fill="#2B2422" />
      <rect x="70" y="108" width="40" height="30" rx="10" fill="none" stroke="#111" strokeWidth="6" />
      <rect x="130" y="108" width="40" height="30" rx="10" fill="none" stroke="#111" strokeWidth="6" />
      <ellipse cx="91" cy="124" rx="5" ry="7" fill="#111" />
      <ellipse cx="149" cy="124" rx="5" ry="7" fill="#111" />
    </svg>
  )
}

/** Đốm màu có hai mắt, theo phong cách thiết kế. */
export function Blob({ color, size = 64, eyes = true }: { color: string; size?: number; eyes?: boolean }) {
  return (
    <svg width={size} height={(size * 60) / 64} viewBox="0 0 64 60" aria-hidden="true" className="shrink-0">
      <path d="M10 30C4 12 22 2 36 6s26 12 24 28-18 24-32 22S14 44 10 30Z" fill={color} />
      {eyes && (
        <>
          <ellipse cx="28" cy="32" rx="2.6" ry="3.4" fill="#111" />
          <ellipse cx="38" cy="32" rx="2.6" ry="3.4" fill="#111" />
        </>
      )}
    </svg>
  )
}
