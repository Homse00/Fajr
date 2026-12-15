import type { AlarmPermission, AlarmRequest, AlarmService } from '@/services/alarm/AlarmService';
import { SessionManager } from '../sessionManager';
import { formatClock } from '@/utils/time';

class FakeAlarmService implements AlarmService {
  readonly kind = 'local-notification' as const;
  readonly isNativeAlarm = false;
  readonly capacity = 64;
  pending = new Map<string, AlarmRequest>();
  scheduleCalls = 0;
  cleared = 0;
  private next = 0;
  async initialize() {}
  async getPermission(): Promise<AlarmPermission> {
    return 'granted';
  }
  async requestPermission(): Promise<AlarmPermission> {
    return 'granted';
  }
  async schedule(r: AlarmRequest) {
    this.scheduleCalls += 1;
    const id = `n${this.next++}`;
    this.pending.set(id, r);
    return id;
  }
  async cancel(ids: string[]) {
    ids.forEach((id) => this.pending.delete(id));
  }
  async cancelAll() {
    this.pending.clear();
  }
  async listPendingIds() {
    return [...this.pending.keys()];
  }
  async clearDelivered() {
    this.cleared += 1;
  }
  /** Simulerar att iOS levererar alla notiser fram till `now`. */
  deliverUntil(now: Date) {
    for (const [id, r] of this.pending) if (r.fireAt <= now.getTime()) this.pending.delete(id);
  }
  times() {
    return [...this.pending.values()].map((r) => r.fireAt).sort((a, b) => a - b);
  }
}

const texts = { title: 'FAJR', body: (t: number) => `Fajr ${formatClock(t)}` };
const opts = {
  start: '03:15',
  end: '05:45',
  intervalMinutes: 5,
  soundId: 'deep-wake' as const,
  mode: 'today' as const,
  texts,
};

describe('SessionManager', () => {
  it('schedules all 31 alarms for a normal morning', async () => {
    const svc = new FakeAlarmService();
    const m = new SessionManager(svc);
    const r = await m.start({ ...opts, now: new Date(2026, 11, 14, 22, 0) });
    expect(svc.pending.size).toBe(31);
    expect(formatClock(svc.times()[0]!)).toBe('03:15');
    expect(r.waiting).toBe(0);
    expect(svc.pending.values().next().value!.body).toBe('Fajr 03:15');
  });

  it('starting twice never creates duplicates', async () => {
    const svc = new FakeAlarmService();
    const m = new SessionManager(svc);
    const now = new Date(2026, 11, 14, 22, 0);
    await m.start({ ...opts, now });
    const r = await m.start({ ...opts, now });
    expect(svc.pending.size).toBe(31);
    await m.sync(r.session, now, texts);
    await m.sync(r.session, now, texts);
    expect(svc.pending.size).toBe(31);
    expect(new Set(svc.times()).size).toBe(31);
  });

  it("I'm awake at 04:05 cancels 04:10 through 05:45 and marks the morning completed", async () => {
    const svc = new FakeAlarmService();
    const m = new SessionManager(svc);
    const { session } = await m.start({ ...opts, now: new Date(2026, 11, 14, 22, 0) });
    const wake = new Date(2026, 11, 15, 4, 5, 20);
    svc.deliverUntil(wake);
    const r = await m.markAwake(session, wake, texts);
    expect(svc.pending.size).toBe(0);
    expect(r.session.days[0]!.status).toBe('completed');
    expect(r.session.days[0]!.completedAt).toBe(wake.getTime());
    expect(m.isOver(r.session, wake)).toBe(true);
  });

  it("I'm awake in week mode keeps the following mornings", async () => {
    const svc = new FakeAlarmService();
    const m = new SessionManager(svc);
    const { session } = await m.start({ ...opts, mode: 'week', now: new Date(2026, 11, 14, 22, 0) });
    expect(svc.pending.size).toBe(60);
    const wake = new Date(2026, 11, 15, 3, 16);
    svc.deliverUntil(wake);
    const r = await m.markAwake(session, wake, texts);
    expect(r.session.days[0]!.status).toBe('completed');
    expect(r.session.days[1]!.status).toBe('upcoming');
    expect(formatClock(svc.times()[0]!)).toBe('03:15');
    expect(new Date(svc.times()[0]!).getDate()).toBe(16);
    expect(svc.pending.size).toBe(60);
  });

  it('snooze does not add an extra alarm', async () => {
    const svc = new FakeAlarmService();
    const m = new SessionManager(svc);
    const { session } = await m.start({ ...opts, now: new Date(2026, 11, 14, 22, 0) });
    const t = new Date(2026, 11, 15, 3, 15, 30);
    svc.deliverUntil(t);
    const before = svc.pending.size;
    const r = await m.snooze(session, t, texts);
    expect(svc.pending.size).toBe(before);
    expect(formatClock(svc.times()[0]!)).toBe('03:20');
    await m.snooze(r.session, t, texts);
    expect(svc.pending.size).toBe(before);
  });

  it('refills alarms beyond the iOS limit as earlier ones are delivered', async () => {
    const svc = new FakeAlarmService();
    const m = new SessionManager(svc);
    const r = await m.start({ ...opts, intervalMinutes: 1, now: new Date(2026, 11, 14, 22, 0) });
    expect(svc.pending.size).toBe(60);
    expect(r.waiting).toBe(91);
    const later = new Date(2026, 11, 15, 3, 45, 30);
    svc.deliverUntil(later);
    const r2 = await m.sync(r.session, later, texts);
    expect(svc.pending.size).toBe(60);
    expect(formatClock(svc.times()[0]!)).toBe('03:46');
    expect(r2.waiting).toBe(120 - 60);
  });

  it('cancel today stops everything for the morning', async () => {
    const svc = new FakeAlarmService();
    const m = new SessionManager(svc);
    const { session } = await m.start({ ...opts, now: new Date(2026, 11, 14, 22, 0) });
    const r = await m.cancelToday(session, new Date(2026, 11, 14, 22, 5), texts);
    expect(svc.pending.size).toBe(0);
    expect(r.session.days[0]!.status).toBe('cancelled');
  });
});
