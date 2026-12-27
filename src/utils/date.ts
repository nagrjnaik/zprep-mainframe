export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return getLocalDateKey(dt);
}

export function isDueOnOrBefore(dueDateKey: string | null, todayKey: string): boolean {
  if (!dueDateKey) return false;
  return dueDateKey <= todayKey;
}

export function formatReadableDate(date: Date = new Date()): string {
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${days[date.getDay()]} · ${months[date.getMonth()]} ${date.getDate()}`;
}

export function formatDueLabel(dueDateKey: string | null, todayKey: string): string {
  if (!dueDateKey) return 'Not scheduled';
  if (dueDateKey <= todayKey) return 'Due today';
  const tomorrow = shiftDateKey(todayKey, 1);
  if (dueDateKey === tomorrow) return 'Tomorrow';
  const [ty, tm, td] = todayKey.split('-').map(Number);
  const [dy, dm, dd] = dueDateKey.split('-').map(Number);
  const t = new Date(ty, (tm || 1) - 1, td || 1).getTime();
  const d = new Date(dy, (dm || 1) - 1, dd || 1).getTime();
  const diff = Math.round((d - t) / (1000 * 60 * 60 * 24));
  if (diff > 0) return `In ${diff}d`;
  return dueDateKey;
}
