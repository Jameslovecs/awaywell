export function today() {
  return localDate(new Date());
}
export function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + n);
  return localDate(d);
}
export function daysBetween(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
}
export function tripDays(start: string, end: string) {
  return Array.from({ length: Math.max(1, Math.min(61, daysBetween(start, end) + 1)) }, (_, i) =>
    addDays(start, i),
  );
}
export function prettyDate(
  date: string,
  opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
) {
  return new Date(date + 'T12:00:00').toLocaleDateString('en-US', opts);
}
export function dateRange(start: string, end: string) {
  return `${prettyDate(start)} – ${prettyDate(end, { month: 'short', day: 'numeric', year: 'numeric' })}`;
}
export function money(n: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
    minimumFractionDigits: 0,
  }).format(n);
}
