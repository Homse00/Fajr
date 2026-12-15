import { DEFAULT_SETTINGS } from '@/constants/defaults';
import type { AlarmSettings } from '@/types';
import { readJson, writeJson } from './keyValue';

const KEY = 'fajr.settings.v1';

/** Sparade inställningar. Att de sparas betyder aldrig att larm aktiveras automatiskt. */
export async function loadSettings(): Promise<AlarmSettings> {
  const stored = await readJson<Partial<AlarmSettings>>(KEY);
  return { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
}

export async function saveSettings(settings: AlarmSettings): Promise<void> {
  await writeJson(KEY, settings);
}
