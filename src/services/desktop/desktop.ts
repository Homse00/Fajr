/**
 * Bryggan till Windows-appen (Electron, mappen desktop/).
 *
 * I datorappen lägger desktop/preload.js ett objekt på window.fajrDesktop. På webben och i
 * telefonen finns det inte, och alla funktioner här gör då ingenting.
 */
export interface DesktopBridge {
  isDesktop: true;
  platform: string;
  /** Visar och fokuserar FAJR-fönstret (t.ex. när ett larm ringer). */
  showWindow(): void;
  /** Körs när man väljer "Stop sound" i menyn vid klockan. Returnerar en funktion som slutar lyssna. */
  onStopSound(cb: () => void): () => void;
}

function bridge(): DesktopBridge | null {
  if (typeof window === 'undefined') return null;
  const b = (window as unknown as { fajrDesktop?: DesktopBridge }).fajrDesktop;
  return b && b.isDesktop ? b : null;
}

/** true när FAJR körs som datorapp. */
export const isDesktop = (): boolean => bridge() !== null;

/** Lyssnar på "Stop sound" i menyn vid klockan. Gör ingenting utanför datorappen. */
export function onDesktopStopSound(cb: () => void): () => void {
  return bridge()?.onStopSound(cb) ?? (() => undefined);
}

/** Tar fram fönstret. Gör ingenting utanför datorappen. */
export function showDesktopWindow(): void {
  try {
    bridge()?.showWindow();
  } catch {
    // Fönstret kan vara på väg att stängas.
  }
}
