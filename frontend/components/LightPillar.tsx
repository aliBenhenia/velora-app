'use client';

/** A quiet background: black with one soft warm light at the top. */
export default function LightPillar({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-80 w-[40rem] max-w-[120vw] rounded-full bg-purple-500/10 blur-3xl" />
    </div>
  );
}
