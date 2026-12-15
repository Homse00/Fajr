import { DEFAULT_ADHAN_SETTINGS } from '@/constants/defaults';
import type { PrayerDay, PrayerName, PrayerReminder } from '@/types';
import { formatClock } from '@/utils/time';
import { formatCountdown, nextPrayer, planReminders } from '../reminders';

const day = (date: string, asr = '13:25'): PrayerDay => ({
  date, fajr: '05:58', sunrise: '08:38', dhuhr: '11:43', asr, maghrib: '14:47', isha: '17:20',
});
const off: PrayerReminder = { atTime: false, before: null, after: null };
const only = (prayer: PrayerName, r: PrayerReminder) =>
  ({ fajr: off, dhuhr: off, asr: off, maghrib: off, isha: off, [prayer]: r }) as Record<PrayerName, PrayerReminder>;

describe('adhan reminders', () => {
  it('plans before, at and after for Asr 13:25', () => {
    const events = planReminders([day('2026-12-15')], only('asr', { atTime: true, before: 10, after: 15 }), new Date(2026, 11, 15, 9, 0));
    expect(events.map((e) => [e.kind, formatClock(e.at)])).toEqual([
      ['before', '13:15'],
      ['at', '13:25'],
      ['after', '13:40'],
    ]);
    expect(events[0]!.id).toBe('2026-12-15:asr:before:10');
  });

  it('skips reminders that already passed', () => {
    const events = planReminders([day('2026-12-15')], only('asr', { atTime: true, before: 10, after: 15 }), new Date(2026, 11, 15, 13, 20));
    expect(events.map((e) => e.kind)).toEqual(['at', 'after']);
  });

  it('covers all five prayers over several days, sorted and unique', () => {
    const events = planReminders([day('2026-12-15'), day('2026-12-16')], DEFAULT_ADHAN_SETTINGS.reminders, new Date(2026, 11, 14, 23, 0));
    // Fajr har "10 min före" i standardinställningen: 6 händelser per dag.
    expect(events).toHaveLength(12);
    const ids = events.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(events.map((e) => e.at.getTime())).toEqual([...events.map((e) => e.at.getTime())].sort((a, b) => a - b));
    expect(formatClock(events[0]!.at)).toBe('05:48');
  });

  it('finds the next prayer, rolling over to tomorrow', () => {
    const days = [day('2026-12-15'), day('2026-12-16')];
    expect(nextPrayer(days, new Date(2026, 11, 15, 12, 0))).toMatchObject({ prayer: 'asr', date: '2026-12-15' });
    expect(nextPrayer(days, new Date(2026, 11, 15, 18, 0))).toMatchObject({ prayer: 'fajr', date: '2026-12-16' });
    expect(nextPrayer([day('2026-12-15')], new Date(2026, 11, 15, 18, 0))).toBeNull();
  });

  it('formats a countdown', () => {
    expect(formatCountdown(65 * 60_000)).toEqual({ h: 1, m: 5 });
    expect(formatCountdown(30_000)).toEqual({ h: 0, m: 1 });
    expect(formatCountdown(-5)).toEqual({ h: 0, m: 0 });
  });
});
