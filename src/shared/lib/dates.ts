const localDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function today(at = new Date()) {
  const parts = Object.fromEntries(localDateFormat.formatToParts(at).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function monthPeriod(month: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error('请选择有效月份');
  const year = Number(month.slice(0, 4)),
    m = Number(month.slice(5));
  if (year < 1900 || year > 2200) throw new Error('报告年份应在 1900 至 2200 年之间');
  const last = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return { start: month + '-01', end: month + '-' + last };
}
export function displayDate(date: string) {
  const value = date.includes('T') ? today(new Date(date)) : date;
  return value.replaceAll('-', '.');
}
export function briefDate(date: string) {
  return `${Number(date.slice(5, 7))} 月 ${Number(date.slice(8, 10))} 日`;
}
export function validDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const time = Date.parse(date + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}
export function validatePeriod(start: string, end: string) {
  if (!validDate(start) || !validDate(end) || start > end) throw new Error('请检查报告起止日期');
  if (start < '1900-01-01' || end > '2200-12-31') throw new Error('报告年份应在 1900 至 2200 年之间');
  if (Date.parse(end) - Date.parse(start) > 365 * 86400000) throw new Error('报告周期最多包含 366 天');
}
