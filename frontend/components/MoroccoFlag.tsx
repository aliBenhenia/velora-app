/** Morocco's flag as an SVG, because the flag emoji shows as plain "MA" on Windows. */
export default function MoroccoFlag({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={className} role="img" aria-label="Morocco">
      <rect width="30" height="20" rx="2" fill="#c1272d" />
      <path
        d="M15 5.2l1.08 3.33h3.5l-2.83 2.06 1.08 3.33L15 11.86l-2.83 2.06 1.08-3.33-2.83-2.06h3.5z"
        fill="none"
        stroke="#006233"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
