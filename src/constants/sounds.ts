import type { AudioSource } from 'expo-audio';
import type { SoundId } from '@/types';

export interface AlarmSound {
  id: SoundId;
  /** Filnamn i assets/sounds; samma namn används för notisljud i en framtida development build. */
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
];

export function soundById(id: SoundId): AlarmSound {
  return ALARM_SOUNDS.find((s) => s.id === id) ?? ALARM_SOUNDS[0]!;
}
