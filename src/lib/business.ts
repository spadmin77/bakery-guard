const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: import.meta.env.VITE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});
export function businessDate(now = new Date()) {
  const p = Object.fromEntries(
    formatter.formatToParts(now).map((x) => [x.type, x.value]),
  );
  const offset =
    Number(p.hour) < Number(import.meta.env.VITE_CUTOFF_HOUR) ? 1 : 0;
  return new Date(Date.UTC(+p.year, +p.month - 1, +p.day - offset))
    .toISOString()
    .slice(0, 10);
}

export function displayDate(day: string) {
  if (!day) return "";
  const d = new Date(day.slice(0, 10) + "T12:00:00");
  if (Number.isNaN(d.valueOf())) return day;
  return d.toLocaleDateString(document.documentElement.lang || "en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
