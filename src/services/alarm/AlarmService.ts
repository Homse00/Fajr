import type { SoundId } from '@/types';

export interface AlarmRequest {
  fireAt: number;
  sessionId: string;
  dayKey: string;
  soundId: SoundId;
  title: string;
  body: string;
}

export type AlarmPermission = 'granted' | 'denied' | 'undetermined';

/**
 * Gränssnittet som resten av appen använder för att schemalägga larm.
 *
 * Dagens implementation är `NotificationAlarmService` (lokala notiser via expo-notifications),
 * som fungerar i Expo Go. En framtida `AlarmKitAlarmService` (iOS 26+, kräver development build)
 * kan implementera samma gränssnitt utan att skärmar eller sessionslogik ändras.
 */
export interface AlarmService {
  readonly kind: 'local-notification' | 'alarmkit';
  /**
   * true endast för riktiga systemlarm (AlarmKit) som bryter igenom tyst läge och Fokus.
   * Lokala notiser är INTE likvärdiga med ett riktigt larm.
   */
  readonly isNativeAlarm: boolean;
  /** Hur många larm som får vara schemalagda samtidigt. */
  readonly capacity: number;

  initialize(): Promise<void>;
  getPermission(): Promise<AlarmPermission>;
  requestPermission(): Promise<AlarmPermission>;
  /** Schemalägger ett larm och returnerar dess id. */
  schedule(request: AlarmRequest): Promise<string>;
  cancel(ids: string[]): Promise<void>;
  /** Avbryter alla larm som FAJR har schemalagt. */
  cancelAll(): Promise<void>;
  /** Id för alla larm från FAJR som fortfarande väntar. */
  listPendingIds(): Promise<string[]>;
  /** Tar bort levererade notiser från notiscentret. */
  clearDelivered(): Promise<void>;
}
