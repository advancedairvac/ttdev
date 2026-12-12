export default function TrendTableSkeleton({ columns, groups, summary = false }) {
  const cells = Array.from({ length: columns }, (_, index) => index);
  const sections = groups.length ? groups : [{ id: "loading", technicians: [] }];

  return (
    <div role="status" className="flex min-w-0 flex-col gap-3">
      <span className="sr-only">Loading trend report.</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        {sections.map(({ id, technicians }) => (
          <div key={id} className="mt-5 min-w-0 border-b border-neutral-200 pb-5 last:border-b-0">
            <div className={`mb-4 flex h-7 items-center px-3 ${summary ? "justify-between" : ""}`}>
              <span className="h-4 w-36 rounded-sm bg-neutral-200" />
              {summary && <span className="mr-[16%] h-3 w-7 rounded-sm bg-neutral-200" />}
            </div>
            <div className="overflow-hidden pb-2">
              <table className={`w-full table-fixed border-collapse ${summary ? "" : "min-w-[30rem]"}`}>
                <colgroup>
                  <col className={summary ? "w-3/5" : "w-1/4"} />
                  {cells.slice(1).map((cell) => <col key={cell} />)}
                </colgroup>
                <tbody>
                  <tr className="h-8 bg-neutral-200">
                    {cells.map((cell) => (
                      <td key={cell} className="px-3">
                        <span className={`block h-2.5 w-10 max-w-full rounded-sm bg-neutral-300 ${cell ? "mx-auto" : ""}`} />
                      </td>
                    ))}
                  </tr>
                  {Array.from({ length: summary ? Math.min(technicians.length || 2, 3) : technicians.length || 3 }, (_, index) => (
                    <tr key={index} className={`border-b border-neutral-100 ${summary ? "h-9" : "h-8"}`}>
                      {cells.map((cell) => (
                        <td key={cell} className="px-3">
                          <span className={`block h-2.5 max-w-full rounded-sm bg-neutral-200 ${cell ? "mx-auto w-9" : "w-24"}`} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
