import type { AlarmService } from './AlarmService';
import { NotificationAlarmService } from './NotificationAlarmService';

/**
 * Väljer implementation. I dag finns bara lokala notiser.
 * Framtid (development build, iOS 26+): returnera en AlarmKitAlarmService här när den finns
 * och användaren har gett AlarmKit-behörighet. Inget annat i appen behöver ändras.
 */
export function createAlarmService(actionTitles: { snooze: string; awake: string }): AlarmService {
  return new NotificationAlarmService(actionTitles);
}

export type { AlarmService } from './AlarmService';
