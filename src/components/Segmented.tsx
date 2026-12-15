import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';

export function Segmented<V extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
}) {
  const { dir } = useFajr();
  return (
    <View style={[styles.track, { flexDirection: dir.row }]} accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) void Haptics.selectionAsync();
              onChange(o.value);
            }}
            style={[styles.item, selected && styles.selected]}
          >
            <Text style={[styles.text, selected && styles.selectedText]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: 'rgba(0,0,0,0.25)',
    borderRadius: radius.control,
    padding: 3,
  },
  item: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control - 3 },
  selected: { backgroundColor: colors.surfacePressed, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline },
  text: { color: colors.muted, fontFamily: fonts.text, fontSize: 15, fontWeight: '500' },
  selectedText: { color: colors.ink },
});
