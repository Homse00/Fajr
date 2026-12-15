import { router, usePathname } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';
import { T } from './T';

/** Växlar mellan de två sidorna: alla bönetider och Fajr. */
export function PageSwitch() {
  const { t, dir, session } = useFajr();
  const path = usePathname();
  const onFajr = !path.startsWith('/adhan');
  const go = (target: 'adhan' | 'fajr') => {
    if (target === 'adhan') router.replace('/adhan');
    else router.replace(session ? '/active' : '/fajr');
  };
  return (
    <View style={[styles.row, { flexDirection: dir.row }]} accessibilityRole="tablist">
      <View style={[styles.track, { flexDirection: dir.row }]}>
        {(['adhan', 'fajr'] as const).map((p) => {
          const selected = (p === 'fajr') === onFajr;
          return (
            <Pressable
              key={p}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => !selected && go(p)}
              style={[styles.item, selected && styles.selected]}
            >
              <T variant="small" align="center" color={selected ? colors.dawnInk : colors.muted} style={styles.label}>
                {t(`nav.${p}`)}
              </T>
            </Pressable>
          );
        })}
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/settings')} hitSlop={12}>
        <T variant="small">{t('home.settings')}</T>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', justifyContent: 'space-between', marginTop: space.s },
  track: { backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: radius.pill, padding: 3 },
  item: { paddingHorizontal: space.l, paddingVertical: space.s, borderRadius: radius.pill },
  selected: { backgroundColor: colors.dawn },
  label: { fontWeight: '600' },
});
