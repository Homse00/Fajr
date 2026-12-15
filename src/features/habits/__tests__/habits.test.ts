import { bestStreak, fullDayStreak, monthCells, monthTotal, prayedCount, streak, togglePrayer } from '../habits';
import type { HabitLog } from '@/types';

const today = new Date(2026, 11, 15, 12, 0);

describe('habit tracker', () => {
  it('toggles prayers per day without touching other days', () => {
    let log: HabitLog = {};
    log = togglePrayer(log, '2026-12-15', 'fajr');
    log = togglePrayer(log, '2026-12-15', 'asr');
    expect(prayedCount(log, '2026-12-15')).toBe(2);
    log = togglePrayer(log, '2026-12-15', 'fajr');
    expect(log['2026-12-15']).toEqual({ fajr: false, asr: true });
    expect(prayedCount(log, '2026-12-14')).toBe(0);
    expect(togglePrayer(log, '2026-12-15', 'isha', true)['2026-12-15']!.isha).toBe(true);
  });

  it('counts the current streak, also before today is marked', () => {
    const log: HabitLog = {
      '2026-12-12': { fajr: true },
      '2026-12-13': { fajr: true },
      '2026-12-14': { fajr: true },
    };
    expect(streak(log, 'fajr', today)).toBe(3);
    expect(streak(togglePrayer(log, '2026-12-15', 'fajr'), 'fajr', today)).toBe(4);
    expect(streak(log, 'dhuhr', today)).toBe(0);
  });

  it('breaks the streak on a missed day', () => {
    const log: HabitLog = { '2026-12-10': { fajr: true }, '2026-12-12': { fajr: true }, '2026-12-14': { fajr: true } };
    expect(streak(log, 'fajr', today)).toBe(1);
  });

  it('finds the best streak across month boundaries', () => {
    const log: HabitLog = {
      '2026-11-29': { fajr: true },
      '2026-11-30': { fajr: true },
      '2026-12-01': { fajr: true },
      '2026-12-02': { fajr: true },
      '2026-12-05': { fajr: true },
    };
    expect(bestStreak(log, 'fajr')).toBe(4);
    expect(bestStreak({}, 'fajr')).toBe(0);
  });

  it('builds a month of star cells', () => {
    const log: HabitLog = { '2026-12-01': { fajr: true }, '2026-12-15': { fajr: true }, '2026-12-20': { fajr: true } };
    const cells = monthCells(log, 'fajr', 2026, 12, today);
    expect(cells).toHaveLength(31);
    expect(cells.filter((c) => c.prayed).map((c) => c.day)).toEqual([1, 15, 20]);
    expect(cells.filter((c) => c.future)).toHaveLength(16);
    expect(monthTotal(log, 'fajr', 2026, 12)).toBe(3);
    expect(monthCells({}, 'fajr', 2027, 2, today)).toHaveLength(28);
  });
});

describe('full-day streak', () => {
  it('counts days where all five prayers are marked', () => {
    const all = { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true };
    expect(fullDayStreak({ '2026-12-13': all, '2026-12-14': all, '2026-12-15': { fajr: true } }, today)).toBe(2);
    expect(fullDayStreak({ '2026-12-14': { ...all, isha: false } }, today)).toBe(0);
  });
});
