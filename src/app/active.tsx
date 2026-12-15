import { clock } from '@/utils/clock';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Redirect, router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { Button } from '@/components/Buttons';
import { Card } from '@/components/Card';
import { HorizonTimeline } from '@/components/HorizonTimeline';
import { Screen } from '@/components/Screen';
import { T } from '@/components/T';
import { colors, space } from '@/constants/theme';
import { activeDay } from '@/features/alarm/planSession';
import { sessionSummary, useFajr } from '@/features/session/FajrProvider';
import { formatClock } from '@/utils/time';

const KEEP_AWAKE_TAG = 'fajr-active';

export default function ActiveScreen() {
  const { session, stats, settings, updateSettings, cancelToday, cancelAll, ring, t, dir } = useFajr();
  const [now, setNow] = useState(() => clock.now());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(clock.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (settings.keepScreenOn) void activateKeepAwakeAsync(KEEP_AWAKE_TAG);
    else void deactivateKeepAwake(KEEP_AWAKE_TAG);
    return () => void deactivateKeepAwake(KEEP_AWAKE_TAG);
  }, [settings.keepScreenOn]);

  if (!session) return <Redirect href="/fajr" />;

  const summary = sessionSummary(session, now);
  const day = activeDay(session, now);
  const startMs = day?.alarms[0];
  const minutes = day && startMs !== undefined ? day.alarms.map((a) => Math.round((a - startMs) / 60_000)) : [];
  const passedUntil = startMs !== undefined ? (now.getTime() - startMs) / 60_000 : undefined;
  const arrow = dir.isRTL ? '←' : '→';
  const isWeek = session.mode === 'week';

  const onCancel = async () => {
    setBusy(true);
    await cancelToday();
    setBusy(false);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View style={[styles.pulseRow, { flexDirection: dir.row }]}>
          <View style={styles.dot} />
          <T variant="label" color={colors.dawn}>
            {t('active.title')}
          </T>
        </View>
        <View style={[styles.range, { flexDirection: dir.row }]}>
          <T variant="title">{session.start}</T>
          <T variant="title" color={colors.faint}>
            {arrow}
          </T>
          <T variant="title">{session.end}</T>
        </View>
        <T variant="body" color={colors.muted}>
          {t('active.every', { count: session.intervalMinutes })}
          {isWeek && summary.dayIndex >= 0
            ? `  ·  ${t('active.weekDays', { current: summary.dayIndex + 1, total: summary.totalDays })}`
            : ''}
        </T>
      </View>

      <Card style={styles.nextCard}>
        <T variant="label">{t('active.next')}</T>
        <T variant="clock" style={styles.nextClock} color={colors.dawn}>
          {summary.next ? formatClock(summary.next) : '—'}
        </T>
        {minutes.length > 0 && (
          <HorizonTimeline minutes={minutes} start={session.start} end={session.end} passedUntil={passedUntil} />
        )}
        <T variant="body">{t('active.remaining', { count: summary.remainingToday })}</T>
        {stats.waiting > 0 && (
          <T variant="small" color={colors.dawn}>
            {t('active.waiting', { scheduled: stats.scheduledNow, waiting: stats.waiting })}
          </T>
        )}
      </Card>

      <Card>
        <T variant="body" style={styles.strong}>
          {t('active.keepOpenTitle')}
        </T>
        <T variant="small">{t('active.keepOpenBody')}</T>
        <View style={[styles.switchRow, { flexDirection: dir.row }]}>
          <T variant="body">{t('active.keepScreenOn')}</T>
          <Switch
            value={settings.keepScreenOn}
            onValueChange={(v) => updateSettings({ keepScreenOn: v })}
            trackColor={{ true: colors.dawn, false: 'rgba(255,255,255,0.15)' }}
            accessibilityLabel={t('active.keepScreenOn')}
          />
        </View>
      </Card>

      <T variant="small">{t('active.notAlarmNote')}</T>

      <Button kind="secondary" title={t('active.testButton')} onPress={() => ring()} />
      <Button kind="danger" title={t('active.cancelToday')} onPress={onCancel} busy={busy} />
      {isWeek && (
        <Button
          kind="quiet"
          title={t('active.cancelWeek')}
          onPress={async () => {
            await cancelAll();
            router.replace('/fajr');
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.s, marginTop: space.l },
  pulseRow: { alignItems: 'center', gap: space.s },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.dawn },
  range: { gap: space.m, alignItems: 'baseline' },
  nextCard: { gap: space.m, paddingVertical: space.xl },
  nextClock: { fontSize: 72, lineHeight: 80 },
  strong: { fontWeight: '600' },
  switchRow: { justifyContent: 'space-between', alignItems: 'center', marginTop: space.s },
});
