import * as Haptics from 'expo-haptics';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, fonts, radius, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';

interface ButtonProps {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'quiet' | 'danger';
  busy?: boolean;
  disabled?: boolean;
  large?: boolean;
  accessibilityHint?: string;
}

export function Button({ title, onPress, kind = 'primary', busy, disabled, large, accessibilityHint }: ButtonProps) {
  const { dir } = useFajr();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      disabled={disabled || busy}
      onPress={() => {
        void Haptics.impactAsync(kind === 'primary' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        large && styles.large,
        styles[kind],
        pressed && styles.pressed,
        (disabled || busy) && styles.disabled,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={kind === 'primary' ? colors.dawnInk : colors.ink} />
      ) : (
        <Text
          style={[
            styles.text,
            large && styles.largeText,
            kind === 'primary' ? styles.primaryText : kind === 'danger' ? styles.dangerText : styles.secondaryText,
            dir.isRTL && styles.arabicText,
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  large: { minHeight: 64 },
  primary: { backgroundColor: colors.dawn },
  secondary: { backgroundColor: colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline },
  quiet: { backgroundColor: 'transparent' },
  danger: { backgroundColor: 'transparent', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(231,146,140,0.4)' },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.45 },
  text: { fontFamily: fonts.text, fontSize: 16, fontWeight: '600', letterSpacing: 0.3 },
  largeText: { fontSize: 18 },
  primaryText: { color: colors.dawnInk },
  secondaryText: { color: colors.ink },
  dangerText: { color: colors.danger },
  arabicText: { letterSpacing: 0, fontSize: 17 },
});
