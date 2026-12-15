import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { Button } from '@/components/Buttons';
import { Screen } from '@/components/Screen';
import { T } from '@/components/T';
import { colors, space } from '@/constants/theme';
import { useFajr } from '@/features/session/FajrProvider';
import { translate } from '@/i18n/translate';

export default function DoneScreen() {
  const { session, t, settings } = useFajr();
  const other = settings.language === 'ar' ? 'en' : 'ar';
  return (
    <Screen scroll={false} contentStyle={styles.content}>
      <View style={styles.center}>
        <Svg width={220} height={70} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Line x1={0} y1={52} x2={220} y2={52} stroke={colors.dawn} strokeOpacity={0.5} strokeWidth={1} />
          <Circle cx={110} cy={52} r={22} fill={colors.dawn} fillOpacity={0.12} />
          <Circle cx={110} cy={52} r={6} fill={colors.dawn} />
        </Svg>
        <T variant="title" align="center" style={styles.title} accessibilityRole="header">
          {t('done.title')}
        </T>
        <T variant="body" align="center" color={colors.dawn} style={styles.dua}>
          {t('done.dua')}
        </T>
        <T
          variant="small"
          align="center"
          style={[styles.translation, { writingDirection: other === 'ar' ? 'rtl' : 'ltr' }]}
        >
          {translate(other, 'done.dua')}
        </T>
      </View>
      <Button title={t('done.button')} onPress={() => router.replace(session ? '/active' : '/')} large />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'space-between', paddingTop: space.xxxl * 2 },
  center: { alignItems: 'center', gap: space.l },
  title: { fontSize: 40, lineHeight: 52 },
  dua: { fontSize: 20, lineHeight: 30 },
  translation: { fontSize: 16, lineHeight: 26 },
});
