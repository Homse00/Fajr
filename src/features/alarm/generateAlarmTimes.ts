import { MAX_INTERVAL_MINUTES, MAX_WINDOW_MINUTES, MIN_INTERVAL_MINUTES } from '@/constants/limits';
import type { TimeString } from '@/types';
import { atLocalTime, parseTime, toMinutes } from '@/utils/time';

export type AlarmRangeErrorCode =
  | 'INVALID_START'
  | 'INVALID_END'
  | 'INVALID_INTERVAL'
  | 'END_BEFORE_START'
  | 'WINDOW_TOO_LONG';

export class AlarmRangeError extends Error {
  constructor(public readonly code: AlarmRangeErrorCode) {
    super(code);
    this.name = 'AlarmRangeError';
  }
}

/**
 * Validerar inmatningen och returnerar felkoden, eller null om den är giltig.
 * Slutet får inte ligga före starten: Fajr-fönstret ligger alltid inom samma morgon.
 */
export function validateAlarmRange(
  startTime: TimeString,
  endTime: TimeString,
  intervalMinutes: number,
): AlarmRangeErrorCode | null {
  const start = parseTime(startTime);
  if (!start) return 'INVALID_START';
  const end = parseTime(endTime);
  if (!end) return 'INVALID_END';
  if (
    !Number.isInteger(intervalMinutes) ||
    intervalMinutes < MIN_INTERVAL_MINUTES ||
    intervalMinutes > MAX_INTERVAL_MINUTES
  ) {
    return 'INVALID_INTERVAL';
  }
  const window = toMinutes(end) - toMinutes(start);
  if (window < 0) return 'END_BEFORE_START';
  if (window > MAX_WINDOW_MINUTES) return 'WINDOW_TOO_LONG';
  return null;
}

/**
 * Alla larmtider för en Fajr-morgon: första larmet exakt på starttiden, sedan var
 * `intervalMinutes`:e minut till och med sluttiden.
 *
 * - Tiderna följer väggklockan på det givna datumet, så sommartid ändrar inte klockslagen.
 * - Klockslag som inte finns (vårens timhopp) hoppas över i stället för att flyttas,
 *   vilket annars skulle ge dubbletter.
 * - Resultatet är sorterat och fritt från dubbletter.
 * - Funktionen filtrerar inte bort passerade tider; använd `upcomingAlarms` för det.
 */
export function generateAlarmTimes(
  startTime: TimeString,
  endTime: TimeString,
  intervalMinutes: number,
  date: Date,
): Date[] {
  const error = validateAlarmRange(startTime, endTime, intervalMinutes);
  if (error) throw new AlarmRangeError(error);

  const startMinutes = toMinutes(parseTime(startTime)!);
  const endMinutes = toMinutes(parseTime(endTime)!);

  const seen = new Set<number>();
  const result: Date[] = [];
  for (let m = startMinutes; m <= endMinutes; m += intervalMinutes) {
    const alarm = atLocalTime(date, Math.floor(m / 60), m % 60);
    if (!alarm) continue;
    const ms = alarm.getTime();
    if (seen.has(ms)) continue;
    seen.add(ms);
    result.push(alarm);
  }
  return result.sort((a, b) => a.getTime() - b.getTime());
}

/** Antal larm för inställningarna, utan att kasta fel (för förhandsvisning). */
export function countAlarms(startTime: TimeString, endTime: TimeString, intervalMinutes: number): number {
  if (validateAlarmRange(startTime, endTime, intervalMinutes)) return 0;
  const window = toMinutes(parseTime(endTime)!) - toMinutes(parseTime(startTime)!);
  return Math.floor(window / intervalMinutes) + 1;
}

/** Larm som ännu inte har passerat. */
export function upcomingAlarms(times: Date[], now: Date): Date[] {
  return times.filter((t) => t.getTime() > now.getTime());
}
