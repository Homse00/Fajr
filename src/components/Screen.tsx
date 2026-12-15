import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { space } from '@/constants/theme';
import { Backdrop } from './Backdrop';

export function Screen({
  children,
  scroll = true,
  contentStyle,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  contentStyle?: ViewStyle;
}) {
  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Backdrop />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        {scroll ? (
          <ScrollView contentContainerStyle={[styles.content, contentStyle]} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.content, styles.fill, contentStyle]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  fill: { flex: 1 },
  // På webben hålls innehållet i en smal kolumn, som på en telefon.
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.l,
    paddingBottom: space.xxl,
    gap: space.l,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
});
