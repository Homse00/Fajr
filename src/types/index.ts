/** Klockslag i formatet "HH:MM" (24-timmars). */
export type TimeString = string;

export type Language = 'en' | 'ar';

export type SoundId = 'deep-wake' | 'gentle-rise' | 'strong-alarm' | 'classic' | 'fajr-bell';

/** "today" = bara nästa Fajr. "week" = sju Fajr i följd, aktiverat manuellt en gång. */
export type SessionMode = 'today' | 'week';

export interface AlarmSettings {
  start: TimeString;
  end: TimeString;
  intervalMinutes: number;
  soundId: SoundId;
  language: Language;
  mode: SessionMode;
  keepScreenOn: boolean;
}

export type DayStatus = 'upcoming' | 'completed' | 'cancelled' | 'ended';

/** En Fajr-morgon inom en session. Tider lagras som epoch-millisekunder. */
export interface SessionDay {
  /** Lokalt datum, "YYYY-MM-DD". */
  dayKey: string;
  status: DayStatus;
  alarms: number[];
  completedAt?: number;
}

export interface AlarmSession {
  id: string;
  mode: SessionMode;
  createdAt: number;
  start: TimeString;
  end: TimeString;
  intervalMinutes: number;
  soundId: SoundId;
  days: SessionDay[];
  /** fireAt (som sträng) -> id för det schemalagda larmet i AlarmService. */
  scheduled: Record<string, string>;
}

export interface CompletionRecord {
  dayKey: string;
  completedAt: number;
}
