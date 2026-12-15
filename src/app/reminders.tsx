import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Button } from '@/components/Buttons';
import { Card } from '@/components/Card';
import { ModalHeader } from '@/components/ModalHeader';
import { Screen } from '@/components/Screen';
import { T } from '@/components/T';
import { ADHANS, PRAYERS } from '@/constants/adhans';
import { colors, radius, space } from '@/constants/theme';
import { usePrayer } from '@/features/prayer/PrayerProvider';
import { useFajr } from '@/features/session/FajrProvider';
import { playUrl, stopSound } from '@/services/sound/soundPlayer';
import type { PrayerName } from '@/types';

const OFFSETS: (number | null)[] = [null, 5, 10, 15, 20, 30, 45, 60];

export default function RemindersScreen() {
  const { t, dir } = useFajr();
  const p = usePrayer();
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => () => stopSound(), []);

  const toggle = async (id: string, url: string) => {
    if (playing === id) {
      stopSound();
      setPlaying(null);
      return;
    }
    setPlaying(id);
    await playUrl(url);
  };

  const AdhanList = ({ field }: { field: 'adhanId' | 'fajrAdhanId' }) => (
    <View style={styles.list} accessibilityRole="radiogroup">
      {ADHANS.map((a) => {
        const selected = p.settings[field] === a.id;
        const key = `${field}:${a.id}`;
        return (
          <Pressable
            key={a.id}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => p.setAdhan({ [field]: a.id })}
            style={[styles.item, { flexDirection: dir.row }, selected && styles.selected]}
          >
            <T variant="body" style={[styles.flex, selected ? styles.strong : null]}>
              {a.name}
            </T>
            <Button
              kind="secondary"
              title={playing === key ? t('reminders.stop') : t('reminders.preview')}
              onPress={() => void toggle(key, a.url)}
            />
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <Screen>
      <ModalHeader title={t('reminders.title')} />

      {PRAYERS.map((prayer: PrayerName) => {
        const r = p.settings.reminders[prayer];
        return (
          <Card key={prayer}>
            <View style={[styles.between, { flexDirection: dir.row }]}>
              <T variant="title">{t(`prayers.${prayer}`)}</T>
              {p.days[0] && <T variant="title" color={colors.dawn}>{p.days[0][prayer]}</T>}
            </View>
            <View style={[styles.between, { flexDirection: dir.row }]}>
              <T variant="body">{t('reminders.atTime')}</T>
              <Switch
                value={r.atTime}
                onValueChange={(v) => p.setReminder(prayer, { atTime: v })}
                trackColor={{ true: colors.dawn, false: 'rgba(255,255,255,0.15)' }}
                accessibilityLabel={`${t(`prayers.${prayer}`)}: ${t('reminders.atTime')}`}
              />
            </View>
            <OffsetPicker
              label={t('reminders.before')}
              value={r.before}
              onChange={(v) => p.setReminder(prayer, { before: v })}
            />
            <OffsetPicker label={t('reminders.after')} value={r.after} onChange={(v) => p.setReminder(prayer, { after: v })} />
          </Card>
        );
      })}

      <Card>
        <T variant="label">{t('reminders.adhan')}</T>
        <AdhanList field="adhanId" />
      </Card>
      <Card>
        <T variant="label">{t('reminders.fajrAdhan')}</T>
        <AdhanList field="fajrAdhanId" />
      </Card>
      <T variant="small">{t('reminders.note')}</T>
    </Screen>
  );
}

/** Väljer antal minuter (eller av) som en rad med knappar. */
function OffsetPicker({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  const { t, dir } = useFajr();
  return (
    <View style={styles.offset}>
      <T variant="small">{label}</T>
      <View style={[styles.chips, { flexDirection: dir.row }]} accessibilityRole="radiogroup">
        {OFFSETS.map((o) => {
          const selected = value === o;
          return (
            <Pressable
              key={String(o)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(o)}
              style={[styles.chip, selected && styles.chipOn]}
            >
              <T variant="small" color={selected ? colors.dawnInk : colors.ink} align="center">
                {o === null ? t('reminders.off') : t('reminders.minutes', { count: o })}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  between: { justifyContent: 'space-between', alignItems: 'center' },
  flex: { flex: 1 },
  strong: { fontWeight: '600' },
  list: { gap: space.xs },
  item: { alignItems: 'center', gap: space.m, padding: space.s, borderRadius: radius.control },
  selected: { backgroundColor: colors.surfacePressed },
  offset: { gap: space.xs, marginTop: space.xs },
  chips: { flexWrap: 'wrap', gap: space.xs },
  chip: {
    paddingHorizontal: space.m,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  chipOn: { backgroundColor: colors.dawn, borderColor: colors.dawn },
});
