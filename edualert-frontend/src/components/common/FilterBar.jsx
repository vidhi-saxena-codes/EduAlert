import { Search } from "lucide-react";

export function FilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  children
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5 [&_select]:rounded-lg [&_select]:border-[#E5EAF0] [&_select]:text-[#263746] [&_select]:focus:border-[#287C78]">
      {onSearchChange && (
        <div className="relative min-w-[220px] max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#718096]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchValue}
            onChange={e => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="ea-input pl-9"
          />
        </div>
      )}
      {children}
    </div>
  );
}
