import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Buttons';
import { Card } from '@/components/Card';
import { CheckCircle } from '@/components/CheckCircle';
import { PageSwitch } from '@/components/PageSwitch';
import { Screen } from '@/components/Screen';
import { SourcesCard, SourcesPopup } from '@/components/SourcesNotice';
import { T } from '@/components/T';
import { PRAYERS } from '@/constants/adhans';
import { colors, radius, space } from '@/constants/theme';
import { formatCountdown, nextPrayer } from '@/features/adhan/reminders';
import { fullDayStreak, isPrayed, prayedCount } from '@/features/habits/habits';
import { usePrayer } from '@/features/prayer/PrayerProvider';
import { useFajr } from '@/features/session/FajrProvider';
import { requestWebPermission, webPermission } from '@/services/notify/webNotify';
import { describeLocation } from '@/services/prayerTimes';
import type { PrayerName, PrayerReminder, TimeKey } from '@/types';
import { clock } from '@/utils/clock';
import { addDays, dayKeyOf } from '@/utils/time';
import { isDesktop } from '@/services/desktop/desktop';

const ROWS: TimeKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

export default function AdhanScreen() {
  const { t, dir, settings } = useFajr();
  const p = usePrayer();
  const [now, setNow] = useState(() => clock.now());
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(clock.now()), 20_000);
    return () => clearInterval(timer);
  }, []);

  const todayKey = dayKeyOf(now);
  const today = p.days.find((d) => d.date === todayKey);
  const next = nextPrayer(p.days, now);
  const location = p.settings.location;

  const enable = async () => {
    if (Platform.OS === 'web') {
      const perm = await requestWebPermission();
      setBlocked(perm === 'denied');
    }
    p.enableReminders();
  };

  const summary = (r: PrayerReminder) =>
    [
      r.before ? t('adhan.before', { m: r.before }) : null,
      r.atTime ? t('adhan.atTime') : null,
      r.after ? t('adhan.after', { m: r.after }) : null,
    ]
      .filter(Boolean)
      .join(', ');

  const countdown = next ? formatCountdown(next.at.getTime() - now.getTime()) : null;

  return (
    <Screen>
      <PageSwitch />
      <View style={styles.header}>
        <T variant="title" accessibilityRole="header" style={styles.title}>
          {t('adhan.title')}
        </T>
        <T variant="body" color={colors.dawn}>
          {t('date.line', {
            weekday: t(`weekdays.${now.getDay()}`),
            day: now.getDate(),
            month: t(`months.${now.getMonth() + 1}`),
            year: now.getFullYear(),
          })}
        </T>
        {location ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/location')}>
            <T variant="small">
              {describeLocation(location, settings.language)}, {location.kind === 'sweden' ? t('adhan.sourceSweden') : t('adhan.sourceWorld')}
              {'  '}
              <T variant="small" color={colors.dawn}>
                {t('adhan.change')}
              </T>
            </T>
          </Pressable>
        ) : (
          <T variant="body" color={colors.muted}>
            {t('adhan.subtitle')}
          </T>
        )}
      </View>

      {!location && p.ready && (
        <Card>
          <T variant="body" style={styles.strong}>
            {t('adhan.chooseLocation')}
          </T>
          <T variant="small">{t('adhan.chooseLocationBody')}</T>
          <Button title={t('adhan.locationButton')} onPress={() => router.push('/location')} />
        </Card>
      )}

      {location && p.loading && p.days.length === 0 && <T variant="small">{t('adhan.loading')}</T>}
      {location && p.error && (
        <Card>
          <T variant="body" color={colors.danger}>
            {t('adhan.loadError', { error: p.error })}
          </T>
          <Button kind="secondary" title={t('adhan.retry')} onPress={p.reload} />
        </Card>
      )}

      {p.playing && (
        <Card style={styles.playing}>
          <T variant="body" style={styles.strong}>
            {t('adhan.playing')}: {t(`prayers.${p.playing.prayer}`)} {p.playing.prayerTime}
          </T>
          <Button title={t('adhan.stop')} onPress={p.stopAdhan} />
        </Card>
      )}

      {next && countdown && (
        <Card style={styles.nextCard}>
          <T variant="label">{t('adhan.next')}</T>
          <View style={[styles.nextRow, { flexDirection: dir.row }]}>
            <T variant="title" style={styles.nextName}>
              {t(`prayers.${next.prayer}`)}
            </T>
            <T variant="clock" color={colors.dawn}>
              {p.days.find((d) => d.date === next.date)?.[next.prayer]}
            </T>
          </View>
          <T variant="body" color={colors.muted}>
            {countdown.h > 0 ? t('adhan.inHours', countdown) : t('adhan.inMinutes', countdown)}
          </T>
        </Card>
      )}

      {location && !p.remindersOn && (
        <Card>
          <T variant="body" style={styles.strong}>
            {t('adhan.enableTitle')}
          </T>
          {Platform.OS === 'web' && <T variant="small">{t('adhan.enableBody')}</T>}
          <Button title={t('adhan.enableButton')} onPress={() => void enable()} />
        </Card>
      )}
      {p.remindersOn && (
        <T variant="small" color={blocked || webPermission() === 'denied' ? colors.danger : colors.dawn}>
          {blocked || webPermission() === 'denied'
            ? t('adhan.blocked')
            : isDesktop()
              ? t('adhan.enabledDesktop')
              : t('adhan.enabled')}
        </T>
      )}

      {today && (
        <Card>
          <View style={[styles.between, { flexDirection: dir.row }]}>
            <T variant="label">{t('adhan.today')}</T>
            <T variant="small">{t('adhan.todayCount', { count: prayedCount(p.habits, todayKey) })}</T>
          </View>
          {ROWS.map((key) => {
            const isPrayer = key !== 'sunrise';
            const isNext = next?.date === todayKey && next.prayer === key;
            return (
              <View
                key={key}
                style={[styles.prayerRow, { flexDirection: dir.row }, isNext && styles.nextHighlight]}
              >
                <View style={styles.flex}>
                  <T variant="body" style={isNext ? styles.strong : undefined} color={isPrayer ? colors.ink : colors.muted}>
                    {t(`prayers.${key}`)}
                  </T>
                  {isPrayer && (
                    <T variant="small" style={styles.summary}>
                      {summary(p.settings.reminders[key as PrayerName])}
                    </T>
                  )}
                </View>
                <T variant="title" color={isNext ? colors.dawn : isPrayer ? colors.ink : colors.muted} style={styles.time}>
                  {today[key]}
                </T>
                {isPrayer ? (
                  <CheckCircle
                    checked={isPrayed(p.habits, todayKey, key as PrayerName)}
                    onPress={() => p.toggleHabit(todayKey, key as PrayerName)}
                    label={t(`prayers.${key}`)}
                  />
                ) : (
                  <View style={styles.checkSpace} />
                )}
              </View>
            );
          })}
          <T variant="small">{t('adhan.markHint')}</T>
        </Card>
      )}

      <Card>
        <View style={[styles.between, { flexDirection: dir.row }]}>
          <T variant="label">{t('adhan.week')}</T>
          <T variant="small" color={colors.dawn}>
            {t('adhan.streak', { count: fullDayStreak(p.habits, now) })}
          </T>
        </View>
        <WeekGrid now={now} />
      </Card>

      <Button kind="secondary" title={t('adhan.reminders')} onPress={() => router.push('/reminders')} />
      <SourcesCard />
      <SourcesPopup />
    </Screen>
  );
}

