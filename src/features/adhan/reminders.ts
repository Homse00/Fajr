import type { PrayerDay, PrayerName, PrayerReminder } from '@/types';
import { atLocalTime, parseTime } from '@/utils/time';

export type ReminderKind = 'before' | 'at' | 'after';

export interface ReminderEvent {
  /** Unik nyckel, t.ex. "2026-12-15:asr:before:10". */
  id: string;
  at: Date;
  prayer: PrayerName;
  kind: ReminderKind;
  minutes: number;
  prayerTime: string;
}

const ORDER: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

function dateOf(key: string): Date {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
}

/**
 * Alla kommande påminnelser för de givna dagarna: X minuter före, vid bönetiden
 * (adhan) och Y minuter efter, enligt användarens val per bön. Sorterade, utan dubbletter
 * och bara de som ligger efter `now`.
 */
export function planReminders(
  days: PrayerDay[],
  reminders: Record<PrayerName, PrayerReminder>,
  now: Date,
): ReminderEvent[] {
  const events = new Map<string, ReminderEvent>();
  for (const day of days) {
    const date = dateOf(day.date);
    for (const prayer of ORDER) {
      const r = reminders[prayer];
      const parsed = parseTime(day[prayer]);
      if (!r || !parsed) continue;
      const base = atLocalTime(date, parsed.hour, parsed.minute);
      if (!base) continue;
      const add = (kind: ReminderKind, minutes: number, offset: number) => {
        const at = new Date(base.getTime() + offset * 60_000);
        if (at.getTime() <= now.getTime()) return;
        const id = `${day.date}:${prayer}:${kind}:${minutes}`;
        events.set(id, { id, at, prayer, kind, minutes, prayerTime: day[prayer] });
      };
      if (r.before !== null && r.before > 0) add('before', r.before, -r.before);
      if (r.atTime) add('at', 0, 0);
      if (r.after !== null && r.after > 0) add('after', r.after, r.after);
    }
  }
  return [...events.values()].sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** Nästa bön (och tiden kvar) från `now`, med morgondagens Fajr som reserv. */
export function nextPrayer(days: PrayerDay[], now: Date): { prayer: PrayerName; at: Date; date: string } | null {
  for (const day of days) {
    const date = dateOf(day.date);
    for (const prayer of ORDER) {
      const p = parseTime(day[prayer]);
      const at = p ? atLocalTime(date, p.hour, p.minute) : null;
      if (at && at.getTime() > now.getTime()) return { prayer, at, date: day.date };
    }
  }
  return null;
}

/** "1 h 05 min" eller "12 min". */
export function formatCountdown(ms: number): { h: number; m: number } {
  const total = Math.max(0, Math.ceil(ms / 60_000));
  return { h: Math.floor(total / 60), m: total % 60 };
}
