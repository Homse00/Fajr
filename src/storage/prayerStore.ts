import { DEFAULT_ADHAN_SETTINGS } from '@/constants/defaults';
import type { AdhanSettings, HabitLog } from '@/types';
import { readJson, writeJson } from './keyValue';

const SETTINGS_KEY = 'fajr.adhan.v1';
const HABITS_KEY = 'fajr.habits.v1';

export async function loadAdhanSettings(): Promise<AdhanSettings> {
  const stored = await readJson<Partial<AdhanSettings>>(SETTINGS_KEY);
  return {
    ...DEFAULT_ADHAN_SETTINGS,
    ...(stored ?? {}),
    reminders: { ...DEFAULT_ADHAN_SETTINGS.reminders, ...(stored?.reminders ?? {}) },
  };
}

export const saveAdhanSettings = (s: AdhanSettings) => writeJson(SETTINGS_KEY, s);
export const loadHabits = async () => (await readJson<HabitLog>(HABITS_KEY)) ?? {};
export const saveHabits = (log: HabitLog) => writeJson(HABITS_KEY, log);
