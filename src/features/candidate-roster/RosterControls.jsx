import { Search } from "lucide-react";

export function TableToolbar({
  children,
  onClear,
  onSearchChange,
  resultCount,
  searchPlaceholder,
  searchTerm,
}) {
  return (
    <div className="border-b border-white/10 bg-[var(--role-surface)] p-3">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              aria-label={searchPlaceholder}
              value={searchTerm}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder}
              className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-9 pr-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400/40 focus:ring-1 focus:ring-violet-500/30"
            />
          </div>
          {children}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            {resultCount.toLocaleString("en-IN")} rows
          </span>
          <button
            type="button"
            onClick={onClear}
            className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-slate-400 transition hover:border-violet-400/30 hover:text-slate-200"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}

export function FilterSelect({ label, onChange, options, value }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 min-w-[150px] rounded-xl border border-white/10 bg-[var(--role-panel)] px-3 text-sm font-medium text-slate-200 outline-none transition hover:border-violet-400/30 focus:border-violet-400/40 focus:ring-1 focus:ring-violet-500/30"
    >
      <option value="">{label}</option>
      {options.map((option) => {
        const optionValue = typeof option === "string" ? option : option.value;
        const optionLabel = typeof option === "string" ? option : option.label;
        return (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        );
      })}
    </select>
  );
}

function getKitStatusClass(status) {
  if (status === "Completed") return "border-emerald-500/25 bg-emerald-500/10 text-emerald-300";
  if (status === "Partial") return "border-amber-500/25 bg-amber-500/10 text-amber-300";
  return "border-slate-500/25 bg-slate-500/10 text-slate-300";
}

export function RosterStatus({ status }) {
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getKitStatusClass(status)}`}>
    {status}
  </span>;
}
