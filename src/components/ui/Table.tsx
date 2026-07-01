import React, { useState } from "react";

export interface ColumnDef<T> {
  key: string;
  header: string;
  cell?: (item: T) => React.ReactNode;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  filterable?: boolean;
}

interface TableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  keyExtractor: (item: T) => string | number;
  emptyMessage?: string;

  // Sorting
  sortColumn?: string | null;
  sortDirection?: "asc" | "desc" | null;
  onSort?: (columnKey: string) => void;

  // Pagination
  page?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;

  // Filtering
  filters?: Record<string, string>;
  onFilterChange?: (columnKey: string, value: string) => void;

  // Global Search
  globalSearch?: string;
  onGlobalSearchChange?: (value: string) => void;
}

function FilterPopover({ value, onChange, onClose }: { value: string, onChange: (val: string) => void, onClose: () => void }) {
  return (
    <div className="absolute z-50 mt-2 p-3 bg-white dark:bg-surface border border-border rounded-lg shadow-lg w-48 font-normal text-text left-0" onClick={e => e.stopPropagation()}>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="กรองข้อมูล..."
        className="w-full px-3 py-1.5 border border-border rounded-md text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary bg-transparent"
        autoFocus
      />
      <div className="flex justify-end mt-3 gap-2">
        <button type="button" onClick={() => { onChange(""); onClose(); }} className="text-xs text-text-muted hover:text-text">ล้าง</button>
        <button type="button" onClick={onClose} className="text-xs text-primary font-medium hover:underline">ตกลง</button>
      </div>
    </div>
  );
}

export default function Table<T>({
  data,
  columns,
  keyExtractor,
  emptyMessage = "No data available",
  sortColumn,
  sortDirection,
  onSort,
  page,
  totalPages,
  onPageChange,
  filters = {},
  onFilterChange,
  globalSearch,
  onGlobalSearchChange,
}: TableProps<T>) {
  const [activeFilterCol, setActiveFilterCol] = useState<string | null>(null);

  return (
    <div className="w-full flex flex-col gap-4 p-4">
      {onGlobalSearchChange && (
        <div className="flex justify-end">
          <div className="relative w-full max-w-xs">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="ค้นหาทั้งหมด..."
              value={globalSearch || ""}
              onChange={(e) => onGlobalSearchChange(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white dark:bg-surface border border-border rounded-lg text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all shadow-sm"
            />
          </div>
        </div>
      )}

      <div className="w-full overflow-x-auto rounded-xl border border-border bg-white dark:bg-surface shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
        <table className="w-full border-collapse text-sm text-left">
          <thead className="bg-primary/5 dark:bg-primary/10 sticky top-0 z-10 backdrop-blur-sm">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`border-b border-border px-5 py-4 text-xs font-bold text-primary dark:text-primary-light uppercase tracking-wider whitespace-nowrap relative ${col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left"
                    }`}
                >
                  <div className={`flex items-center gap-1 ${col.align === "right" ? "justify-end" : col.align === "center" ? "justify-center" : "justify-start"}`}>
                    <span
                      className={col.sortable ? "cursor-pointer hover:underline select-none" : "select-none"}
                      onClick={() => col.sortable && onSort && onSort(col.key)}
                    >
                      {col.header}
                    </span>

                    {col.sortable && sortColumn === col.key && (
                      <span className="text-primary ml-1 select-none">
                        {sortDirection === "asc" ? "↑" : "↓"}
                      </span>
                    )}

                    {col.filterable && (
                      <div className="relative inline-block ml-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveFilterCol(activeFilterCol === col.key ? null : col.key);
                          }}
                          className={`p-1 rounded-md transition-colors ${filters[col.key] ? 'text-primary bg-primary/10' : 'text-gray-400 hover:text-primary hover:bg-primary/5'}`}
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                          </svg>
                        </button>
                        {activeFilterCol === col.key && onFilterChange && (
                          <FilterPopover
                            value={filters[col.key] || ""}
                            onChange={(val) => onFilterChange(col.key, val)}
                            onClose={() => setActiveFilterCol(null)}
                          />
                        )}
                      </div>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&>tr:last-child>td]:border-b-0 divide-y divide-border/60">
            {data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-12 text-center">
                  <div className="flex flex-col items-center justify-center text-text-muted">
                    <svg className="w-12 h-12 mb-3 text-gray-300 dark:text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                    <span className="text-sm font-medium">{emptyMessage}</span>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((item) => (
                <tr key={keyExtractor(item)} className="transition-colors duration-200 hover:bg-primary/2 dark:hover:bg-primary/2 group">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-5 py-3.5 text-text  transition-colors ${col.align === "right" ? "text-right" : col.align === "center" ? "text-center" : "text-left"}`}
                    >
                      {col.cell ? col.cell(item) : (item as Record<string, unknown>)[col.key] as React.ReactNode}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages !== undefined && page !== undefined && onPageChange && totalPages > 0 && (
        <div className="flex justify-between items-center px-1 py-2">
          <div className="text-sm text-text-muted">
            หน้าที่ <span className="font-medium text-text">{page}</span> จาก <span className="font-medium text-text">{totalPages}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1}
              className="px-4 py-1.5 text-sm font-medium border border-border rounded-md bg-white dark:bg-surface text-text hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              ก่อนหน้า
            </button>
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages}
              className="px-4 py-1.5 text-sm font-medium border border-border rounded-md bg-white dark:bg-surface text-text hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              ถัดไป
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
