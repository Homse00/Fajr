import type { AdhanSettings, AlarmSettings } from '@/types';

export const DEFAULT_SETTINGS: AlarmSettings = {
  start: '03:15',
  end: '05:45',
  intervalMinutes: 5,
  soundId: 'deep-wake',
  language: 'en',
  mode: 'today',
  keepScreenOn: false,
  fajrSource: 'manual',
};

const reminder = (atTime: boolean, before: number | null = null, after: number | null = null) => ({ atTime, before, after });

export const DEFAULT_ADHAN_SETTINGS: AdhanSettings = {
  location: null,
  adhanId: 'alafasy-yet-another',
  fajrAdhanId: 'alafasy-yet-another',
  reminders: {
    fajr: reminder(true, 10),
    dhuhr: reminder(true),
    asr: reminder(true),
    maghrib: reminder(true),
    isha: reminder(true),
  },
};
