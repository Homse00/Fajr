import { requestWebPermission, showWebNotification, webPermission } from '@/services/notify/webNotify';
import type { AlarmPermission, AlarmRequest, AlarmService } from './AlarmService';

/**
 * Larm på webben: en timer per larm medan sidan är öppen, plus en webbläsarnotis.
 * Stängs fliken försvinner timrarna; de återskapas när sidan öppnas igen (SessionManager.sync).
 * Larmskärmen med ljud visas av appen själv när ett larm infaller.
 */
export class WebAlarmService implements AlarmService {
  readonly kind = 'local-notification' as const;
  readonly isNativeAlarm = false;
  readonly capacity = 1000;
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  private next = 0;

  async initialize(): Promise<void> {}

  async getPermission(): Promise<AlarmPermission> {
    const p = webPermission();
    // Utan notiser fungerar larmen ändå när sidan är öppen, så "unsupported" räknas som beviljat.
    return p === 'granted' || p === 'unsupported' ? 'granted' : p === 'denied' ? 'denied' : 'undetermined';
  }

  async requestPermission(): Promise<AlarmPermission> {
    // Nekade notiser stoppar inte larmet i en öppen flik, så användaren får fortsätta ändå.
    await requestWebPermission();
    return 'granted';
  }

  async schedule(request: AlarmRequest): Promise<string> {
    const id = `web-${(this.next += 1)}-${request.fireAt}`;
    const delay = Math.max(0, request.fireAt - Date.now());
    // setTimeout klarar högst ~24,8 dygn.
    if (delay < 2 ** 31 - 1) {
      this.timers.set(
        id,
        setTimeout(() => {
          this.timers.delete(id);
          showWebNotification(request.title, request.body, `fajr-${request.fireAt}`);
        }, delay),
      );
    }
    return id;
  }

  async cancel(ids: string[]): Promise<void> {
    for (const id of ids) {
      const t = this.timers.get(id);
      if (t) clearTimeout(t);
      this.timers.delete(id);
    }
  }

  async cancelAll(): Promise<void> {
    await this.cancel([...this.timers.keys()]);
  }

  async listPendingIds(): Promise<string[]> {
    return [...this.timers.keys()];
  }

  async clearDelivered(): Promise<void> {}
}
