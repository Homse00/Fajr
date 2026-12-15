import type { AlarmSession, CompletionRecord } from '@/types';
import { readJson, remove, writeJson } from './keyValue';

const SESSION_KEY = 'fajr.session.v1';
const HISTORY_KEY = 'fajr.history.v1';

export const loadSession = () => readJson<AlarmSession>(SESSION_KEY);
export const saveSession = (session: AlarmSession) => writeJson(SESSION_KEY, session);
export const clearSession = () => remove(SESSION_KEY);

/** Sparar att en Fajr-morgon markerades som klar ("Jag är vaken"). */
export async function recordCompletion(record: CompletionRecord): Promise<void> {
  const history = (await readJson<CompletionRecord[]>(HISTORY_KEY)) ?? [];
  const next = [record, ...history.filter((r) => r.dayKey !== record.dayKey)].slice(0, 60);
  await writeJson(HISTORY_KEY, next);
}

export const loadHistory = async () => (await readJson<CompletionRecord[]>(HISTORY_KEY)) ?? [];
