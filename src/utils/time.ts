import type { TimeString } from '@/types';

export interface TimeOfDay {
  hour: number;
  minute: number;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTime(value: TimeString): TimeOfDay | null {
  const match = TIME_PATTERN.exec(value);
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export function toMinutes(time: TimeOfDay): number {
  return time.hour * 60 + time.minute;
}

export function formatTime(time: TimeOfDay): TimeString {
  return `${pad(time.hour)}:${pad(time.minute)}`;
}

export function formatClock(date: Date | number): TimeString {
  const d = typeof date === 'number' ? new Date(date) : date;
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Lokalt datum som "YYYY-MM-DD". */
export function dayKeyOf(date: Date | number): string {
  const d = typeof date === 'number' ? new Date(date) : date;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Lokal midnatt för datumet. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Lägger till kalenderdagar (inte 24-timmarsblock), så att sommartid inte flyttar datumet. */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Skapar ett lokalt klockslag på ett givet datum, eller null om klockslaget inte finns (sommartidshopp). */
export function atLocalTime(date: Date, hour: number, minute: number): Date | null {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute, 0, 0);
  if (result.getHours() !== hour || result.getMinutes() !== minute) return null;
  return result;
}

export function shiftTime(value: TimeString, deltaMinutes: number): TimeString {
  const parsed = parseTime(value) ?? { hour: 0, minute: 0 };
  const total = (((toMinutes(parsed) + deltaMinutes) % 1440) + 1440) % 1440;
  return formatTime({ hour: Math.floor(total / 60), minute: total % 60 });
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}
