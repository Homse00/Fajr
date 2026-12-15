import { Stack } from 'expo-router';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';
import { PrayerProvider } from '@/features/prayer/PrayerProvider';
import { FajrProvider } from '@/features/session/FajrProvider';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <FajrProvider>
        <PrayerProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.night },
              animation: 'fade',
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="adhan" />
            <Stack.Screen name="fajr" />
            <Stack.Screen name="active" options={{ gestureEnabled: false }} />
            <Stack.Screen
              name="ringing"
              options={{
                presentation: 'fullScreenModal',
                gestureEnabled: false,
                animation: 'fade',
              }}
            />
            <Stack.Screen name="done" options={{ gestureEnabled: false }} />
            <Stack.Screen
              name="sounds"
              options={{
                presentation: 'modal',
                animation: 'slide_from_bottom',
              }}
            />
            <Stack.Screen
              name="settings"
              options={{
                presentation: 'modal',
                animation: 'slide_from_bottom',
              }}
            />
            <Stack.Screen
              name="reminders"
              options={{
                presentation: 'modal',
                animation: 'slide_from_bottom',
              }}
            />
            <Stack.Screen
              name="location"
              options={{
                presentation: 'modal',
                animation: 'slide_from_bottom',
              }}
            />
          </Stack>
        </PrayerProvider>
      </FajrProvider>
    </SafeAreaProvider>
  );
}
