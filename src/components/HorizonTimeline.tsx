import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Stop } from 'react-native-svg';
import { colors, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';
import { T } from './T';

/**
 * Gryningens horisont: varje larm är ett streck längs linjen från start till slut.
 * Det första larmet är högst och lyser, eftersom det ringer exakt på starttiden.
 * `passedUntil` tonar ned larm som redan har passerat.
 */
export function HorizonTimeline({
  minutes,
  start,
  end,
  passedUntil,
}: {
  /** Larmens minuter från starttiden, t.ex. [0, 5, 10, ...]. */
  minutes: number[];
  start: string;
  end: string;
  passedUntil?: number;
}) {
  const { dir } = useFajr();
  const [width, setWidth] = useState(0);
  const span = Math.max(1, (minutes[minutes.length - 1] ?? 0) || 1);
  const pad = 10;
  const usable = Math.max(0, width - pad * 2);
  const x = (m: number) => {
    const fraction = minutes.length === 1 ? 0.5 : m / span;
    const pos = pad + fraction * usable;
    return dir.isRTL ? width - pos : pos;
  };
  const dense = minutes.length > 60;

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`${start} – ${end}`}
    >
      {width > 0 && (
        <Svg width={width} height={56}>
          <Defs>
            <LinearGradient id="horizon" x1={dir.isRTL ? '1' : '0'} y1="0" x2={dir.isRTL ? '0' : '1'} y2="0">
              <Stop offset="0" stopColor={colors.dawn} stopOpacity={0.9} />
              <Stop offset="1" stopColor={colors.dawn} stopOpacity={0.18} />
            </LinearGradient>
          </Defs>
          <Line x1={0} y1={40} x2={width} y2={40} stroke="url(#horizon)" strokeWidth={1} />
          {minutes.map((m, i) => {
            const first = i === 0;
            const passed = passedUntil !== undefined && m < passedUntil;
            const h = first ? 26 : dense ? 7 : 12;
            return (
              <Line
                key={m}
                x1={x(m)}
                x2={x(m)}
                y1={40 - h}
                y2={40}
                stroke={first ? colors.dawn : colors.ink}
                strokeOpacity={passed ? 0.15 : first ? 1 : dense ? 0.35 : 0.55}
                strokeWidth={first ? 2 : 1}
              />
            );
          })}
          {minutes.length > 0 && (
            <>
              <Circle cx={x(0)} cy={40} r={9} fill={colors.dawn} fillOpacity={0.14} />
              <Circle cx={x(0)} cy={40} r={3} fill={colors.dawn} />
            </>
          )}
        </Svg>
      )}
      <View style={[styles.labels, { flexDirection: dir.row }]}>
        <T variant="small" color={colors.dawn}>
          {start}
        </T>
        <T variant="small">{end}</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: { justifyContent: 'space-between', marginTop: space.xs },
});
