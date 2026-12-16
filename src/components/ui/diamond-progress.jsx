export function DiamondProgress({ className = "h-5 w-9" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 88 48" className={className} fill="none">
      <path d="M44 5 78 24 44 43 10 24Z" stroke="currentColor" strokeWidth="8" opacity=".18" />
      <path d="M44 5 10 24 44 43 78 24Z" stroke="currentColor" strokeWidth="8"
        pathLength="100" className="diamond-progress-stroke" />
    </svg>
  );
}

export function PageLoadingDiamond({ label = "Loading page" }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-0 z-[60] grid place-items-center bg-white/80 text-neutral-950">
      <span className="sr-only">{label}</span>
      <DiamondProgress className="h-12 w-[88px]" />
    </div>
  );
}
