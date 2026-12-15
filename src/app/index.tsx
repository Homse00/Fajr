import { Redirect } from 'expo-router';
import React from 'react';
import { useFajr } from '@/features/session/FajrProvider';

/** Startsidan: pågående Fajr-larm visas direkt, annars bönetiderna. */
export default function Index() {
  const { ready, session } = useFajr();
  if (!ready) return null;
  return <Redirect href={session ? '/active' : '/adhan'} />;
}
