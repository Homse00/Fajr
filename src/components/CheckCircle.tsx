import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/constants/theme';

/** Rund bock för vanespåraren. */
export function CheckCircle({ checked, onPress, label }: { checked: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={[styles.circle, checked && styles.checked]}
    >
      {checked && (
        <Svg width={16} height={16} viewBox="0 0 16 16">
          <Path d="M3 8.5l3 3 7-7" stroke={colors.dawnInk} strokeWidth={2} fill="none" strokeLinecap="round" />
        </Svg>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: 'rgba(232,197,138,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: colors.dawn, borderColor: colors.dawn },
});
