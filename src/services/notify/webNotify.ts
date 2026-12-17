/**
 * Webbläsarnotiser. Fungerar bara medan sidan är öppen (ingen server och ingen push),
 * och bara efter att användaren har tillåtit notiser.
 */
import { showDesktopWindow } from '@/services/desktop/desktop';

export type WebPermission = 'granted' | 'denied' | 'default' | 'unsupported';

const hasNotification = () => typeof window !== 'undefined' && 'Notification' in window;

export function webPermission(): WebPermission {
  if (!hasNotification()) return 'unsupported';
  return Notification.permission as WebPermission;
}

export async function requestWebPermission(): Promise<WebPermission> {
  if (!hasNotification()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return (await Notification.requestPermission()) as WebPermission;
}

export function showWebNotification(title: string, body: string, tag?: string): void {
  if (webPermission() !== 'granted') return;
  try {
    const n = new Notification(title, { body, tag, requireInteraction: true });
    n.onclick = () => {
      window.focus();
      showDesktopWindow();
      n.close();
    };
  } catch {
    // Vissa mobila webbläsare tillåter bara notiser via service worker.
  }
}
