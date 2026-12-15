import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MAX_INTERVAL_MINUTES, MIN_INTERVAL_MINUTES } from '@/constants/limits';
import { colors, fonts, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';
import { T } from './T';

const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30];

export function IntervalStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { t, dir } = useFajr();
  const step = (delta: 1 | -1) => {
    const idx = STEPS.findIndex((s) => s >= value);
    const current = idx === -1 ? STEPS.length - 1 : idx;
    const next = STEPS[Math.min(STEPS.length - 1, Math.max(0, current + delta))]!;
    if (next !== value) {
      void Haptics.selectionAsync();
      onChange(Math.min(MAX_INTERVAL_MINUTES, Math.max(MIN_INTERVAL_MINUTES, next)));
    }
  };
  return (
    <View style={[styles.row, { flexDirection: dir.row }]}>
      <Round symbol="−" label={t('home.decrease')} onPress={() => step(-1)} disabled={value <= MIN_INTERVAL_MINUTES} />
      <View style={styles.value} accessibilityLiveRegion="polite">
        <T variant="title" align="center">
          {t('home.minutes', { count: value })}
        </T>
      </View>
      <Round symbol="+" label={t('home.increase')} onPress={() => step(1)} disabled={value >= MAX_INTERVAL_MINUTES} />
    </View>
  );
}

function Round({ symbol, label, onPress, disabled }: { symbol: string; label: string; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.round, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Text style={styles.symbol}>{symbol}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', gap: space.m },
  value: { flex: 1 },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.surfacePressed },
  disabled: { opacity: 0.3 },
  symbol: { color: colors.dawn, fontSize: 24, fontFamily: fonts.text, marginTop: -2 },
});
