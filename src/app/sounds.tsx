import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Buttons';
import { Screen } from '@/components/Screen';
import { T } from '@/components/T';
import { ALARM_SOUNDS } from '@/constants/sounds';
import { colors, radius, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';
import { playSound, stopSound } from '@/services/sound/soundPlayer';
import type { SoundId } from '@/types';

export default function SoundsScreen() {
  const { settings, updateSettings, t, dir } = useFajr();
  const [playing, setPlaying] = useState<SoundId | null>(null);

  useEffect(() => () => stopSound(), []);

  const toggle = async (id: SoundId) => {
    if (playing === id) {
      stopSound();
      setPlaying(null);
      return;
    }
    setPlaying(id);
    await playSound(id, false);
  };

  return (
    <Screen>
      <View style={[styles.header, { flexDirection: dir.row }]}>
        <T variant="title" accessibilityRole="header">
          {t('sounds.title')}
        </T>
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12}>
          <T variant="body" color={colors.dawn}>
            {t('done.button')}
          </T>
        </Pressable>
      </View>

      <View style={styles.list} accessibilityRole="radiogroup">
        {ALARM_SOUNDS.map((s) => {
          const selected = settings.soundId === s.id;
          return (
            <Pressable
              key={s.id}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => updateSettings({ soundId: s.id })}
              style={({ pressed }) => [
                styles.item,
                { flexDirection: dir.row },
                selected && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.itemText}>
                <T variant="body" style={selected ? styles.strong : undefined}>
                  {t(`sounds.${s.id}`)}
                </T>
                {selected && (
                  <T variant="small" color={colors.dawn}>
                    {t('sounds.selected')}
                  </T>
                )}
              </View>
              <Button
                kind="secondary"
                title={playing === s.id ? t('sounds.stop') : t('sounds.preview')}
                onPress={() => void toggle(s.id)}
              />
            </Pressable>
          );
        })}
      </View>
      <T variant="small">{t('sounds.note')}</T>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { justifyContent: 'space-between', alignItems: 'center', marginTop: space.m },
  list: { gap: space.s },
  item: {
    alignItems: 'center',
    gap: space.m,
    padding: space.m,
    paddingStart: space.l,
    borderRadius: radius.control + 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
  },
  selected: { backgroundColor: colors.surface, borderColor: colors.hairline },
  pressed: { backgroundColor: colors.surfacePressed },
  itemText: { flex: 1, gap: 2 },
  strong: { fontWeight: '600' },
});
