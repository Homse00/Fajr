import { activeDay, desiredSchedule, expireDays, isSessionOver, planSession, resolveFirstDate } from '../planSession';
import { dayKeyOf, formatClock } from '@/utils/time';

const base = { start: '03:15', end: '05:45', intervalMinutes: 5, soundId: 'deep-wake' as const, id: 's1' };

describe('planSession', () => {
  it('pressing start in the evening plans the next morning, starting exactly at 03:15', () => {
    const now = new Date(2026, 11, 14, 22, 0);
    const s = planSession({ ...base, mode: 'today', now });
    expect(s.days).toHaveLength(1);
    expect(s.days[0]!.dayKey).toBe('2026-12-15');
    expect(formatClock(s.days[0]!.alarms[0]!)).toBe('03:15');
    expect(s.days[0]!.alarms).toHaveLength(31);
  });

  it('pressing start before the window today plans today', () => {
    const now = new Date(2026, 11, 15, 1, 0);
    expect(dayKeyOf(resolveFirstDate('03:15', '05:45', 5, now))).toBe('2026-12-15');
  });

  it('pressing start inside the window skips past alarms', () => {
    const now = new Date(2026, 11, 15, 4, 2);
    const s = planSession({ ...base, mode: 'today', now });
    expect(s.days[0]!.dayKey).toBe('2026-12-15');
    expect(formatClock(s.days[0]!.alarms[0]!)).toBe('04:05');
  });

  it('pressing start after the window plans tomorrow', () => {
    const now = new Date(2026, 11, 15, 5, 45);
    expect(dayKeyOf(resolveFirstDate('03:15', '05:45', 5, now))).toBe('2026-12-16');
  });

  it('week mode plans seven consecutive mornings', () => {
    const now = new Date(2026, 11, 14, 22, 0);
    const s = planSession({ ...base, mode: 'week', now });
    expect(s.days.map((d) => d.dayKey)).toEqual([
      '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20', '2026-12-21',
    ]);
    expect(s.days.every((d) => d.alarms.length === 31)).toBe(true);
  });

  it('never schedules more than the budget at once (iOS limit 64)', () => {
    const now = new Date(2026, 11, 14, 22, 0);
    const week = planSession({ ...base, mode: 'week', now });
    const desired = desiredSchedule(week, now, 60);
    expect(desired).toHaveLength(60);
    expect(formatClock(desired[0]!)).toBe('03:15');
    const oneMinute = planSession({ ...base, intervalMinutes: 1, mode: 'today', now });
    expect(oneMinute.days[0]!.alarms).toHaveLength(151);
    expect(desiredSchedule(oneMinute, now, 60)).toHaveLength(60);
  });

  it('expires finished mornings and detects the end of the session', () => {
    const now = new Date(2026, 11, 14, 22, 0);
    const s = planSession({ ...base, mode: 'today', now });
    const after = new Date(2026, 11, 15, 5, 46);
    expect(expireDays(s, after).days[0]!.status).toBe('ended');
    expect(isSessionOver(s, after)).toBe(true);
    expect(isSessionOver(s, new Date(2026, 11, 15, 5, 44))).toBe(false);
  });

  it('activeDay finds the morning that is ringing', () => {
    const s = planSession({ ...base, mode: 'week', now: new Date(2026, 11, 14, 22, 0) });
    expect(activeDay(s, new Date(2026, 11, 16, 4, 5))!.dayKey).toBe('2026-12-16');
    // Strax efter sista larmet räknas samma morgon fortfarande som aktiv.
    expect(activeDay(s, new Date(2026, 11, 16, 5, 47))!.dayKey).toBe('2026-12-16');
    // Mitt på dagen är nästa morgon aktuell.
    expect(activeDay(s, new Date(2026, 11, 16, 12, 0))!.dayKey).toBe('2026-12-17');
  });
});

describe('planSession with per-day windows (times from a city)', () => {
  const windows: Record<string, { start: string; end: string }> = {
    '2026-12-15': { start: '05:58', end: '08:38' },
    '2026-12-16': { start: '05:59', end: '08:39' },
  };
  const windowFor = (d: Date) => windows[dayKeyOf(d)] ?? null;

  it('uses each morning its own Fajr-to-sunrise window', () => {
    const s = planSession({ ...base, intervalMinutes: 10, mode: 'week', now: new Date(2026, 11, 14, 22, 0), windowFor });
    expect(s.days.map((d) => d.dayKey)).toEqual(['2026-12-15', '2026-12-16']);
    expect(formatClock(s.days[0]!.alarms[0]!)).toBe('05:58');
    expect(formatClock(s.days[1]!.alarms[0]!)).toBe('05:59');
    expect(formatClock(s.days[1]!.alarms[s.days[1]!.alarms.length - 1]!)).toBe('08:39');
  });

  it('skips mornings without times', () => {
    const s = planSession({ ...base, mode: 'today', now: new Date(2026, 11, 16, 9, 0), windowFor });
    expect(s.days).toHaveLength(0);
  });

  it('does not crash when the end time is before the start time', () => {
    // Händer medan man ändrar tiderna för hand, t.ex. slut 03:00 och start 04:20.
    const now = new Date(2026, 11, 14, 22, 0);
    expect(() => resolveFirstDate('04:20', '03:00', 5, now)).not.toThrow();
    expect(resolveFirstDate('04:20', '03:00', 5, now)).toEqual(new Date(2026, 11, 15));
    const bad = () => ({ start: '08:00', end: '06:00' });
    expect(planSession({ ...base, mode: 'today', now, windowFor: bad }).days).toHaveLength(0);
  });
});
