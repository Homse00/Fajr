import { I18nManager } from 'react-native';
import type { Language } from '@/types';
import { isRTL as langIsRTL } from './translate';

/**
 * Layoutriktning för språket. Om iOS redan har vänt layouten (I18nManager.isRTL) vänder vi inte
 * igen, annars vänder vi rader och textjustering själva. Det fungerar direkt i Expo Go utan omstart.
 */
export function directionFor(lang: Language) {
  const rtl = langIsRTL(lang);
  // Jämför med true: på vissa plattformar är isRTL odefinierad.
  const flip = rtl !== (I18nManager.isRTL === true);
  return {
    isRTL: rtl,
    row: (flip ? 'row-reverse' : 'row') as 'row' | 'row-reverse',
    textAlign: (flip ? 'right' : 'left') as 'left' | 'right',
    writingDirection: (rtl ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    alignStart: (flip ? 'flex-end' : 'flex-start') as 'flex-start' | 'flex-end',
  };
}

export type Direction = ReturnType<typeof directionFor>;
