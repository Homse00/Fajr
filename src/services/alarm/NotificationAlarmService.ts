import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { IOS_PENDING_NOTIFICATION_LIMIT } from '@/constants/limits';
import { isCustomSound, soundById } from '@/constants/sounds';
import type { AlarmPermission, AlarmRequest, AlarmService } from './AlarmService';

export const ALARM_CATEGORY = 'fajr-alarm';
export const ACTION_SNOOZE = 'fajr-snooze';
export const ACTION_AWAKE = 'fajr-awake';
const ANDROID_CHANNEL = 'fajr-alarms';

/** Kör vi inuti Expo Go-appen (och inte i en egen build)? */
export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export interface AlarmNotificationData {
  fajr: true;
  sessionId: string;
  dayKey: string;
  fireAt: number;
  [key: string]: unknown;
}

export function isAlarmData(data: unknown): data is AlarmNotificationData {
  return !!data && typeof data === 'object' && (data as { fajr?: unknown }).fajr === true;
}

function toPermission(status: Notifications.PermissionStatus): AlarmPermission {
  if (status === Notifications.PermissionStatus.GRANTED) return 'granted';
  if (status === Notifications.PermissionStatus.DENIED) return 'denied';
  return 'undetermined';
}

/**
 * Larm via lokala notiser (expo-notifications). Fungerar i Expo Go.
 *
 * Detta är INTE ett riktigt systemlarm: notisen följer tyst läge och Fokus, ljudet spelas en gång
 * (max 30 s) och iOS behåller högst 64 väntande notiser. Se README, "Kända begränsningar".
 */
export class NotificationAlarmService implements AlarmService {
  readonly kind = 'local-notification' as const;
  readonly isNativeAlarm = false;
  readonly capacity = IOS_PENDING_NOTIFICATION_LIMIT;

  constructor(private readonly actionTitles: { snooze: string; awake: string }) {}

  async initialize(): Promise<void> {
    await Notifications.setNotificationCategoryAsync(ALARM_CATEGORY, [
      // Snooze behöver inte öppna appen: nästa larm i intervallet är redan schemalagt.
      { identifier: ACTION_SNOOZE, buttonTitle: this.actionTitles.snooze, options: { opensAppToForeground: false } },
      // "Jag är vaken" öppnar appen så att resten av morgonens larm säkert kan avbrytas.
      { identifier: ACTION_AWAKE, buttonTitle: this.actionTitles.awake, options: { opensAppToForeground: true } },
    ]);
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
        name: 'Fajr alarms',
        importance: Notifications.AndroidImportance.MAX,
        sound: 'default',
        vibrationPattern: [0, 500, 300, 500],
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
        bypassDnd: true,
      });
    }
  }

  async getPermission(): Promise<AlarmPermission> {
    return toPermission((await Notifications.getPermissionsAsync()).status);
  }

  async requestPermission(): Promise<AlarmPermission> {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return 'granted';
    const result = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
    return toPermission(result.status);
  }

  async schedule(request: AlarmRequest): Promise<string> {
    const data: AlarmNotificationData = {
      fajr: true,
      sessionId: request.sessionId,
      dayKey: request.dayKey,
      fireAt: request.fireAt,
    };
    return Notifications.scheduleNotificationAsync({
      content: {
        title: request.title,
        body: request.body,
        data,
        categoryIdentifier: ALARM_CATEGORY,
        // Expo Go kan inte bära egna ljudfiler i notiser, så där används iPhones standardljud.
        // I en egen build används den valda filen (konfigurerad i app.json). Egna ljud kan inte
        // bäddas in i appen i förväg; notisen får standardljudet och larmskärmen spelar det egna ljudet.
        sound: isExpoGo || isCustomSound(request.soundId) ? 'default' : soundById(request.soundId).file,
        interruptionLevel: 'timeSensitive',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(request.fireAt),
        channelId: ANDROID_CHANNEL,
      },
    });
  }

  async cancel(ids: string[]): Promise<void> {
    await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  }

  async cancelAll(): Promise<void> {
    await this.cancel(await this.listPendingIds());
  }

  async listPendingIds(): Promise<string[]> {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    return all.filter((n) => isAlarmData(n.content.data)).map((n) => n.identifier);
  }

  async clearDelivered(): Promise<void> {
    await Notifications.dismissAllNotificationsAsync();
  }
}
