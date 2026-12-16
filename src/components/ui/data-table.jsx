export default function DataTable({ columns, rows, label, emptyMessage = "No records found.", rowClassName = "", compact = false }) {
  return (
    <div
      tabIndex={compact ? 0 : undefined}
      role={compact ? "region" : undefined}
      aria-label={compact ? label : undefined}
      className={compact ? "w-full overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:-outline-offset-2" : "w-full overflow-x-auto border border-[#d9d9d9] bg-white"}
    >
      <table aria-label={label} className={`w-full border-collapse text-left ${compact ? "text-xs tabular-nums" : ""}`}>
        <thead>
          <tr className={compact ? "bg-neutral-200 text-[11px] uppercase" : "border-b border-[#d9d9d9] bg-[#f7f7f7]"}>
            {columns.map(({ key, label, align = "left", width }) => (
              <th
                key={key}
                scope="col"
                style={{ textAlign: align, width }}
                className={compact ? "whitespace-nowrap px-3 py-2" : "px-4 py-4 text-xs font-bold uppercase tracking-wide text-[#333]"}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? rows.map((row) => (
            <tr key={row.id} className={`border-b ${compact ? "border-neutral-100" : "border-[#e5e5e5] last:border-b-0"} ${rowClassName}`}>
              {columns.map(({ key, align = "left", render }) => (
                <td key={key} style={{ textAlign: align }} className={compact ? "px-3 py-2 [overflow-wrap:anywhere]" : "break-words px-4 py-3 text-sm text-[#333]"}>
                  {(render ? render(row) : row[key]) ?? "—"}
                </td>
              ))}
            </tr>
          )) : (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-[#777]">
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
