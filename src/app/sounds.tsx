import { router } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Buttons';
import { Screen } from '@/components/Screen';
import { T } from '@/components/T';
import { ALARM_SOUNDS, DEFAULT_SOUND } from '@/constants/sounds';
import { colors, radius, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';
import { isDesktop } from '@/services/desktop/desktop';
import { CustomSoundError, listCustomSounds, pickCustomSound, removeCustomSound } from '@/services/sound/customSounds';
import { playSound, stopSound } from '@/services/sound/soundPlayer';
import type { CustomSound, CustomSoundId, SoundId } from '@/types';

const ERROR_KEYS = { tooLarge: 'sounds.errorTooLarge', notAudio: 'sounds.errorNotAudio', failed: 'sounds.errorFailed' };

export default function SoundsScreen() {
  const { settings, updateSettings, t, dir } = useFajr();
  const [playing, setPlaying] = useState<SoundId | null>(null);
  const [custom, setCustom] = useState<CustomSound[]>([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => void listCustomSounds().then(setCustom), []);
  useEffect(() => {
    reload();
    return () => stopSound();
  }, [reload]);

  const toggle = async (id: SoundId) => {
    if (playing === id) {
      stopSound();
      setPlaying(null);
      return;
    }
    setPlaying(id);
    await playSound(id, false);
  };

  const add = async () => {
    setError(null);
    setAdding(true);
    try {
      const sound = await pickCustomSound();
      if (sound) {
        reload();
        updateSettings({ soundId: sound.id });
      }
    } catch (e) {
      setError(t(ERROR_KEYS[e instanceof CustomSoundError ? e.code : 'failed']));
    } finally {
      setAdding(false);
    }
  };

  const remove = async (id: CustomSoundId) => {
    if (playing === id) {
      stopSound();
      setPlaying(null);
    }
    await removeCustomSound(id);
    if (settings.soundId === id) updateSettings({ soundId: DEFAULT_SOUND });
    reload();
  };

  const Row = ({ id, label, onRemove }: { id: SoundId; label: string; onRemove?: () => void }) => {
    const selected = settings.soundId === id;
    return (
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        onPress={() => updateSettings({ soundId: id })}
        style={({ pressed }) => [
          styles.item,
          { flexDirection: dir.row },
          selected && styles.selected,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.itemText}>
          <T variant="body" style={selected ? styles.strong : undefined} numberOfLines={1}>
            {label}
          </T>
          {selected && (
            <T variant="small" color={colors.dawn}>
              {t('sounds.selected')}
            </T>
          )}
        </View>
        {onRemove && <Button kind="quiet" title={t('sounds.remove')} onPress={onRemove} />}
        <Button
          kind="secondary"
          title={playing === id ? t('sounds.stop') : t('sounds.preview')}
          onPress={() => void toggle(id)}
        />
      </Pressable>
    );
  };

  const note = isDesktop() ? t('sounds.desktopNote') : Platform.OS === 'web' ? null : t('sounds.note');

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

      <T variant="label">{t('sounds.yours')}</T>
      <View style={styles.list} accessibilityRole="radiogroup">
        {custom.map((s) => (
          <Row key={s.id} id={s.id} label={s.name} onRemove={() => void remove(s.id)} />
        ))}
      </View>
      <Button kind="secondary" title={t('sounds.add')} onPress={() => void add()} busy={adding} />
      <T variant="small">{t('sounds.addHint')}</T>
      {error && (
        <T variant="body" color={colors.danger} accessibilityLiveRegion="assertive">
          {error}
        </T>
      )}

      <T variant="label" style={styles.section}>
        {t('sounds.builtIn')}
      </T>
      <View style={styles.list} accessibilityRole="radiogroup">
        {ALARM_SOUNDS.map((s) => (
          <Row key={s.id} id={s.id} label={t(`sounds.${s.id}`)} />
        ))}
      </View>
      {note && <T variant="small">{note}</T>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { justifyContent: 'space-between', alignItems: 'center', marginTop: space.m },
  section: { marginTop: space.l },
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
