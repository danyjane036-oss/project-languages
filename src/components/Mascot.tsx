// Logo 英花: khuôn mặt tròn nền hồng, vẽ bằng SVG.
export function LogoFace({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="24" fill="#FFB5C1" />
      <circle cx="17" cy="22" r="2.6" fill="#111" />
      <circle cx="31" cy="22" r="2.6" fill="#111" />
      <path d="M19 29.5q5 4.5 10 0" fill="none" stroke="#111" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="12.5" cy="28" r="2.6" fill="#FFE59A" />
      <circle cx="35.5" cy="28" r="2.6" fill="#FFE59A" />
    </svg>
  );
}