/** Sju dagar bakåt, fem prickar per dag. */
function WeekGrid({ now }: { now: Date }) {
  const { t, dir } = useFajr();
  const { habits } = usePrayer();
  const days = Array.from({ length: 7 }, (_, i) => addDays(now, i - 6));
  return (
    <View style={[styles.week, { flexDirection: dir.row }]}>
      {days.map((d) => {
        const key = dayKeyOf(d);
        return (
          <View key={key} style={styles.weekDay} accessible accessibilityLabel={`${key}: ${prayedCount(habits, key)}/5`}>
            <T variant="small" align="center" style={styles.weekLabel} color={key === dayKeyOf(now) ? colors.dawn : colors.muted}>
              {t(`weekdaysShort.${d.getDay()}`)}
            </T>
            {PRAYERS.map((p) => (
              <View key={p} style={[styles.dot, isPrayed(habits, key, p) && styles.dotOn]} />
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.xs, marginTop: space.s },
  title: { fontSize: 34, lineHeight: 42 },
  strong: { fontWeight: '600' },
  flex: { flex: 1 },
  between: { justifyContent: 'space-between', alignItems: 'center' },
  nextCard: { gap: space.s, paddingVertical: space.xl },
  nextRow: { alignItems: 'baseline', justifyContent: 'space-between' },
  nextName: { fontSize: 34, lineHeight: 42 },
  playing: { borderColor: colors.dawn },
  prayerRow: {
    alignItems: 'center',
    gap: space.m,
    paddingVertical: space.s,
    paddingHorizontal: space.s,
    borderRadius: radius.control,
  },
  nextHighlight: { backgroundColor: 'rgba(232,197,138,0.08)' },
  summary: { fontSize: 12, lineHeight: 16 },
  time: { fontSize: 24, lineHeight: 30, fontVariant: ['tabular-nums'] },
  checkSpace: { width: 30 },
  week: { justifyContent: 'space-between', marginTop: space.s },
  weekDay: { alignItems: 'center', gap: 6 },
  weekLabel: { fontSize: 11, lineHeight: 14 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.faint },
  dotOn: { backgroundColor: colors.dawn, borderColor: colors.dawn },
});
