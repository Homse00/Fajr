import type { HabitLog, PrayerName } from '@/types';
import { addDays, dayKeyOf } from '@/utils/time';

export function isPrayed(log: HabitLog, dayKey: string, prayer: PrayerName): boolean {
  return log[dayKey]?.[prayer] === true;
}

/** Växlar en bön för en dag. Returnerar en ny logg. */
export function togglePrayer(log: HabitLog, dayKey: string, prayer: PrayerName, value?: boolean): HabitLog {
  const day = { ...(log[dayKey] ?? {}) };
  day[prayer] = value ?? !day[prayer];
  return { ...log, [dayKey]: day };
}

/**
 * Antal dagar i rad som bönen är bedd. Räknar bakåt från i dag; är dagens bön inte
 * markerad ännu räknas serien från i går, så att den inte nollas mitt på dagen.
 */
export function streak(log: HabitLog, prayer: PrayerName, today: Date): number {
  let day = isPrayed(log, dayKeyOf(today), prayer) ? today : addDays(today, -1);
  let count = 0;
  while (isPrayed(log, dayKeyOf(day), prayer)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

/** Längsta serien någonsin. */
export function bestStreak(log: HabitLog, prayer: PrayerName): number {
  const keys = Object.keys(log)
    .filter((k) => isPrayed(log, k, prayer))
    .sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of keys) {
    run = prev !== null && nextDayKey(prev) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  return best;
}

function nextDayKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return dayKeyOf(addDays(new Date(y, m - 1, d), 1));
}

/** Hur många av dagens fem böner som är bedda. */
export function prayedCount(log: HabitLog, dayKey: string): number {
  const day = log[dayKey] ?? {};
  return (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).filter((p) => day[p]).length;
}

export interface MonthCell {
  dayKey: string;
  day: number;
  prayed: boolean;
  future: boolean;
}

/** Alla dagar i en månad, för stjärnkalendern. */
export function monthCells(log: HabitLog, prayer: PrayerName, year: number, month: number, today: Date): MonthCell[] {
  const cells: MonthCell[] = [];
  const todayKey = dayKeyOf(today);
  for (let d = 1; d <= new Date(year, month, 0).getDate(); d += 1) {
    const key = dayKeyOf(new Date(year, month - 1, d));
    cells.push({ dayKey: key, day: d, prayed: isPrayed(log, key, prayer), future: key > todayKey });
  }
  return cells;
}

/** Antal dagar en bön är bedd under en månad. */
export function monthTotal(log: HabitLog, prayer: PrayerName, year: number, month: number): number {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`;
  return Object.keys(log).filter((k) => k.startsWith(prefix) && isPrayed(log, k, prayer)).length;
}

/** Dagar i rad med alla fem böner (räknas från i dag, eller i går om dagen inte är klar). */
export function fullDayStreak(log: HabitLog, today: Date): number {
  const full = (d: Date) => prayedCount(log, dayKeyOf(d)) === 5;
  let day = full(today) ? today : addDays(today, -1);
  let count = 0;
  while (full(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}
