import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { T } from '@/components/T';
import { colors, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';
import type { Language } from '@/types';

export default function SettingsScreen() {
  const { settings, updateSettings, t, dir } = useFajr();
  return (
    <Screen>
      <View style={[styles.header, { flexDirection: dir.row }]}>
        <T variant="title" accessibilityRole="header">
          {t('settings.title')}
        </T>
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={12}>
          <T variant="body" color={colors.dawn}>
            {t('done.button')}
          </T>
        </Pressable>
      </View>

      <View style={styles.block}>
        <T variant="label">{t('settings.language')}</T>
        <Segmented<Language>
          value={settings.language}
          onChange={(language) => updateSettings({ language })}
          options={[
            { value: 'en', label: t('settings.english') },
            { value: 'ar', label: t('settings.arabic') },
            { value: 'sv', label: t('settings.swedish') },
          ]}
        />
      </View>

      <Card>
        <T variant="body" style={styles.strong}>
          {t('settings.about')}
        </T>
        <T variant="small">{t('settings.aboutBody')}</T>
      </Card>

      <Card>
        <T variant="body" style={styles.strong}>
          {t('settings.limitsTitle')}
        </T>
        <T variant="small">{t('settings.limitsBody')}</T>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { justifyContent: 'space-between', alignItems: 'center', marginTop: space.m },
  block: { gap: space.s },
  strong: { fontWeight: '600' },
});
