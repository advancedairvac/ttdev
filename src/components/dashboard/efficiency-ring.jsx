export default function EfficiencyRing({ percentage, largeOnDesktop = false, reportSize = false }) {
  const hasValue = Number.isFinite(percentage);
  const filled = hasValue ? Math.min(100, Math.max(0, percentage)) : 0;
  const outerSize = reportSize ? "size-16 lg:size-20" : `size-10 sm:size-11 ${largeOnDesktop ? "lg:size-14" : ""}`;
  const innerSize = reportSize ? "size-[calc(100%-10px)] text-base lg:size-[calc(100%-12px)] lg:text-xl"
    : `size-[calc(100%-6px)] text-[10px] ${largeOnDesktop ? "lg:size-[calc(100%-8px)] lg:text-xs" : ""}`;

  return (
    <span
      className={`inline-grid place-items-center rounded-full ${outerSize}`}
      style={{ background: `conic-gradient(#111 ${filled}%, #e5e5e5 0)` }}
    >
      <span className={`inline-grid place-items-center rounded-full bg-white font-semibold tabular-nums ${innerSize}`}>
        <span className="sr-only">Efficiency: </span>
        {hasValue ? `${Math.round(percentage)}%` : "—"}
      </span>
    </span>
  );
}
