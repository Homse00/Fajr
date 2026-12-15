import {
  AlarmRangeError,
  countAlarms,
  generateAlarmTimes,
  upcomingAlarms,
  validateAlarmRange,
} from '../generateAlarmTimes';
import { formatClock } from '@/utils/time';

// Testerna körs i Europe/Stockholm (se jest.global-setup.js).
const DAY = new Date(2026, 11, 15); // 15 dec 2026, normaltid
const clocks = (dates: Date[]) => dates.map((d) => formatClock(d));

describe('generateAlarmTimes', () => {
  it('runs in the Stockholm time zone', () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('Europe/Stockholm');
  });

  it('03:15 to 05:45 every 5 minutes gives 31 alarms, first exactly at 03:15', () => {
    const times = generateAlarmTimes('03:15', '05:45', 5, DAY);
    expect(times).toHaveLength(31);
    expect(formatClock(times[0]!)).toBe('03:15');
    expect(formatClock(times[1]!)).toBe('03:20');
    expect(formatClock(times[30]!)).toBe('05:45');
    expect(clocks(times).slice(0, 7)).toEqual(['03:15', '03:20', '03:25', '03:30', '03:35', '03:40', '03:45']);
    expect(times.every((t) => t.getDate() === 15 && t.getSeconds() === 0)).toBe(true);
    expect(countAlarms('03:15', '05:45', 5)).toBe(31);
  });

  it('one-minute intervals include every minute', () => {
    const times = generateAlarmTimes('04:00', '04:10', 1, DAY);
    expect(clocks(times)).toEqual([
      '04:00', '04:01', '04:02', '04:03', '04:04', '04:05', '04:06', '04:07', '04:08', '04:09', '04:10',
    ]);
    expect(generateAlarmTimes('03:15', '05:45', 1, DAY)).toHaveLength(151);
  });

  it('ten-minute intervals stop at or before the end time', () => {
    expect(clocks(generateAlarmTimes('03:15', '04:00', 10, DAY))).toEqual([
      '03:15', '03:25', '03:35', '03:45', '03:55',
    ]);
    expect(generateAlarmTimes('03:15', '05:45', 10, DAY)).toHaveLength(16);
  });

  it('start equal to end gives exactly one alarm', () => {
    expect(clocks(generateAlarmTimes('04:30', '04:30', 5, DAY))).toEqual(['04:30']);
    expect(countAlarms('04:30', '04:30', 5)).toBe(1);
  });

  it('rejects invalid ranges and input', () => {
    expect(() => generateAlarmTimes('05:45', '03:15', 5, DAY)).toThrow(AlarmRangeError);
    expect(validateAlarmRange('05:45', '03:15', 5)).toBe('END_BEFORE_START');
    expect(validateAlarmRange('3:15', '05:45', 5)).toBe('INVALID_START');
    expect(validateAlarmRange('24:00', '05:45', 5)).toBe('INVALID_START');
    expect(validateAlarmRange('03:15', '05:60', 5)).toBe('INVALID_END');
    expect(validateAlarmRange('03:15', '05:45', 0)).toBe('INVALID_INTERVAL');
    expect(validateAlarmRange('03:15', '05:45', -5)).toBe('INVALID_INTERVAL');
    expect(validateAlarmRange('03:15', '05:45', 2.5)).toBe('INVALID_INTERVAL');
    expect(validateAlarmRange('03:15', '05:45', 31)).toBe('INVALID_INTERVAL');
    expect(validateAlarmRange('00:00', '23:59', 5)).toBe('WINDOW_TOO_LONG');
    expect(countAlarms('05:45', '03:15', 5)).toBe(0);
    try {
      generateAlarmTimes('03:15', '05:45', 0, DAY);
    } catch (e) {
      expect((e as AlarmRangeError).code).toBe('INVALID_INTERVAL');
    }
  });

  it('filters times already in the past without shifting the pattern', () => {
    const times = generateAlarmTimes('03:15', '05:45', 5, DAY);
    const now = new Date(2026, 11, 15, 4, 7);
    const upcoming = upcomingAlarms(times, now);
    expect(formatClock(upcoming[0]!)).toBe('04:10');
    expect(upcoming).toHaveLength(20);
    // Exakt på ett larmklockslag räknas det larmet som passerat.
    expect(formatClock(upcomingAlarms(times, new Date(2026, 11, 15, 4, 5))[0]!)).toBe('04:10');
    expect(upcomingAlarms(times, new Date(2026, 11, 15, 6, 0))).toHaveLength(0);
  });

  it('never produces duplicates and is sorted', () => {
    for (const interval of [1, 2, 3, 5, 7, 10, 15, 30]) {
      const ms = generateAlarmTimes('03:15', '05:45', interval, DAY).map((d) => d.getTime());
      expect(new Set(ms).size).toBe(ms.length);
      expect([...ms].sort((a, b) => a - b)).toEqual(ms);
    }
  });

  it('uses the given date, including month and year changes', () => {
    const times = generateAlarmTimes('03:15', '03:25', 5, new Date(2026, 11, 31, 23, 59));
    expect(times.map((t) => [t.getFullYear(), t.getMonth(), t.getDate()])).toEqual([
      [2026, 11, 31],
      [2026, 11, 31],
      [2026, 11, 31],
    ]);
    const nextYear = generateAlarmTimes('03:15', '03:15', 5, new Date(2027, 0, 1));
    expect(nextYear[0]!.getFullYear()).toBe(2027);
    expect(nextYear[0]!.getMonth()).toBe(0);
  });

  it('skips non-existent times when clocks spring forward (29 March 2026)', () => {
    const springForward = new Date(2026, 2, 29);
    const times = generateAlarmTimes('01:50', '03:10', 10, springForward);
    // 02:00–02:59 finns inte den natten i Stockholm.
    expect(clocks(times)).toEqual(['01:50', '03:00', '03:10']);
    const ms = times.map((t) => t.getTime());
    expect(new Set(ms).size).toBe(ms.length);
    // 01:50 till 03:00 är bara 10 verkliga minuter den natten.
    expect((ms[1]! - ms[0]!) / 60000).toBe(10);
  });

  it('keeps wall-clock times when clocks fall back (25 October 2026)', () => {
    const fallBack = new Date(2026, 9, 25);
    const times = generateAlarmTimes('01:50', '03:10', 20, fallBack);
    expect(clocks(times)).toEqual(['01:50', '02:10', '02:30', '02:50', '03:10']);
    const ms = times.map((t) => t.getTime());
    expect(new Set(ms).size).toBe(ms.length);
    expect([...ms].sort((a, b) => a - b)).toEqual(ms);
  });

  it('keeps the same wall-clock times on both sides of a DST change', () => {
    const before = clocks(generateAlarmTimes('03:15', '05:45', 5, new Date(2026, 2, 28)));
    const after = clocks(generateAlarmTimes('03:15', '05:45', 5, new Date(2026, 2, 30)));
    expect(after).toEqual(before);
  });
});
