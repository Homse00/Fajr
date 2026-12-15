/** Klockslag i formatet "HH:MM" (24-timmars). */
export type TimeString = string;

export type Language = 'en' | 'ar' | 'sv';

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
  /** Manuella tider, eller Fajr till soluppgång från vald stad. */
  fajrSource: FajrSource;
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

// ---------------------------------------------------------------------------
// Bönetider (Adhan-sidan och Fajr-sidans API-läge)

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type TimeKey = PrayerName | 'sunrise';

/** En dags tider som "HH:MM" i stadens lokala tid. */
export interface PrayerDay {
  date: string;
  fajr: TimeString;
  sunrise: TimeString;
  dhuhr: TimeString;
  asr: TimeString;
  maghrib: TimeString;
  isha: TimeString;
}

/**
 * Var användaren bor. Sverige använder Islamiska förbundets tabeller,
 * alla andra länder Aladhan-API:et.
 */
export type PrayerLocation =
  | { kind: 'sweden'; citySlug: string; cityName: string }
  | {
      kind: 'world';
      city: string;
      /** Landets namn på engelska (det Aladhan förstår). */
      country: string;
      /** ISO-landskod, t.ex. TR. Saknas för platser som skrevs in för hand i en äldre version. */
      countryCode?: string;
      lat?: number;
      lon?: number;
      /** Aladhans beräkningsmetod, eller AUTO_METHOD (-1) för att låta Aladhan välja efter plats. */
      method: number;
    };

export interface PrayerReminder {
  /** Påminnelse vid själva bönetiden (spelar vald adhan). */
  atTime: boolean;
  /** Minuter före bönetiden, eller null för ingen. */
  before: number | null;
  /** Minuter efter bönetiden, eller null för ingen. */
  after: number | null;
}

export interface AdhanSettings {
  location: PrayerLocation | null;
  adhanId: string;
  /** Separat (mjukare) adhan för Fajr om användaren vill. */
  fajrAdhanId: string;
  reminders: Record<PrayerName, PrayerReminder>;
}

/** Vilka böner som är bedda en viss dag. */
export type HabitDay = Partial<Record<PrayerName, boolean>>;
export type HabitLog = Record<string, HabitDay>;

/** Var Fajr-sidan hämtar sina tider. */
export type FajrSource = 'manual' | 'location';
