import { Platform } from 'react-native';

/**
 * Natthimlen strax före gryningen: djup indigo, månljus text och en enda varm
 * gryningston för det som är viktigt ("den vita tråden" i horisonten).
 */
export const colors = {
  night: '#0B1028',
  nightHigh: '#141A3A',
  horizonGlow: '#3B2D4F',
  surface: 'rgba(255,255,255,0.045)',
  surfacePressed: 'rgba(255,255,255,0.09)',
  hairline: 'rgba(232,197,138,0.16)',
  ink: '#EEEAF6',
  muted: '#9A9FC4',
  faint: '#5F6592',
  dawn: '#E8C58A',
  dawnInk: '#1A1530',
  danger: '#E7928C',
} as const;

export const fonts = {
  /** Didot finns inbyggt på iOS; ger titel och klockslag en lugn, högtidlig karaktär. */
  display: Platform.select({ ios: 'Didot', default: 'serif' }),
  text: Platform.select({ ios: 'System', default: 'sans-serif' }),
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { card: 22, control: 14, pill: 999 } as const;
