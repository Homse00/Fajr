import { DEFAULT_SETTINGS } from '@/constants/defaults';
import type { AlarmSettings, Language } from '@/types';
import { readJson, writeJson } from './keyValue';

const KEY = 'fajr.settings.v1';

/** Sparade inställningar. Att de sparas betyder aldrig att larm aktiveras automatiskt. */
export async function loadSettings(): Promise<AlarmSettings> {
  const stored = await readJson<Partial<AlarmSettings>>(KEY);
  return { ...DEFAULT_SETTINGS, language: deviceLanguage(), ...(stored ?? {}) };
}

/** Enhetens språk första gången: svenska, arabiska eller annars engelska. */
export function deviceLanguage(): Language {
  let locale = 'en';
  try {
    locale = Intl.DateTimeFormat().resolvedOptions().locale;
    if (typeof navigator !== 'undefined' && navigator.language) locale = navigator.language;
  } catch {
    // Standard: engelska.
  }
  if (locale.startsWith('sv')) return 'sv';
  if (locale.startsWith('ar')) return 'ar';
  return 'en';
}

export async function saveSettings(settings: AlarmSettings): Promise<void> {
  await writeJson(KEY, settings);
}
