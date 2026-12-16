const corners = [
  { outer: "44,2", inner: "44,12" },
  { outer: "0,24", inner: "20,24" },
  { outer: "44,46", inner: "44,36" },
  { outer: "88,24", inner: "68,24" },
];

const fillEnd = 0.8;

function edgeFrames(index) {
  const start = corners[index];
  const end = corners[(index + 1) % corners.length];
  const empty = `${start.outer} ${start.outer} ${start.inner} ${start.inner}`;
  const full = `${start.outer} ${end.outer} ${end.inner} ${start.inner}`;
  const beginAt = index * fillEnd / corners.length;
  const finishAt = (index + 1) * fillEnd / corners.length;
  const frames = [[0, empty]];
  if (beginAt > 0) frames.push([beginAt, empty]);
  frames.push([finishAt, full], [1, full]);
  return { empty, full, frames };
}

export function DiamondProgress({ className = "h-5 w-9" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 88 48" className={className} fill="none">
      <path d="M44 2 0 24 44 46 88 24Z M44 12 20 24 44 36 68 24Z"
        fill="currentColor" fillRule="evenodd" opacity=".18" />
      <g className="diamond-progress-animated">
        {corners.map(({ outer }, index) => {
          const { empty, frames } = edgeFrames(index);
          return (
            <polygon key={outer} points={empty} fill="currentColor">
              <animate attributeName="points"
                values={frames.map(([, points]) => points).join(";")}
                keyTimes={frames.map(([time]) => time.toFixed(2)).join(";")}
                dur="1.4s" repeatCount="indefinite" />
            </polygon>
          );
        })}
      </g>
      <polygon points={edgeFrames(0).full} fill="currentColor" className="diamond-progress-static" />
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
