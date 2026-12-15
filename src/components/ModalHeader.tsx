import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';
import { T } from './T';

export function ModalHeader({ title }: { title: string }) {
  const { t, dir } = useFajr();
  return (
    <View style={[styles.header, { flexDirection: dir.row }]}>
      <T variant="title" accessibilityRole="header">
        {title}
      </T>
      <Pressable
        accessibilityRole="button"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/adhan'))}
        hitSlop={12}
      >
        <T variant="body" color={colors.dawn}>
          {t('done.button')}
        </T>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { justifyContent: 'space-between', alignItems: 'center', marginTop: space.m },
});
