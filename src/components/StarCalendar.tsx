import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, space } from '@/constants/theme';
import type { MonthCell } from '@/features/habits/habits';
import { useFajr } from '@/features/session/FajrProvider';
import { T } from './T';

/** Femuddig stjärna, fylld när Fajr är bedd. */
export function Star({ filled, size = 22, dim }: { filled: boolean; size?: number; dim?: boolean }) {
  const r = size / 2;
  const pts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(r + rad * Math.cos(a)).toFixed(2)},${(r + rad * Math.sin(a)).toFixed(2)}`);
  }
  return (
    <Svg width={size} height={size}>
      <Path
        d={`M${pts.join('L')}Z`}
        fill={filled ? colors.dawn : 'none'}
        stroke={filled ? colors.dawn : colors.faint}
        strokeOpacity={dim ? 0.35 : 1}
        strokeWidth={1}
      />
    </Svg>
  );
}

/** Månadens stjärnor, sju per rad, med veckodagar. Följer språkets riktning. */
export function StarCalendar({ cells, firstWeekday }: { cells: MonthCell[]; firstWeekday: number }) {
  const { dir } = useFajr();
  // Måndag först (svensk standard). firstWeekday: 0 = söndag.
  const lead = (firstWeekday + 6) % 7;
  const slots: (MonthCell | null)[] = [...Array.from({ length: lead }, () => null), ...cells];
  while (slots.length % 7) slots.push(null);
  const rows: (MonthCell | null)[][] = [];
  for (let i = 0; i < slots.length; i += 7) rows.push(slots.slice(i, i + 7));
  return (
    <View style={styles.grid}>
      {rows.map((row, i) => (
        <View key={i} style={[styles.row, { flexDirection: dir.row }]}>
          {row.map((c, j) => (
            <View key={j} style={styles.cell} accessible={!!c} accessibilityLabel={c ? `${c.day}${c.prayed ? ' ★' : ''}` : undefined}>
              {c && (
                <>
                  <Star filled={c.prayed} dim={c.future} />
                  <T variant="small" align="center" style={styles.day} color={c.prayed ? colors.dawn : colors.faint}>
                    {c.day}
                  </T>
                </>
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: space.xs },
  row: { justifyContent: 'space-between' },
  cell: { width: 36, alignItems: 'center', gap: 2, minHeight: 40 },
  day: { fontSize: 11, lineHeight: 14 },
});
