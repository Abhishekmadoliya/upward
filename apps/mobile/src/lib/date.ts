const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function toISODate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(iso: string, delta: number): string {
  const dt = fromISODate(iso);
  dt.setDate(dt.getDate() + delta);
  return toISODate(dt);
}

export function getDateStrip(centerIso: string, pastDays = 3, futureDays = 3) {
  const days: { iso: string; dayShort: string; dayNum: number; isToday: boolean; isSelected: boolean }[] = [];
  const today = toISODate();
  for (let i = -pastDays; i <= futureDays; i++) {
    const iso = addDays(centerIso, i);
    const dt = fromISODate(iso);
    days.push({
      iso,
      dayShort: DAY_SHORT[dt.getDay()],
      dayNum: dt.getDate(),
      isToday: iso === today,
      isSelected: iso === centerIso,
    });
  }
  return days;
}

export function getIsoWeekday(iso: string): number {
  const d = fromISODate(iso).getDay(); // 0=Sun..6=Sat
  return d === 0 ? 7 : d; // 1=Mon..7=Sun
}

export function formatFriendlyDate(iso: string): string {
  const today = toISODate();
  if (iso === today) return 'Today';
  if (iso === addDays(today, -1)) return 'Yesterday';
  if (iso === addDays(today, 1)) return 'Tomorrow';
  const dt = fromISODate(iso);
  return `${DAY_SHORT[dt.getDay()]}, ${dt.getDate()} ${MONTH_SHORT[dt.getMonth()]}`;
}

export function formatFullDate(iso: string): string {
  const dt = fromISODate(iso);
  return `${DAY_FULL[dt.getDay()]}, ${dt.getDate()} ${MONTH_SHORT[dt.getMonth()]}`;
}

export function getMondayOfWeek(iso: string = toISODate()): string {
  const wd = getIsoWeekday(iso); // 1=Mon..7=Sun
  return addDays(iso, -(wd - 1));
}

export function formatSeconds(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function normalizeId(obj: any): string {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return String(obj.id || obj._id || '');
}
