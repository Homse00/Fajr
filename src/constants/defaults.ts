import type { AlarmSettings } from '@/types';

export const DEFAULT_SETTINGS: AlarmSettings = {
  start: '03:15',
  end: '05:45',
  intervalMinutes: 5,
  soundId: 'deep-wake',
  language: 'en',
  mode: 'today',
  keepScreenOn: false,
};
