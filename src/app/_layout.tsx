import { Stack } from 'expo-router';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';
import { FajrProvider } from '@/features/session/FajrProvider';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <FajrProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.night },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="active" options={{ gestureEnabled: false }} />
          <Stack.Screen name="ringing" options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="done" options={{ gestureEnabled: false }} />
          <Stack.Screen name="sounds" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="settings" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack>
      </FajrProvider>
    </SafeAreaProvider>
  );
}
