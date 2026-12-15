import { SCHEDULE_BUDGET, WEEK_LENGTH_DAYS } from '@/constants/limits';
import type { AlarmSession, SessionDay, SessionMode, SoundId, TimeString } from '@/types';
import { addDays, dayKeyOf, startOfDay } from '@/utils/time';
import { AlarmRangeError, generateAlarmTimes, upcomingAlarms } from './generateAlarmTimes';

/**
 * Kommande larm för ett fönster, eller inga alls om fönstret är ogiltigt
 * (t.ex. slut före start medan användaren håller på att ändra tiderna).
 */
function alarmsFor(start: TimeString, end: TimeString, intervalMinutes: number, date: Date, now: Date): Date[] {
  try {
    return upcomingAlarms(generateAlarmTimes(start, end, intervalMinutes, date), now);
  } catch (e) {
    if (e instanceof AlarmRangeError) return [];
    throw e;
  }
}

/** Fajr-fönster för ett visst datum (t.ex. Fajr till soluppgång från en stads tabell). */
export type WindowFor = (date: Date) => { start: TimeString; end: TimeString } | null;

export interface PlanInput {
  start: TimeString;
  end: TimeString;
  /** Om satt: varje morgon får sitt eget fönster i stället för start/end. */
  windowFor?: WindowFor;
  intervalMinutes: number;
  soundId: SoundId;
  mode: SessionMode;
  now: Date;
  id: string;
}

/**
 * Vilken morgon gäller "nästa Fajr"? I dag om minst ett larm återstår i dag,
 * annars i morgon. Trycker man START klockan 22:00 gäller det alltså nästa morgon.
 */
export function resolveFirstDate(
  start: TimeString,
  end: TimeString,
  intervalMinutes: number,
  now: Date,
  windowFor?: WindowFor,
): Date {
  const today = startOfDay(now);
  const w = windowFor ? windowFor(today) : { start, end };
  const todays = w ? alarmsFor(w.start, w.end, intervalMinutes, today, now) : [];
  return todays.length > 0 ? today : addDays(today, 1);
}

/** Bygger en ny session. Passerade larm i dag tas bort; första larmet blir nästa kommande. */
export function planSession(input: PlanInput): AlarmSession {
  const { start, end, intervalMinutes, now, windowFor } = input;
  const first = resolveFirstDate(start, end, intervalMinutes, now, windowFor);
  const dayCount = input.mode === 'week' ? WEEK_LENGTH_DAYS : 1;

  const days: SessionDay[] = [];
  for (let i = 0; i < dayCount; i += 1) {
    const date = addDays(first, i);
    const w = windowFor ? windowFor(date) : { start, end };
    if (!w) continue;
    const alarms = alarmsFor(w.start, w.end, intervalMinutes, date, now).map((d) => d.getTime());
    if (alarms.length === 0) continue;
    days.push({ dayKey: dayKeyOf(date), status: 'upcoming', alarms });
  }

  return {
    id: input.id,
    mode: input.mode,
    createdAt: now.getTime(),
    start,
    end,
    intervalMinutes,
    soundId: input.soundId,
    days,
    scheduled: {},
  };
}

/** Alla larm i sessionen som fortfarande ska ringa (dagen är inte avslutad och tiden har inte passerat). */
export function pendingAlarms(session: AlarmSession, now: Date): number[] {
  return session.days
    .filter((d) => d.status === 'upcoming')
    .flatMap((d) => d.alarms)
    .filter((t) => t > now.getTime())
    .sort((a, b) => a - b);
}

/**
 * Vilka larm som ska vara schemalagda just nu: de tidigaste väntande larmen, högst `budget` stycken.
 * Resten väntar och schemaläggs när appen öppnas igen (iOS-gränsen på 64 notiser).
 */
export function desiredSchedule(session: AlarmSession, now: Date, budget = SCHEDULE_BUDGET): number[] {
  return pendingAlarms(session, now).slice(0, budget);
}

/** Den dag som är "aktuell": första dagen som inte är avslutad och har larm kvar. */
export function currentDay(session: AlarmSession, now: Date): SessionDay | undefined {
  return session.days.find((d) => d.status === 'upcoming' && d.alarms.some((t) => t > now.getTime()));
}

/** Markerar dagar vars sista larm har passerat som "ended". Returnerar en ny session. */
export function expireDays(session: AlarmSession, now: Date): AlarmSession {
  return {
    ...session,
    days: session.days.map((d) =>
      d.status === 'upcoming' && d.alarms.every((t) => t <= now.getTime()) ? { ...d, status: 'ended' } : d,
    ),
  };
}

/** Sessionen är slut när ingen dag har larm kvar. */
export function isSessionOver(session: AlarmSession, now: Date): boolean {
  return pendingAlarms(session, now).length === 0;
}

/**
 * Den dag som just nu ringer eller ringde senast (inom ett intervall), eller nästa dag.
 * Används av "Jag är vaken" och "Avbryt dagens larm".
 */
export function activeDay(session: AlarmSession, now: Date): SessionDay | undefined {
  const t = now.getTime();
  const graceMs = session.intervalMinutes * 60_000;
  const ringing = session.days.find(
    (d) =>
      d.status === 'upcoming' &&
      d.alarms.length > 0 &&
      d.alarms[0]! - graceMs <= t &&
      t <= d.alarms[d.alarms.length - 1]! + graceMs,
  );
  return ringing ?? currentDay(session, now);
}
