import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';
import { formatClock, parseTime } from '@/utils/time';
import { Button } from './Buttons';
import { T } from './T';
import { WebTimeInput } from './WebTimeInput';

/** Bladet där man väljer klockslag (24-timmarsformat). */
export function TimePickerSheet({
  visible,
  title,
  value,
  onDone,
  onCancel,
}: {
  visible: boolean;
  title: string;
  value: string;
  onDone: (v: string) => void;
  onCancel: () => void;
}) {
  const { t, settings } = useFajr();
  const insets = useSafeAreaInsets();
  const toDate = (v: string) => {
    const p = parseTime(v) ?? { hour: 3, minute: 15 };
    const d = new Date();
    d.setHours(p.hour, p.minute, 0, 0);
    return d;
  };
  const [draft, setDraft] = useState(() => toDate(value));
  useEffect(() => {
    if (visible) setDraft(toDate(value));
  }, [visible, value]);

  if (Platform.OS === 'web') {
    return (
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
        <Pressable style={styles.scrim} onPress={onCancel} accessibilityLabel={t('settings.back')} />
        <View style={[styles.sheet, styles.webSheet]}>
          <T variant="label" align="center">
            {title}
          </T>
          <WebTimeInput value={formatClock(draft)} onChange={(v) => setDraft(toDate(v))} />
          <Button title={t('done.button')} onPress={() => onDone(formatClock(draft))} large />
        </View>
      </Modal>
    );
  }

  if (Platform.OS === 'android') {
    // Android visar en egen dialog.
    return visible ? (
      <DateTimePicker
        value={draft}
        mode="time"
        is24Hour
        onChange={(e, d) => (e.type === 'set' && d ? onDone(formatClock(d)) : onCancel())}
      />
    ) : null;
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={styles.scrim} onPress={onCancel} accessibilityLabel={t('settings.back')} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + space.l }]}>
        <T variant="label" align="center">
          {title}
        </T>
        <DateTimePicker
          value={draft}
          mode="time"
          display="spinner"
          themeVariant="dark"
          textColor={colors.ink}
          locale={settings.language === 'ar' ? 'ar-u-nu-latn' : 'en-GB'}
          is24Hour
          minuteInterval={1}
          onChange={(_, d) => d && setDraft(d)}
          style={styles.picker}
        />
        <Button title={t('done.button')} onPress={() => onDone(formatClock(draft))} large />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(4,6,20,0.6)' },
  sheet: {
    backgroundColor: colors.nightHigh,
    borderTopLeftRadius: radius.card + 6,
    borderTopRightRadius: radius.card + 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    padding: space.xl,
    gap: space.m,
  },
  picker: { alignSelf: 'stretch', height: 216 },
  webSheet: { width: '100%', maxWidth: 560, alignSelf: 'center' },
});
