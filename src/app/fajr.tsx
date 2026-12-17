import { Redirect, router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Buttons';
import { Card } from '@/components/Card';
import { CheckCircle } from '@/components/CheckCircle';
import { HorizonTimeline } from '@/components/HorizonTimeline';
import { IntervalStepper } from '@/components/IntervalStepper';
import { PageSwitch } from '@/components/PageSwitch';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { StarCalendar } from '@/components/StarCalendar';
import { SourcesCard } from '@/components/SourcesNotice';
import { T } from '@/components/T';
import { TimeCard } from '@/components/TimeCard';
import { TimePickerSheet } from '@/components/TimePickerSheet';
import { SCHEDULE_BUDGET } from '@/constants/limits';
import { colors, space } from '@/constants/theme';
import { countAlarms, validateAlarmRange } from '@/features/alarm/generateAlarmTimes';
import { resolveFirstDate, type WindowFor } from '@/features/alarm/planSession';
import { bestStreak, isPrayed, monthCells, monthTotal, streak } from '@/features/habits/habits';
import { usePrayer } from '@/features/prayer/PrayerProvider';
import { useFajr } from '@/features/session/FajrProvider';
import { describeLocation } from '@/services/prayerTimes';
import type { FajrSource, SessionMode } from '@/types';
import { clock } from '@/utils/clock';
import { dayKeyOf, parseTime, startOfDay, toMinutes } from '@/utils/time';
import { isDesktop } from '@/services/desktop/desktop';

type Editing = 'start' | 'end' | null;

export default function FajrScreen() {
  const { ready, session, settings, updateSettings, startAlarms, t, dir } = useFajr();
  const prayer = usePrayer();
  const [editing, setEditing] = useState<Editing>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { intervalMinutes, mode, soundId, fajrSource } = settings;
  const fromCity = fajrSource === 'location';
  const location = prayer.settings.location;

  // I stadsläget: Fajr till soluppgång, olika för varje morgon.
  const windowFor = useMemo<WindowFor | undefined>(() => {
    if (!fromCity) return undefined;
    const byDay = new Map(prayer.days.map((d) => [d.date, { start: d.fajr, end: d.sunrise }]));
    return (date: Date) => byDay.get(dayKeyOf(date)) ?? null;
  }, [fromCity, prayer.days]);

  const now = clock.now();
  const firstDate = useMemo(
    () => resolveFirstDate(settings.start, settings.end, intervalMinutes, now, windowFor),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [settings.start, settings.end, intervalMinutes, windowFor],
  );
  const cityWindow = windowFor?.(firstDate) ?? null;
  const start = fromCity ? (cityWindow?.start ?? '--:--') : settings.start;
  const end = fromCity ? (cityWindow?.end ?? '--:--') : settings.end;
  const missingCityTimes = fromCity && !cityWindow;

  const rangeError = missingCityTimes ? null : validateAlarmRange(start, end, intervalMinutes);
  const count = missingCityTimes ? 0 : countAlarms(start, end, intervalMinutes);
  const minutes = useMemo(() => {
    if (rangeError || missingCityTimes) return [];
    const span = toMinutes(parseTime(end)!) - toMinutes(parseTime(start)!);
    return Array.from({ length: count }, (_, i) => i * intervalMinutes).filter((m) => m <= span);
  }, [count, end, intervalMinutes, missingCityTimes, rangeError, start]);
  const firstDay = firstDate.getTime() === startOfDay(now).getTime() ? t('home.today') : t('home.tomorrow');

  const total = mode === 'week' ? count * 7 : count;
  const overLimit = Platform.OS !== 'web' && total > SCHEDULE_BUDGET;

  // Fajr-stjärnor
  const todayKey = dayKeyOf(now);
  const cells = monthCells(prayer.habits, 'fajr', now.getFullYear(), now.getMonth() + 1, now);
  const stars = monthTotal(prayer.habits, 'fajr', now.getFullYear(), now.getMonth() + 1);
  const firstWeekday = new Date(now.getFullYear(), now.getMonth(), 1).getDay();

  if (!ready) return <Screen scroll={false}>{null}</Screen>;
  if (session) return <Redirect href="/active" />;

  const onStart = async () => {
    setError(null);
    if (missingCityTimes) {
      setError(location ? (prayer.error ?? t('adhan.loading')) : t('fajrPage.noCity'));
      return;
    }
    setBusy(true);
    const result = await startAlarms(windowFor);
    setBusy(false);
    if (result.ok) router.replace('/active');
    else setError(t(`errors.${result.error}`));
  };

  const shownError = rangeError ? t(`errors.${rangeError}`) : error;
  const arrow = dir.isRTL ? '←' : '→';

  return (
    <Screen>
      <PageSwitch />
      <View style={styles.headerText}>
        <T variant="display" accessibilityRole="header">
          {t('appName')}
        </T>
        <T variant="body" color={colors.muted}>
          {t('subtitle')}
        </T>
      </View>

      <View style={styles.block}>
        <T variant="label">{t('fajrPage.source')}</T>
        <Segmented<FajrSource>
          value={fajrSource}
          onChange={(v) => updateSettings({ fajrSource: v })}
          options={[
            { value: 'manual', label: t('fajrPage.manual') },
            { value: 'location', label: t('fajrPage.fromCity') },
          ]}
        />
        {fromCity && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/location')}>
            <T variant="small" color={location ? colors.muted : colors.dawn}>
              {location
                ? `${t('fajrPage.fromCityNote', { city: describeLocation(location, settings.language) })}  ${t('adhan.change')}`
                : t('fajrPage.chooseCity')}
            </T>
          </Pressable>
        )}
      </View>

      <View style={[styles.row, { flexDirection: dir.row }]}>
        <TimeCard
          label={t('home.start')}
          value={start}
          onPress={() => (fromCity ? router.push('/location') : setEditing('start'))}
          accent
        />
        <TimeCard
          label={fromCity ? t('prayers.sunrise') : t('home.end')}
          value={end}
          onPress={() => (fromCity ? router.push('/location') : setEditing('end'))}
        />
      </View>

      <Card>
        <T variant="label">{t('home.repeatEvery')}</T>
        <IntervalStepper value={intervalMinutes} onChange={(v) => updateSettings({ intervalMinutes: v })} />
      </Card>

      <Card onPress={() => router.push('/sounds')} accessibilityLabel={`${t('home.sound')}, ${t(`sounds.${soundId}`)}`}>
        <T variant="label">{t('home.sound')}</T>
        <View style={[styles.between, { flexDirection: dir.row }]}>
          <T variant="title">{t(`sounds.${soundId}`)}</T>
          <T variant="title" color={colors.faint}>
            {dir.isRTL ? '‹' : '›'}
          </T>
        </View>
      </Card>

      <View style={styles.block}>
        <T variant="label">{t('home.schedule')}</T>
        <Segmented<SessionMode>
          value={mode}
          onChange={(m) => updateSettings({ mode: m })}
          options={[
            { value: 'today', label: t('home.modeToday') },
            { value: 'week', label: t('home.modeWeek') },
          ]}
        />
      </View>

      <Card>
        {minutes.length > 0 && <HorizonTimeline minutes={minutes} start={start} end={end} />}
        <View style={[styles.previewLine, { flexDirection: dir.row }]}>
          <T variant="title">{start}</T>
          <T variant="title" color={colors.faint}>
            {arrow}
          </T>
          <T variant="title">{end}</T>
        </View>
        <T variant="body">{mode === 'week' ? t('home.previewWeek', { count }) : t('home.preview', { count })}</T>
        {!missingCityTimes && <T variant="small">{t('home.firstOn', { day: firstDay, time: start })}</T>}
        {overLimit && !rangeError && (
          <T variant="small" color={colors.dawn}>
            {t('home.limitNote', { budget: SCHEDULE_BUDGET })}
          </T>
        )}
        {Platform.OS === 'web' && (
          <T variant="small" color={colors.dawn}>
            {isDesktop() ? t('fajrPage.desktopNote') : t('fajrPage.webNote')}
          </T>
        )}
      </Card>

      {shownError && (
        <View style={styles.block} accessibilityLiveRegion="assertive">
          <T variant="body" color={colors.danger}>
            {shownError}
          </T>
          {error === t('errors.permissionDenied') && (
            <Button kind="secondary" title={t('errors.openSettings')} onPress={() => void Linking.openSettings()} />
          )}
          {fromCity && !location && (
            <Button kind="secondary" title={t('fajrPage.chooseCity')} onPress={() => router.push('/location')} />
          )}
        </View>
      )}

      <Button title={t('home.startButton')} onPress={onStart} busy={busy} disabled={!!rangeError} large />

      <Card>
        <View style={[styles.between, { flexDirection: dir.row }]}>
          <View style={styles.flex}>
            <T variant="label">{t('fajrPage.stars')}</T>
            <T variant="title">{t('fajrPage.starsMonth', { count: stars, month: t(`months.${now.getMonth() + 1}`) })}</T>
          </View>
        </View>
        <T variant="small">
          {t('fajrPage.streak', { count: streak(prayer.habits, 'fajr', now) })}
          {'   '}
          {t('fajrPage.best', { count: bestStreak(prayer.habits, 'fajr') })}
        </T>
        <StarCalendar cells={cells} firstWeekday={firstWeekday} />
        <View style={[styles.markRow, { flexDirection: dir.row }]}>
          <CheckCircle
            checked={isPrayed(prayer.habits, todayKey, 'fajr')}
            onPress={() => prayer.toggleHabit(todayKey, 'fajr')}
            label={t('fajrPage.markToday')}
          />
          <T variant="body" style={styles.flex}>
            {isPrayed(prayer.habits, todayKey, 'fajr') ? t('fajrPage.markedToday') : t('fajrPage.markToday')}
          </T>
        </View>
      </Card>

      {fromCity && <SourcesCard />}

      <TimePickerSheet
        visible={editing !== null}
        title={editing === 'end' ? t('home.end') : t('home.start')}
        value={editing === 'end' ? settings.end : settings.start}
        onCancel={() => setEditing(null)}
        onDone={(v) => {
          if (editing) updateSettings(editing === 'start' ? { start: v } : { end: v });
          setEditing(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerText: { gap: space.xs, marginTop: space.s },
  row: { gap: space.m },
  between: { justifyContent: 'space-between', alignItems: 'center' },
  block: { gap: space.s },
  previewLine: { gap: space.m, alignItems: 'baseline' },
  flex: { flex: 1 },
  markRow: { alignItems: 'center', gap: space.m, marginTop: space.s },
});
