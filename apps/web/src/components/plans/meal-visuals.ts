export const WEEKDAY_OPTIONS = [
  { dow: 1, short: 'Mon', label: 'Monday' },
  { dow: 2, short: 'Tue', label: 'Tuesday' },
  { dow: 3, short: 'Wed', label: 'Wednesday' },
  { dow: 4, short: 'Thu', label: 'Thursday' },
  { dow: 5, short: 'Fri', label: 'Friday' },
  { dow: 6, short: 'Sat', label: 'Saturday' },
  { dow: 7, short: 'Sun', label: 'Sunday' },
] as const;

export function getIsoWeekdayFromDateStr(dateStr: string): number {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return 1;
  const js = d.getDay();
  return js === 0 ? 7 : js; // 1=Mon..7=Sun
}

export function getMealImageUrl(name = '', mealType = 'lunch', explicitImageUrl?: string): string {
  if (explicitImageUrl && explicitImageUrl.trim()) {
    return explicitImageUrl.trim();
  }
  const lower = `${name} ${mealType}`.toLowerCase();
  if (
    lower.includes('oat') ||
    lower.includes('chilla') ||
    lower.includes('idli') ||
    lower.includes('dosa') ||
    lower.includes('poha') ||
    lower.includes('breakfast')
  ) {
    return '/images/meal-breakfast.jpg';
  }
  if (
    lower.includes('dal') ||
    lower.includes('rajma') ||
    lower.includes('chole') ||
    lower.includes('roti') ||
    lower.includes('phulka') ||
    lower.includes('chapati')
  ) {
    return '/images/food-dal-curry.jpg';
  }
  if (
    lower.includes('paneer') ||
    lower.includes('tofu') ||
    lower.includes('curd') ||
    lower.includes('dahi') ||
    lower.includes('milk') ||
    lower.includes('ghee')
  ) {
    return '/images/food-paneer-dairy.jpg';
  }
  if (lower.includes('egg') || lower.includes('chicken breast')) {
    return '/images/food-egg-protein.jpg';
  }
  if (
    lower.includes('almond') ||
    lower.includes('chana') ||
    lower.includes('peanut') ||
    lower.includes('banana') ||
    lower.includes('apple') ||
    lower.includes('whey') ||
    lower.includes('snack') ||
    lower.includes('yogurt')
  ) {
    return '/images/meal-snack.jpg';
  }
  if (
    lower.includes('fish') ||
    lower.includes('rohu') ||
    lower.includes('surmai') ||
    lower.includes('tandoori') ||
    lower.includes('dinner')
  ) {
    return '/images/meal-dinner.jpg';
  }
  return '/images/meal-lunch.jpg';
}

export function estimatePrepMinutes(mealType: string, itemCount: number): number {
  if (mealType === 'snacks') return Math.max(2, itemCount * 2);
  if (mealType === 'breakfast') return Math.max(5, itemCount * 4);
  return Math.max(10, itemCount * 7);
}
