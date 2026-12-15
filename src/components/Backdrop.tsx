import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/constants/theme';

/** Åttauddig stjärna (två roterade kvadrater), ritad som tunn kontur. */
function starPath(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 16; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.76;
    const a = (Math.PI / 8) * i - Math.PI / 2;
    pts.push(`${(cx + radius * Math.cos(a)).toFixed(1)},${(cy + radius * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

/**
 * Natthimmel som ljusnar svagt mot en varm horisont längst ned,
 * med ett enda återhållsamt geometriskt mönster.
 */
export function Backdrop() {
  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none">
      <LinearGradient
        colors={[colors.night, colors.nightHigh, colors.horizonGlow]}
        locations={[0, 0.62, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Svg width={320} height={320} style={styles.star}>
        <Path d={starPath(160, 160, 150)} stroke={colors.dawn} strokeOpacity={0.07} strokeWidth={1} fill="none" />
        <Path d={starPath(160, 160, 112)} stroke={colors.dawn} strokeOpacity={0.05} strokeWidth={1} fill="none" />
        <Path d={starPath(160, 160, 74)} stroke={colors.dawn} strokeOpacity={0.04} strokeWidth={1} fill="none" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  star: { position: 'absolute', top: -110, right: -120 },
});
