export default function DataTable({ columns, rows, label, emptyMessage = "No records found." }) {
  return (
    <div className="w-full overflow-x-auto border border-[#d9d9d9] bg-white">
      <table aria-label={label} className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-[#d9d9d9] bg-[#f7f7f7]">
            {columns.map(({ key, label, align = "left", width }) => (
              <th
                key={key}
                scope="col"
                style={{ textAlign: align, width }}
                className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-[#333]"
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? rows.map((row) => (
            <tr key={row.id} className="border-b border-[#e5e5e5] last:border-b-0">
              {columns.map(({ key, align = "left", render }) => (
                <td key={key} style={{ textAlign: align }} className="break-words px-4 py-3 text-sm text-[#333]">
                  {render ? render(row) : row[key] ?? "—"}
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
