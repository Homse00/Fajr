import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { ReminderEvent } from '@/features/adhan/reminders';
import { showWebNotification } from './webNotify';

export interface ReminderHandlers {
  text: (e: ReminderEvent) => { title: string; body: string };
  /** Körs när en påminnelse infaller medan appen/sidan är öppen. */
  onFire: (e: ReminderEvent) => void;
}

const NATIVE_TAG = 'fajr-adhan';
const NATIVE_BUDGET = 30;

/**
 * Schemalägger påminnelser.
 * - Webben: timers medan sidan är öppen; notis + onFire (som spelar adhan).
 * - iPhone/Android: lokala notiser (högst 30 åt gången, så att Fajr-larmen får plats inom iOS-gränsen 64).
 * Returnerar en funktion som avbryter allt.
 */
export function scheduleReminders(events: ReminderEvent[], handlers: ReminderHandlers): () => void {
  if (Platform.OS === 'web') {
    const timers = events
      .filter((e) => e.at.getTime() - Date.now() < 2 ** 31 - 1)
      .map((e) =>
        setTimeout(() => {
          const { title, body } = handlers.text(e);
          showWebNotification(title, body, e.id);
          handlers.onFire(e);
        }, Math.max(0, e.at.getTime() - Date.now())),
      );
    return () => timers.forEach(clearTimeout);
  }

  let cancelled = false;
  void (async () => {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      all
        .filter((n) => (n.content.data as { tag?: string } | undefined)?.tag === NATIVE_TAG)
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
    for (const e of events.slice(0, NATIVE_BUDGET)) {
      if (cancelled) return;
      const { title, body } = handlers.text(e);
      await Notifications.scheduleNotificationAsync({
        content: { title, body, sound: 'default', data: { tag: NATIVE_TAG, id: e.id } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: e.at },
      });
    }
  })();
  const timers = events
    .filter((e) => e.at.getTime() - Date.now() < 2 ** 31 - 1)
    .map((e) => setTimeout(() => handlers.onFire(e), Math.max(0, e.at.getTime() - Date.now())));
  return () => {
    cancelled = true;
    timers.forEach(clearTimeout);
  };
}
