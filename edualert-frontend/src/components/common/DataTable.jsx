import { Button } from "./Button";

export function DataTable({
  columns,
  rows,
  loading = false,
  emptyMessage = "No records found.",
  pagination,
  onPageChange,
  rowKey = (row, idx) => row._id || row.id || idx
}) {
  return (
    <div>
      <div className="w-full overflow-x-auto rounded-lg border border-[#E5EAF0]">
        <table className="w-full min-w-[640px] border-collapse bg-white">
          <thead className="bg-[#F5F7FA]">
            <tr>
              {columns.map(col => (
                <th
                  key={col.key}
                  className="whitespace-nowrap border-b border-[#E5EAF0] px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-[#718096]"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5EAF0]">
            {loading ? (
              Array.from({ length: 4 }, (_, idx) => (
                <tr key={idx}>
                  <td colSpan={columns.length} className="px-4 py-3">
                    <div className="h-8 animate-pulse rounded-md bg-[#F5F7FA]" />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-sm text-[#718096]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr
                  key={rowKey(row, index)}
                  className="transition-colors hover:bg-[#F5F7FA]/80"
                >
                  {columns.map(col => (
                    <td
                      key={col.key}
                      className="px-4 py-3.5 align-middle text-[13px] text-[#263746]"
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.total > 0 && onPageChange && (
        <div className="tabular-nums mt-4 flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#718096]">
          <span>
            Page <strong className="font-semibold text-[#263746]">{pagination.page}</strong> of{" "}
            <strong className="font-semibold text-[#263746]">{pagination.totalPages}</strong> (
            {pagination.total} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={!pagination.hasPrevPage}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!pagination.hasNextPage}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
