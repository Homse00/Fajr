import { Platform } from 'react-native';
import type { AlarmService } from './AlarmService';
import { NotificationAlarmService } from './NotificationAlarmService';
import { WebAlarmService } from './WebAlarmService';

/**
 * Väljer implementation:
 * - webben: timers + webbläsarnotiser medan sidan är öppen
 * - iPhone/Android: lokala notiser (expo-notifications)
 * Framtid (development build, iOS 26+): returnera en AlarmKitAlarmService här.
 */
export function createAlarmService(actionTitles: { snooze: string; awake: string }): AlarmService {
  if (Platform.OS === 'web') return new WebAlarmService();
  return new NotificationAlarmService(actionTitles);
}

export type { AlarmService } from './AlarmService';
