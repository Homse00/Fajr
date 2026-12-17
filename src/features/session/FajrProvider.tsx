import { clock, nowMs } from '@/utils/clock';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { DEFAULT_SETTINGS } from '@/constants/defaults';
import { validateAlarmRange, type AlarmRangeErrorCode } from '@/features/alarm/generateAlarmTimes';
import { activeDay, pendingAlarms, type WindowFor } from '@/features/alarm/planSession';
import { directionFor, type Direction } from '@/i18n/useDirection';
import { translate, type Params } from '@/i18n/translate';
import { createAlarmService } from '@/services/alarm';
import type { AlarmPermission } from '@/services/alarm/AlarmService';
import { ACTION_AWAKE, ACTION_SNOOZE, isAlarmData } from '@/services/alarm/NotificationAlarmService';
import { clearSession, loadSession, recordCompletion, saveSession } from '@/storage/sessionStore';
import { loadSettings, saveSettings } from '@/storage/settingsStore';
import type { AlarmSession, AlarmSettings } from '@/types';
import { formatClock } from '@/utils/time';
import { SessionManager, type AlarmTexts, type SyncResult } from './sessionManager';
import { showDesktopWindow } from '@/services/desktop/desktop';

const isWeb = Platform.OS === 'web';

// När FAJR är öppen visas ingen banner; appen tar över med larmskärmen och ett loopande ljud.
if (!isWeb) Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export type StartResult = { ok: true } | { ok: false; error: AlarmRangeErrorCode | 'permissionDenied' | 'noTimes' };

interface FajrContextValue {
  ready: boolean;
  settings: AlarmSettings;
  session: AlarmSession | null;
  stats: { scheduledNow: number; waiting: number };
  permission: AlarmPermission;
  t: (key: string, params?: Params) => string;
  dir: Direction;
  updateSettings: (patch: Partial<AlarmSettings>) => void;
  /** Startar Fajr-larmen. `windowFor` ger varje morgon egna tider (läget "Från min stad"). */
  startAlarms: (windowFor?: WindowFor) => Promise<StartResult>;
  awake: () => Promise<void>;
  snooze: () => Promise<void>;
  cancelToday: () => Promise<void>;
  cancelAll: () => Promise<void>;
  /** Visar larmskärmen för ett larm som ringer just nu (eller ett test). */
  ring: (fireAt?: number) => void;
  dismissRinging: () => void;
  ringingFireAt: number | null;
  /** true när larmskärmen öppnades med "Testa larmskärmen"; då ändras inga larm. */
  ringingIsTest: boolean;
}

const FajrContext = createContext<FajrContextValue | null>(null);

export function useFajr(): FajrContextValue {
  const ctx = useContext(FajrContext);
  if (!ctx) throw new Error('useFajr must be used inside <FajrProvider>');
  return ctx;
}

/** På webben finns inga notissvar att läsa. */
const useLastResponse: () => Notifications.NotificationResponse | null | undefined = isWeb
  ? () => null
  : Notifications.useLastNotificationResponse;

