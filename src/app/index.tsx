import { clock } from '@/utils/clock';
import { Redirect, router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Buttons';
import { Card } from '@/components/Card';
import { HorizonTimeline } from '@/components/HorizonTimeline';
import { IntervalStepper } from '@/components/IntervalStepper';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { T } from '@/components/T';
import { TimeCard } from '@/components/TimeCard';
import { TimePickerSheet } from '@/components/TimePickerSheet';
import { SCHEDULE_BUDGET } from '@/constants/limits';
import { colors, space } from '@/constants/theme';
import { countAlarms, validateAlarmRange } from '@/features/alarm/generateAlarmTimes';
import { resolveFirstDate } from '@/features/alarm/planSession';
import { useFajr } from '@/features/session/FajrProvider';
import type { SessionMode } from '@/types';
import { parseTime, startOfDay, toMinutes } from '@/utils/time';

type Editing = 'start' | 'end' | null;

export default function HomeScreen() {
  const { ready, session, settings, updateSettings, startAlarms, t, dir } = useFajr();
  const [editing, setEditing] = useState<Editing>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { start, end, intervalMinutes, mode, soundId } = settings;
  const rangeError = validateAlarmRange(start, end, intervalMinutes);
  const count = countAlarms(start, end, intervalMinutes);
  const minutes = useMemo(() => {
    if (rangeError) return [];
    const span = toMinutes(parseTime(end)!) - toMinutes(parseTime(start)!);
    return Array.from({ length: count }, (_, i) => i * intervalMinutes).filter((m) => m <= span);
  }, [count, end, intervalMinutes, rangeError, start]);

  const firstDay = useMemo(() => {
    if (rangeError) return null;
    const now = clock.now();
    return resolveFirstDate(start, end, intervalMinutes, now).getTime() === startOfDay(now).getTime()
      ? t('home.today')
      : t('home.tomorrow');
  }, [end, intervalMinutes, rangeError, start, t]);

  const total = mode === 'week' ? count * 7 : count;
  const overLimit = total > SCHEDULE_BUDGET;

  if (!ready) return <Screen scroll={false}>{null}</Screen>;
  if (session) return <Redirect href="/active" />;

  const onStart = async () => {
    setError(null);
    setBusy(true);
    const result = await startAlarms();
    setBusy(false);
    if (result.ok) router.replace('/active');
    else setError(t(`errors.${result.error}`));
  };

  // Sammanslaget fel: ogiltigt intervall, eller nekad behörighet efter tryck på start.
  const shownError = rangeError ? t(`errors.${rangeError}`) : error;
  const arrow = dir.isRTL ? '←' : '→';

  return (
    <Screen>
      <View style={[styles.header, { flexDirection: dir.row }]}>
        <View style={styles.headerText}>
          <T variant="display" accessibilityRole="header">
            {t('appName')}
          </T>
          <T variant="body" color={colors.muted}>
            {t('subtitle')}
          </T>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('home.settings')}
          onPress={() => router.push('/settings')}
          hitSlop={12}
          style={styles.settings}
        >
          <T variant="small">{t('home.settings')}</T>
        </Pressable>
      </View>

      <View style={[styles.row, { flexDirection: dir.row }]}>
        <TimeCard label={t('home.start')} value={start} onPress={() => setEditing('start')} accent />
        <TimeCard label={t('home.end')} value={end} onPress={() => setEditing('end')} />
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
        <T variant="body">
          {mode === 'week' ? t('home.previewWeek', { count }) : t('home.preview', { count })}
        </T>
        {firstDay && <T variant="small">{t('home.firstOn', { day: firstDay, time: start })}</T>}
        {overLimit && !rangeError && (
          <T variant="small" color={colors.dawn}>
            {t('home.limitNote', { budget: SCHEDULE_BUDGET })}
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
        </View>
      )}

      <Button title={t('home.startButton')} onPress={onStart} busy={busy} disabled={!!rangeError} large />

      <TimePickerSheetHost
        editing={editing}
        start={start}
        end={end}
        onClose={() => setEditing(null)}
        onPick={(field, value) => {
          updateSettings(field === 'start' ? { start: value } : { end: value });
          setEditing(null);
        }}
        titles={{ start: t('home.start'), end: t('home.end') }}
      />
    </Screen>
  );
}

function TimePickerSheetHost({
  editing,
  start,
  end,
  onClose,
  onPick,
  titles,
}: {
  editing: Editing;
  start: string;
  end: string;
  onClose: () => void;
  onPick: (field: 'start' | 'end', value: string) => void;
  titles: { start: string; end: string };
}) {
  return (
    <TimePickerSheet
      visible={editing !== null}
      title={editing === 'end' ? titles.end : titles.start}
      value={editing === 'end' ? end : start}
      onCancel={onClose}
      onDone={(v) => editing && onPick(editing, v)}
    />
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'flex-start', justifyContent: 'space-between', marginTop: space.m, marginBottom: space.s },
  headerText: { gap: space.xs, flex: 1 },
  settings: { paddingVertical: space.s },
  row: { gap: space.m },
  between: { justifyContent: 'space-between', alignItems: 'center' },
  block: { gap: space.s },
  previewLine: { gap: space.m, alignItems: 'baseline' },
});
