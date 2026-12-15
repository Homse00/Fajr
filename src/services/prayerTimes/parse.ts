import type { PrayerDay } from '@/types';

/** Aladhan svarar t.ex. "05:58 (CET)"; vi behåller bara "05:58". */
export function cleanTime(value: string): string {
  const m = /(\d{1,2}):(\d{2})/.exec(value);
  if (!m) throw new Error(`Ogiltig tid: ${value}`);
  return `${m[1]!.padStart(2, '0')}:${m[2]}`;
}

interface AladhanDay {
  timings: Record<string, string>;
  date: { gregorian: { date: string } };
}

/** Tolkar svaret från /v1/calendarByCity. Datumet kommer som "DD-MM-YYYY". */
export function parseAladhanCalendar(json: unknown): PrayerDay[] {
  const body = json as { code?: number; data?: AladhanDay[] };
  if (body.code !== 200 || !Array.isArray(body.data)) throw new Error('Oväntat svar från Aladhan');
  return body.data.map((d) => {
    const [dd, mm, yyyy] = d.date.gregorian.date.split('-');
    const t = d.timings;
    return {
      date: `${yyyy}-${mm}-${dd}`,
      fajr: cleanTime(t.Fajr ?? ''),
      sunrise: cleanTime(t.Sunrise ?? ''),
      dhuhr: cleanTime(t.Dhuhr ?? ''),
      asr: cleanTime(t.Asr ?? ''),
      maghrib: cleanTime(t.Maghrib ?? ''),
      isha: cleanTime(t.Isha ?? ''),
    };
  });
}

/** Tolkar FAJR:s egna JSON-filer med Islamiska förbundets tider. */
export function parseSwedenMonth(json: unknown): PrayerDay[] {
  const body = json as { days?: PrayerDay[] };
  if (!Array.isArray(body.days) || body.days.length < 28) throw new Error('Oväntat svar för Sverige');
  return body.days.map((d) => ({ ...d }));
}
