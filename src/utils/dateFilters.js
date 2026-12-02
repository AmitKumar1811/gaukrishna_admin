export const DATE_PRESETS = [
  { key: "all", label: "All Time" },
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "week", label: "Last 7 Days" },
  { key: "month", label: "This Month" },
  { key: "custom", label: "Custom" },
];

export function getLocalDateBounds(dateRange, customStart = "", customEnd = "") {
  const now = new Date();
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  if (dateRange === "today") {
    return { startDate: startOfDay(now).toISOString(), endDate: endOfDay(now).toISOString() };
  }
  if (dateRange === "yesterday") {
    const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return { startDate: startOfDay(y).toISOString(), endDate: endOfDay(y).toISOString() };
  }
  if (dateRange === "week") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    return { startDate: startOfDay(start).toISOString(), endDate: endOfDay(now).toISOString() };
  }
  if (dateRange === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startDate: startOfDay(start).toISOString(), endDate: endOfDay(now).toISOString() };
  }
  if (dateRange === "custom") {
    const result = {};
    if (customStart) {
      const s = new Date(`${customStart}T00:00:00`);
      if (!Number.isNaN(s.getTime())) result.startDate = s.toISOString();
    }
    if (customEnd) {
      const e = new Date(`${customEnd}T23:59:59.999`);
      if (!Number.isNaN(e.getTime())) result.endDate = e.toISOString();
    }
    return result;
  }
  return {};
}

export function appendDateFilterParams(params, dateRange, customStart = "", customEnd = "") {
  if (!dateRange || dateRange === "all") return;
  params.append("dateRange", dateRange);
  const { startDate, endDate } = getLocalDateBounds(dateRange, customStart, customEnd);
  if (startDate) params.append("startDate", startDate);
  if (endDate) params.append("endDate", endDate);
}
