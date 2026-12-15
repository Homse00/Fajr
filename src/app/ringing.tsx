import { nowMs } from '@/utils/clock';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Buttons';
import { Screen } from '@/components/Screen';
import { T } from '@/components/T';
import { colors, space } from '@/constants/theme';
import { pendingAlarms } from '@/features/alarm/planSession';
import { useFajr } from '@/features/session/FajrProvider';
import { playSound, stopSound } from '@/services/sound/soundPlayer';
import { formatClock } from '@/utils/time';

/**
 * Larmskärmen. Visas när ett larm infaller medan FAJR är öppen, eller när man trycker på notisen.
 * Ljudet loopar tills man väljer Snooze eller Jag är vaken.
 */
export default function RingingScreen() {
  const { session, settings, ringingFireAt, ringingIsTest, awake, snooze, dismissRinging, t, dir } = useFajr();
  const [busy, setBusy] = useState<'snooze' | 'awake' | null>(null);
  const soundId = session?.soundId ?? settings.soundId;

  useEffect(() => {
    void playSound(soundId, true);
    void activateKeepAwakeAsync('fajr-ringing');
    const buzz = setInterval(() => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning), 2500);
    return () => {
      clearInterval(buzz);
      stopSound();
      void deactivateKeepAwake('fajr-ringing');
    };
  }, [soundId]);

  const next = useMemo(() => {
    if (!session) return null;
    const after = Math.max(nowMs(), ringingFireAt ?? 0);
    return pendingAlarms(session, new Date(after))[0] ?? null;
  }, [ringingFireAt, session]);

  const now = ringingFireAt ?? nowMs();

  const onSnooze = async () => {
    setBusy('snooze');
    stopSound();
    if (session && !ringingIsTest) await snooze();
    else dismissRinging();
    router.back();
  };

  const onAwake = async () => {
    setBusy('awake');
    stopSound();
    // Ett test ändrar inga larm; det visar bara hur flödet ser ut.
    if (ringingIsTest) dismissRinging();
    else await awake();
    router.replace('/done');
  };

  return (
    <Screen scroll={false} contentStyle={styles.content}>
      <View style={styles.top}>
        <T variant="label" align="center" color={colors.dawn}>
          {t('ringing.title')}
        </T>
        <T variant="clock" align="center" style={styles.clock}>
          {formatClock(now)}
        </T>
      </View>

      <View style={styles.actions}>
        <Button title={t('ringing.awake')} onPress={onAwake} busy={busy === 'awake'} large />
        <Button kind="secondary" title={t('ringing.snooze')} onPress={onSnooze} busy={busy === 'snooze'} large />
        <T variant="small" align="center" style={{ writingDirection: dir.writingDirection }}>
          {session ? (next ? t('ringing.snoozeHint', { time: formatClock(next) }) : t('ringing.lastAlarm')) : ''}
        </T>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'space-between', paddingTop: space.xxxl * 2 },
  top: { gap: space.l, alignItems: 'center' },
  clock: { fontSize: 96, lineHeight: 104 },
  actions: { gap: space.m },
});
