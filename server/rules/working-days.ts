/**
 * Working days are Monday to Friday; public holidays are ignored.
 * Dates are plain YYYY-MM-DD strings, so they compare correctly with < and >
 * and never shift because of time zones.
 */
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function nextDay(date: string): string {
  return new Date(Date.parse(date) + ONE_DAY_MS).toISOString().slice(0, 10);
}

export function isWorkingDay(date: string): boolean {
  const weekday = new Date(date).getUTCDay(); // 0 = Sunday, 6 = Saturday
  return weekday !== 0 && weekday !== 6;
}

/** Day 1 is the first working day after `date`. */
export function addWorkingDays(date: string, days: number): string {
  let result = date;
  let remaining = days;
  while (remaining > 0) {
    result = nextDay(result);
    if (isWorkingDay(result)) remaining--;
  }
  return result;
}

/** Working days after `from`, up to and including `to`. Negative when `to` is in the past. */
export function workingDaysBetween(from: string, to: string): number {
  if (to < from) return -workingDaysBetween(to, from);
  let count = 0;
  for (let date = from; date < to; ) {
    date = nextDay(date);
    if (isWorkingDay(date)) count++;
  }
  return count;
}
