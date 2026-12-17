import type { AudioSource } from 'expo-audio';
import type { BuiltinSoundId, SoundId } from '@/types';

export interface AlarmSound {
  id: BuiltinSoundId;
  /** Filnamn i assets/sounds; samma namn används för notisljud i en egen build (app.json). */
  file: string;
  source: AudioSource;
}

/** Alla ljud är skapade för FAJR (scripts/make_sounds.py) och är fria att använda. 16 s, WAV. */
export const ALARM_SOUNDS: readonly AlarmSound[] = [
  { id: 'deep-wake', file: 'deep_wake.wav', source: require('../../assets/sounds/deep_wake.wav') },
  { id: 'gentle-rise', file: 'gentle_rise.wav', source: require('../../assets/sounds/gentle_rise.wav') },
  { id: 'strong-alarm', file: 'strong_alarm.wav', source: require('../../assets/sounds/strong_alarm.wav') },
  { id: 'classic', file: 'classic.wav', source: require('../../assets/sounds/classic.wav') },
  { id: 'fajr-bell', file: 'fajr_bell.wav', source: require('../../assets/sounds/fajr_bell.wav') },
  { id: 'soft-chimes', file: 'soft_chimes.wav', source: require('../../assets/sounds/soft_chimes.wav') },
  { id: 'sunrise-swell', file: 'sunrise_swell.wav', source: require('../../assets/sounds/sunrise_swell.wav') },
  { id: 'digital', file: 'digital.wav', source: require('../../assets/sounds/digital.wav') },
  { id: 'morning-harp', file: 'morning_harp.wav', source: require('../../assets/sounds/morning_harp.wav') },
  { id: 'marimba', file: 'marimba.wav', source: require('../../assets/sounds/marimba.wav') },
];

export const DEFAULT_SOUND: BuiltinSoundId = 'deep-wake';

export const CUSTOM_PREFIX = 'custom:';

export function isCustomSound(id: string): id is `custom:${string}` {
  return id.startsWith(CUSTOM_PREFIX);
}

/** Det inbyggda ljudet med detta id, eller standardljudet (även för egna ljud). */
export function soundById(id: SoundId): AlarmSound {
  return ALARM_SOUNDS.find((s) => s.id === id) ?? ALARM_SOUNDS[0]!;
}

/** Största egna ljudfil som tas emot (15 MB räcker för flera minuter MP3). */
export const CUSTOM_SOUND_MAX_BYTES = 15 * 1024 * 1024;
