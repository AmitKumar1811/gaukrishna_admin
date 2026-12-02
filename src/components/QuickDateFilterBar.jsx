import React from "react";
import { FiCalendar, FiRotateCcw, FiSearch, FiX } from "react-icons/fi";
import { DATE_PRESETS } from "../utils/dateFilters";

export default function QuickDateFilterBar({
  searchTerm,
  onSearchChange,
  searchPlaceholder = "Search...",
  dateRange,
  onDateRangeChange,
  customStart,
  customEnd,
  onCustomStartChange,
  onCustomEndChange,
  hasActiveFilters,
  onReset,
  todayLabel = "Today",
  children,
}) {
  return (
    <div className="bg-white p-4 md:p-5 rounded-2xl shadow-card border border-slate-100 space-y-3.5">
      {/* Row 1: Quick Date Pills + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            <FiCalendar className="w-3.5 h-3.5" />
            Date:
          </span>
          {DATE_PRESETS.map((preset) => {
            const isActive = dateRange === preset.key;
            const displayLabel = preset.key === "today" ? todayLabel : preset.label;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => onDateRangeChange(preset.key)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-bold transition-all cursor-pointer border ${
                  isActive
                    ? "bg-brand-700 text-white border-brand-700 shadow-sm"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:border-brand-300 hover:text-brand-700"
                }`}
              >
                {displayLabel}
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="px-3 py-1.5 text-[12px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-full transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FiRotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Optional Custom Date Range */}
      {dateRange === "custom" && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-500">From:</label>
            <input
              type="date"
              value={customStart}
              onChange={(e) => onCustomStartChange(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-brand-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-500">To:</label>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => onCustomEndChange(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>
      )}

      {/* Row 2: Search + Extra Dropdown Filters */}
      <div className="flex flex-col lg:flex-row gap-2.5 pt-2.5 border-t border-slate-100">
        <div className="relative flex-1 min-w-[220px]">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[13px] text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all font-medium"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <FiX className="w-4 h-4" />
            </button>
          )}
        </div>

        {children && (
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}