export function FajrProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AlarmSettings>(DEFAULT_SETTINGS);
  const [session, setSession] = useState<AlarmSession | null>(null);
  const [stats, setStats] = useState({ scheduledNow: 0, waiting: 0 });
  const [permission, setPermission] = useState<AlarmPermission>('undetermined');
  const [ringingFireAt, setRingingFireAt] = useState<number | null>(null);
  const [ringingIsTest, setRingingIsTest] = useState(false);

  const lang = settings.language;
  const t = useCallback((key: string, params?: Params) => translate(lang, key, params), [lang]);
  const dir = useMemo(() => directionFor(lang), [lang]);

  const service = useMemo(
    () => createAlarmService({ snooze: t('notification.actionSnooze'), awake: t('notification.actionAwake') }),
    [t],
  );
  const manager = useMemo(() => new SessionManager(service), [service]);
  const texts = useMemo<AlarmTexts>(
    () => ({ title: t('notification.title'), body: (at) => t('notification.body', { time: formatClock(at) }) }),
    [t],
  );

  // Referenser så att lyssnare alltid ser senaste värdena.
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const lastRung = useRef(0);
  const handledResponses = useRef(new Set<string>());
  const busy = useRef<Promise<unknown>>(Promise.resolve());

  /** Kör sessionsändringar en i taget så att två händelser aldrig schemalägger samtidigt. */
  const serial = useCallback(<T,>(job: () => Promise<T>): Promise<T> => {
    const next = busy.current.then(job, job);
    busy.current = next.catch(() => undefined);
    return next;
  }, []);

  const apply = useCallback(async (result: SyncResult | null) => {
    if (!result || manager.isOver(result.session, clock.now())) {
      setSession(null);
      setStats({ scheduledNow: 0, waiting: 0 });
      await clearSession();
      return;
    }
    setSession(result.session);
    setStats({ scheduledNow: result.scheduledNow, waiting: result.waiting });
    await saveSession(result.session);
  }, [manager]);

  const refresh = useCallback(
    () =>
      serial(async () => {
        const current = sessionRef.current;
        if (!current) return;
        await apply(await manager.sync(current, clock.now(), texts));
      }),
    [apply, manager, serial, texts],
  );

  // Uppstart: läs sparade inställningar och session. Inget aktiveras automatiskt.
  useEffect(() => {
    let alive = true;
    (async () => {
      const [stored, storedSession] = await Promise.all([loadSettings(), loadSession()]);
      if (!alive) return;
      setSettings(stored);
      try {
        await service.initialize();
        setPermission(await service.getPermission());
      } catch {
        // Notiser kan saknas i t.ex. webbläsare; appen fungerar ändå för förhandsvisning.
      }
      if (storedSession) {
        sessionRef.current = storedSession;
        await serial(async () => apply(await manager.sync(storedSession, clock.now(), texts)));
      }
      setReady(true);
    })();
    return () => {
      alive = false;
    };
    // Körs en gång vid start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fyll på larm och städa när appen kommer till förgrunden.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  const ringingRef = useRef<number | null>(null);
  const ring = useCallback((fireAt?: number) => {
    const at = fireAt ?? nowMs();
    if (fireAt && fireAt <= lastRung.current) return;
    if (fireAt) lastRung.current = Math.max(lastRung.current, at);
    setRingingIsTest(fireAt === undefined);
    setRingingFireAt(at);
    // Larmskärmen är redan öppen: uppdatera bara tiden, öppna den inte två gånger.
    if (ringingRef.current !== null) {
      ringingRef.current = at;
      return;
    }
    ringingRef.current = at;
    showDesktopWindow();
    router.push('/ringing');
  }, []);

  /** Stänger larmskärmen utan att ändra sessionen (t.ex. ett test av larmskärmen). */
  const dismissRinging = useCallback(() => {
    setRingingFireAt(null);
    ringingRef.current = null;
  }, []);

  const awake = useCallback(
    () =>
      serial(async () => {
        const current = sessionRef.current;
        setRingingFireAt(null);
        ringingRef.current = null;
        if (!current) return;
        const now = clock.now();
        const day = activeDay(current, now);
        const result = await manager.markAwake(current, now, texts);
        if (day) await recordCompletion({ dayKey: day.dayKey, completedAt: now.getTime() });
        await apply(result);
      }),
    [apply, manager, serial, texts],
  );

  const snooze = useCallback(
    () =>
      serial(async () => {
        setRingingFireAt(null);
        ringingRef.current = null;
        const current = sessionRef.current;
        if (!current) return;
        await apply(await manager.snooze(current, clock.now(), texts));
      }),
    [apply, manager, serial, texts],
  );

  // Notiser: när ett larm kommer medan appen är öppen, och när man trycker på en notis eller knapp.
  useEffect(() => {
    if (isWeb) return;
    const received = Notifications.addNotificationReceivedListener((n) => {
      const data = n.request.content.data;
      if (!isAlarmData(data) || data.sessionId !== sessionRef.current?.id) return;
      ring(data.fireAt);
      void refresh();
    });

    const handleResponse = (response: Notifications.NotificationResponse) => {
      const key = `${response.notification.request.identifier}:${response.actionIdentifier}`;
      if (handledResponses.current.has(key)) return;
      handledResponses.current.add(key);
      const data = response.notification.request.content.data;
      if (!isAlarmData(data) || data.sessionId !== sessionRef.current?.id) return;
      if (response.actionIdentifier === ACTION_AWAKE) {
        void awake().then(() => router.replace('/done'));
      } else if (response.actionIdentifier === ACTION_SNOOZE) {
        void snooze();
      } else {
        // Vanligt tryck på notisen: visa larmskärmen om larmet är aktuellt.
        const interval = (sessionRef.current?.intervalMinutes ?? 5) * 60_000;
        if (nowMs() - data.fireAt < interval) ring(data.fireAt);
        else void refresh();
      }
    };
    const responded = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => {
      received.remove();
      responded.remove();
    };
  }, [awake, refresh, ring, snooze]);

  // Kallstart: appen öppnades via en notis.
  const lastResponse = useLastResponse();
  useEffect(() => {
    if (!ready || !lastResponse) return;
    const key = `${lastResponse.notification.request.identifier}:${lastResponse.actionIdentifier}`;
    if (handledResponses.current.has(key)) return;
    handledResponses.current.add(key);
    const data = lastResponse.notification.request.content.data;
    if (!isAlarmData(data) || data.sessionId !== sessionRef.current?.id) return;
    if (lastResponse.actionIdentifier === ACTION_AWAKE) {
      void awake().then(() => router.replace('/done'));
    } else if (nowMs() - data.fireAt < (sessionRef.current?.intervalMinutes ?? 5) * 60_000) {
      ring(data.fireAt);
    }
  }, [awake, lastResponse, ready, ring]);

  // Medan appen är öppen: ring själv när ett larm infaller (även om notisen inte når fram).
  useEffect(() => {
    if (!session) return;
    const timer = setInterval(() => {
      const now = nowMs();
      const due = session.days
        .filter((d) => d.status === 'upcoming')
        .flatMap((d) => d.alarms)
        .filter((at) => at <= now && now - at < 60_000 && at > lastRung.current);
      const latest = due[due.length - 1];
      if (latest) ring(latest);
    }, 2000);
    return () => clearInterval(timer);
  }, [ring, session]);

  const updateSettings = useCallback((patch: Partial<AlarmSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(next);
      return next;
    });
  }, []);

  const startAlarms = useCallback(
    (windowFor?: WindowFor): Promise<StartResult> =>
      serial(async () => {
        const error = windowFor ? null : validateAlarmRange(settings.start, settings.end, settings.intervalMinutes);
        if (error) return { ok: false, error };
        const perm = await service.requestPermission();
        setPermission(perm);
        if (perm !== 'granted') return { ok: false, error: 'permissionDenied' };
        lastRung.current = nowMs();
        const result = await manager.start({ ...settings, now: clock.now(), texts, windowFor });
        await apply(result);
        return { ok: true };
      }),
    [apply, manager, serial, service, settings, texts],
  );

  const cancelToday = useCallback(
    () =>
      serial(async () => {
        const current = sessionRef.current;
        if (!current) return;
        await apply(await manager.cancelToday(current, clock.now(), texts));
      }),
    [apply, manager, serial, texts],
  );

  const cancelAll = useCallback(
    () =>
      serial(async () => {
        await manager.cancelAll();
        await apply(null);
      }),
    [apply, manager, serial],
  );

  const value: FajrContextValue = {
    ready,
    settings,
    session,
    stats,
    permission,
    t,
    dir,
    updateSettings,
    startAlarms,
    awake,
    snooze,
    cancelToday,
    cancelAll,
    ring,
    dismissRinging,
    ringingFireAt,
    ringingIsTest,
  };
  return <FajrContext.Provider value={value}>{children}</FajrContext.Provider>;
}

/** Nästa larm och antal kvar för den aktuella morgonen. */
export function sessionSummary(session: AlarmSession, now: Date) {
  const pending = pendingAlarms(session, now);
  const day = activeDay(session, now);
  const remainingToday = day ? day.alarms.filter((a) => a > now.getTime()).length : 0;
  const dayIndex = day ? session.days.findIndex((d) => d.dayKey === day.dayKey) : -1;
  return { next: pending[0] ?? null, remainingToday, dayIndex, totalDays: session.days.length };
}
