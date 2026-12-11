export default function EfficiencyRing({ percentage }) {
  const hasValue = Number.isFinite(percentage);
  const filled = hasValue ? Math.min(100, Math.max(0, percentage)) : 0;

  return (
    <span
      className="inline-grid size-10 place-items-center rounded-full sm:size-11"
      style={{ background: `conic-gradient(#111 ${filled}%, #e5e5e5 0)` }}
    >
      <span className="inline-grid size-[calc(100%-6px)] place-items-center rounded-full bg-white text-[10px] font-semibold tabular-nums">
        <span className="sr-only">Efficiency: </span>
        {hasValue ? `${Math.round(percentage)}%` : "—"}
      </span>
    </span>
  );
}
