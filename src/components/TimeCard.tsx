import React from 'react';
import { StyleSheet } from 'react-native';
import { colors } from '@/constants/theme';
import { Card } from './Card';
import { T } from './T';

export function TimeCard({ label, value, onPress, accent }: { label: string; value: string; onPress: () => void; accent?: boolean }) {
  return (
    <Card onPress={onPress} style={styles.card} accessibilityLabel={`${label}, ${value}`} accessibilityHint="Opens time picker">
      <T variant="label">{label}</T>
      <T variant="clock" color={accent ? colors.dawn : colors.ink}>
        {value}
      </T>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, paddingVertical: 20 },
});
