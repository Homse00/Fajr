import React from 'react';
import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { colors, fonts } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';

type Variant = 'display' | 'clock' | 'title' | 'body' | 'label' | 'small';

interface Props extends TextProps {
  variant?: Variant;
  color?: string;
  align?: 'start' | 'center' | 'end';
}

/** Text som följer språkets riktning. Arabiska använder systemets arabiska typsnitt. */
export function T({ variant = 'body', color, align = 'start', style, ...rest }: Props) {
  const { dir } = useFajr();
  const textAlign: TextStyle['textAlign'] =
    align === 'center' ? 'center' : align === 'start' ? dir.textAlign : dir.textAlign === 'left' ? 'right' : 'left';
  const arabic = dir.isRTL && (variant === 'display' || variant === 'title' || variant === 'label');
  return (
    <Text
      {...rest}
      style={[
        styles[variant],
        arabic && arabicOverrides[variant as 'display' | 'title' | 'label'],
        { textAlign, writingDirection: dir.writingDirection },
        color ? { color } : null,
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  display: { fontFamily: fonts.display, fontSize: 46, letterSpacing: 10, color: colors.ink },
  clock: { fontFamily: fonts.display, fontSize: 44, color: colors.ink, fontVariant: ['tabular-nums'] },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 38, color: colors.ink },
  body: { fontFamily: fonts.text, fontSize: 16, lineHeight: 23, color: colors.ink },
  label: {
    fontFamily: fonts.text,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  small: { fontFamily: fonts.text, fontSize: 13, lineHeight: 19, color: colors.muted },
});

const arabicOverrides = StyleSheet.create({
  display: { fontFamily: fonts.text, fontWeight: '700', letterSpacing: 0, fontSize: 44 },
  title: { fontFamily: fonts.text, fontWeight: '600', fontSize: 28, lineHeight: 42 },
  label: { letterSpacing: 0, fontSize: 14 },
});
