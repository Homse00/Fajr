import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { DEFAULT_ADHAN_SETTINGS } from '@/constants/defaults';
import { adhanById } from '@/constants/adhans';
import { planReminders, type ReminderEvent } from '@/features/adhan/reminders';
import { togglePrayer } from '@/features/habits/habits';
import { useFajr } from '@/features/session/FajrProvider';
import { isDesktop, onDesktopStopSound } from '@/services/desktop/desktop';
import { scheduleReminders } from '@/services/notify/reminderScheduler';
import { getDays } from '@/services/prayerTimes';
import { playUrl, stopSound } from '@/services/sound/soundPlayer';
import { loadAdhanSettings, loadHabits, saveAdhanSettings, saveHabits } from '@/storage/prayerStore';
import type { AdhanSettings, HabitLog, PrayerDay, PrayerLocation, PrayerName, PrayerReminder } from '@/types';
import { clock } from '@/utils/clock';
import { startOfDay } from '@/utils/time';

/** Hur många dagar framåt som hämtas och schemaläggs. */
const DAYS_AHEAD = 8;

interface PrayerContextValue {
  ready: boolean;
  settings: AdhanSettings;
  days: PrayerDay[];
  loading: boolean;
  error: string | null;
  habits: HabitLog;
  /** Påminnelser är igång (webben: efter att användaren har tryckt på knappen; datorappen: alltid). */
  remindersOn: boolean;
  /** Adhan som spelas just nu, om någon. */
  playing: ReminderEvent | null;
  setLocation: (location: PrayerLocation) => void;
  setReminder: (prayer: PrayerName, patch: Partial<PrayerReminder>) => void;
  setAdhan: (patch: Partial<Pick<AdhanSettings, 'adhanId' | 'fajrAdhanId'>>) => void;
  toggleHabit: (dayKey: string, prayer: PrayerName, value?: boolean) => void;
  enableReminders: () => void;
  stopAdhan: () => void;
  reload: () => void;
}

const PrayerContext = createContext<PrayerContextValue | null>(null);

export function usePrayer(): PrayerContextValue {
  const ctx = useContext(PrayerContext);
  if (!ctx) throw new Error('usePrayer must be used inside <PrayerProvider>');
  return ctx;
}

export function PrayerProvider({ children }: { children: React.ReactNode }) {
  const { t } = useFajr();
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AdhanSettings>(DEFAULT_ADHAN_SETTINGS);
  const [days, setDays] = useState<PrayerDay[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [habits, setHabits] = useState<HabitLog>({});
  // Datorappen får spela ljud och visa notiser utan knapptryck, så där är påminnelserna på direkt.
  const [remindersOn, setRemindersOn] = useState(isDesktop);
  const [playing, setPlaying] = useState<ReminderEvent | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const dayStamp = useRef('');

  useEffect(() => {
    void (async () => {
      const [s, h] = await Promise.all([loadAdhanSettings(), loadHabits()]);
      setSettings(s);
      setHabits(h);
      setReady(true);
    })();
  }, []);

  const update = useCallback((fn: (prev: AdhanSettings) => AdhanSettings) => {
    setSettings((prev) => {
      const next = fn(prev);
      void saveAdhanSettings(next);
      return next;
    });
  }, []);

  // Hämta tider för i dag och dagarna framåt när platsen ändras, när dagen byts och när appen öppnas.
  const location = settings.location;
  useEffect(() => {
    if (!ready || !location) return;
    let alive = true;
    setLoading(true);
    setError(null);
    getDays(location, startOfDay(clock.now()), DAYS_AHEAD)
      .then((d) => alive && setDays(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [ready, location, reloadKey]);

  useEffect(() => {
    const check = () => {
      const stamp = startOfDay(clock.now()).toDateString();
      if (dayStamp.current && dayStamp.current !== stamp) setReloadKey((k) => k + 1);
      dayStamp.current = stamp;
    };
    check();
    const timer = setInterval(check, 60_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  // "Stop sound" i menyn vid klockan (datorappen).
  useEffect(
    () =>
      onDesktopStopSound(() => {
        stopSound();
        setPlaying(null);
      }),
    [],
  );

  // Schemalägg påminnelser för kommande böner.
  const events = useMemo(() => planReminders(days, settings.reminders, clock.now()), [days, settings.reminders]);
  useEffect(() => {
    if (!remindersOn || events.length === 0) return;
    return scheduleReminders(events, {
      text: (e) => {
        const prayer = t(`prayers.${e.prayer}`);
        const body =
          e.kind === 'before'
            ? t('adhan.notifyBefore', { prayer, m: e.minutes })
            : e.kind === 'after'
              ? t('adhan.notifyAfter', { prayer, m: e.minutes })
              : t('adhan.notifyAt', { prayer });
        return { title: `${prayer} ${e.prayerTime}`, body };
      },
      onFire: (e) => {
        if (e.kind !== 'at') return;
        setPlaying(e);
        const adhan = adhanById(e.prayer === 'fajr' ? settings.fajrAdhanId : settings.adhanId);
        void playUrl(adhan.url);
      },
    });
  }, [events, remindersOn, settings.adhanId, settings.fajrAdhanId, t]);

  const value: PrayerContextValue = {
    ready,
    settings,
    days,
    loading,
    error,
    habits,
    remindersOn,
    playing,
    setLocation: (loc) => update((p) => ({ ...p, location: loc })),
    setReminder: (prayer, patch) =>
      update((p) => ({ ...p, reminders: { ...p.reminders, [prayer]: { ...p.reminders[prayer], ...patch } } })),
    setAdhan: (patch) => update((p) => ({ ...p, ...patch })),
    toggleHabit: (dayKey, prayer, v) =>
      setHabits((prev) => {
        const next = togglePrayer(prev, dayKey, prayer, v);
        void saveHabits(next);
        return next;
      }),
    enableReminders: () => setRemindersOn(true),
    stopAdhan: () => {
      stopSound();
      setPlaying(null);
    },
    reload: () => setReloadKey((k) => k + 1),
  };
  return <PrayerContext.Provider value={value}>{children}</PrayerContext.Provider>;
}
