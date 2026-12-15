import { SCHEDULE_BUDGET } from '@/constants/limits';
import type { AlarmService } from '@/services/alarm/AlarmService';
import type { AlarmSession, SessionMode, SoundId, TimeString } from '@/types';
import { activeDay, desiredSchedule, expireDays, isSessionOver, planSession, type WindowFor } from '@/features/alarm/planSession';

export interface AlarmTexts {
  title: string;
  body: (fireAt: number) => string;
}

export interface StartOptions {
  start: TimeString;
  end: TimeString;
  intervalMinutes: number;
  soundId: SoundId;
  mode: SessionMode;
  now: Date;
  texts: AlarmTexts;
  windowFor?: WindowFor;
}

export interface SyncResult {
  session: AlarmSession;
  scheduledNow: number;
  waiting: number;
}

function newId(now: Date): string {
  return `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Samordnar sessionen och AlarmService. Alla funktioner är idempotenta: att köra dem
 * två gånger ger aldrig dubbla larm, eftersom varje tid bara schemaläggs om den saknas.
 */
export class SessionManager {
  constructor(
    private readonly service: AlarmService,
    private readonly budget: number = Math.min(SCHEDULE_BUDGET, service.capacity),
  ) {}

  /** Startar en ny session. Tidigare larm från FAJR tas alltid bort först. */
  async start(options: StartOptions): Promise<SyncResult> {
    await this.service.cancelAll();
    const session = planSession({ ...options, id: newId(options.now) });
    return this.sync(session, options.now, options.texts);
  }

  /**
   * Ser till att exakt de tidigaste väntande larmen (upp till budgeten) är schemalagda.
   * Tar bort larm som inte längre ska finnas och fyller på nya. Körs när appen öppnas,
   * när ett larm kommer in och efter "Snooze".
   */
  async sync(input: AlarmSession, now: Date, texts: AlarmTexts): Promise<SyncResult> {
    let session = expireDays(input, now);
    const desired = new Set(desiredSchedule(session, now, this.budget).map(String));
    const pending = new Set(await this.service.listPendingIds());

    const scheduled: Record<string, string> = {};
    const toCancel: string[] = [];
    for (const [fireAt, id] of Object.entries(session.scheduled)) {
      if (desired.has(fireAt) && pending.has(id)) scheduled[fireAt] = id;
      else if (pending.has(id)) toCancel.push(id);
    }
    if (toCancel.length) await this.service.cancel(toCancel);

    for (const fireAt of desired) {
      if (scheduled[fireAt]) continue;
      const t = Number(fireAt);
      const day = session.days.find((d) => d.alarms.includes(t));
      scheduled[fireAt] = await this.service.schedule({
        fireAt: t,
        sessionId: session.id,
        dayKey: day?.dayKey ?? '',
        soundId: session.soundId,
        title: texts.title,
        body: texts.body(t),
      });
    }

    session = { ...session, scheduled };
    const totalPending = session.days
      .filter((d) => d.status === 'upcoming')
      .flatMap((d) => d.alarms)
      .filter((t) => t > now.getTime()).length;
    return { session, scheduledNow: desired.size, waiting: Math.max(0, totalPending - desired.size) };
  }

  /**
   * "Jag är vaken": stoppar resten av den aktuella morgonens larm och markerar dagen som klar.
   * Kommande dagar i veckoläget påverkas inte.
   */
  async markAwake(session: AlarmSession, now: Date, texts: AlarmTexts): Promise<SyncResult> {
    return this.finishDay(session, now, texts, 'completed');
  }

  /** "Avbryt dagens larm": som "Jag är vaken" men markeras som avbruten. */
  async cancelToday(session: AlarmSession, now: Date, texts: AlarmTexts): Promise<SyncResult> {
    return this.finishDay(session, now, texts, 'cancelled');
  }

  /** Avbryter hela sessionen, alla dagar. */
  async cancelAll(): Promise<void> {
    await this.service.cancelAll();
    await this.service.clearDelivered();
  }

  /**
   * "Snooze": nästa larm i intervallet är redan schemalagt, så ingenting nytt skapas
   * (det skulle ge dubbletter). Vi synkar bara så att påfyllning sker om det behövs.
   */
  async snooze(session: AlarmSession, now: Date, texts: AlarmTexts): Promise<SyncResult> {
    await this.service.clearDelivered();
    return this.sync(session, now, texts);
  }

  isOver(session: AlarmSession, now: Date): boolean {
    return isSessionOver(expireDays(session, now), now);
  }

  private async finishDay(
    session: AlarmSession,
    now: Date,
    texts: AlarmTexts,
    status: 'completed' | 'cancelled',
  ): Promise<SyncResult> {
    const day = activeDay(session, now);
    const updated: AlarmSession = day
      ? {
          ...session,
          days: session.days.map((d) =>
            d.dayKey === day.dayKey ? { ...d, status, completedAt: now.getTime() } : d,
          ),
        }
      : session;
    await this.service.clearDelivered();
    return this.sync(updated, now, texts);
  }
}
