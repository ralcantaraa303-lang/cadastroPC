import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import { vars } from 'nativewind';

import type { ThemeMode } from '@/store/usePreferencesStore';

export interface ThemePalette {
  obsidian: string;
  darkSlate: string;
  neonCyan: string;
  electricPurple: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  surface: string;
  onSurface: string;
  surfaceContainer: string;
  onSurfaceContainer: string;
  surfaceContainerHigh: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  success: string;
  onSuccess: string;
  successContainer: string;
  onSuccessContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  warning: string;
  onWarning: string;
  warningContainer: string;
  onWarningContainer: string;
}

export const DARK_COLORS: ThemePalette = {
  obsidian: '#0B0D11',
  darkSlate: '#151922',
  neonCyan: '#00F0FF',
  electricPurple: '#8A2BE2',
  primary: '#00F0FF',
  onPrimary: '#002022',
  primaryContainer: '#00363A',
  onPrimaryContainer: '#7DF4FF',
  secondary: '#8A2BE2',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#2C0051',
  onSecondaryContainer: '#EFDBFF',
  surface: '#0B0D11',
  onSurface: '#EEF0FD',
  surfaceContainer: '#151922',
  onSurfaceContainer: '#EEF0FD',
  surfaceContainerHigh: '#1E2431',
  onSurfaceVariant: '#A8ABB7',
  outline: '#434751',
  outlineVariant: '#2C303A',
  success: '#10B981',
  onSuccess: '#002113',
  successContainer: '#003824',
  onSuccessContainer: '#6FFBBE',
  error: '#FF3366',
  onError: '#1A0007',
  errorContainer: '#400011',
  onErrorContainer: '#FFD9DC',
  warning: '#F59E0B',
  onWarning: '#241400',
  warningContainer: '#3B2200',
  onWarningContainer: '#FCD34D',
};

export const LIGHT_COLORS: ThemePalette = {
  obsidian: '#F4F6FA',
  darkSlate: '#FFFFFF',
  neonCyan: '#007B8A',
  electricPurple: '#7C3AED',
  primary: '#007B8A',
  onPrimary: '#FFFFFF',
  primaryContainer: '#DCF7FA',
  onPrimaryContainer: '#004E58',
  secondary: '#7C3AED',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#F3E8FF',
  onSecondaryContainer: '#4C1D95',
  surface: '#F4F6FA',
  onSurface: '#0F172A',
  surfaceContainer: '#FFFFFF',
  onSurfaceContainer: '#0F172A',
  surfaceContainerHigh: '#E9EEF5',
  onSurfaceVariant: '#475569',
  outline: '#94A3B8',
  outlineVariant: '#CBD5E1',
  success: '#059669',
  onSuccess: '#FFFFFF',
  successContainer: '#DCFCE7',
  onSuccessContainer: '#065F46',
  error: '#E11D48',
  onError: '#FFFFFF',
  errorContainer: '#FFE4E6',
  onErrorContainer: '#9F1239',
  warning: '#D97706',
  onWarning: '#FFFFFF',
  warningContainer: '#FEF3C7',
  onWarningContainer: '#92400E',
};

// Keep backwards-compatible export pointing to dark palette as default baseline
export const COLORS = DARK_COLORS;

export function getThemePalette(mode: ThemeMode): ThemePalette {
  return mode === 'light' ? LIGHT_COLORS : DARK_COLORS;
}

export const DARK_THEME_CSS_VARS: Record<string, string> = {
  '--color-obsidian': '11 13 17',
  '--color-dark-slate': '21 25 34',
  '--color-neon-cyan': '0 240 255',
  '--color-electric-purple': '138 43 226',
  '--color-primary': '0 240 255',
  '--color-on-primary': '0 32 34',
  '--color-primary-container': '0 54 58',
  '--color-on-primary-container': '125 244 255',
  '--color-secondary': '138 43 226',
  '--color-on-secondary': '255 255 255',
  '--color-secondary-container': '44 0 81',
  '--color-on-secondary-container': '239 219 255',
  '--color-surface': '11 13 17',
  '--color-on-surface': '238 240 253',
  '--color-surface-container': '21 25 34',
  '--color-on-surface-container': '238 240 253',
  '--color-surface-container-high': '30 36 49',
  '--color-on-surface-variant': '168 171 183',
  '--color-outline': '67 71 81',
  '--color-outline-variant': '44 48 58',
  '--color-success': '16 185 129',
  '--color-on-success': '0 33 19',
  '--color-success-container': '0 56 36',
  '--color-on-success-container': '111 251 190',
  '--color-error': '255 51 102',
  '--color-on-error': '26 0 7',
  '--color-error-container': '64 0 17',
  '--color-on-error-container': '255 217 220',
  '--color-warning': '245 158 11',
  '--color-on-warning': '36 20 0',
  '--color-warning-container': '59 34 0',
  '--color-on-warning-container': '252 211 77',
};

export const LIGHT_THEME_CSS_VARS: Record<string, string> = {
  '--color-obsidian': '244 246 250',
  '--color-dark-slate': '255 255 255',
  '--color-neon-cyan': '0 123 138',
  '--color-electric-purple': '124 58 237',
  '--color-primary': '0 123 138',
  '--color-on-primary': '255 255 255',
  '--color-primary-container': '220 247 250',
  '--color-on-primary-container': '0 78 88',
  '--color-secondary': '124 58 237',
  '--color-on-secondary': '255 255 255',
  '--color-secondary-container': '243 232 255',
  '--color-on-secondary-container': '76 29 149',
  '--color-surface': '244 246 250',
  '--color-on-surface': '15 23 42',
  '--color-surface-container': '255 255 255',
  '--color-on-surface-container': '15 23 42',
  '--color-surface-container-high': '233 238 245',
  '--color-on-surface-variant': '71 85 105',
  '--color-outline': '148 163 184',
  '--color-outline-variant': '203 213 225',
  '--color-success': '5 150 105',
  '--color-on-success': '255 255 255',
  '--color-success-container': '220 252 231',
  '--color-on-success-container': '6 95 70',
  '--color-error': '225 29 72',
  '--color-on-error': '255 255 255',
  '--color-error-container': '255 228 230',
  '--color-on-error-container': '159 18 57',
  '--color-warning': '217 119 6',
  '--color-on-warning': '255 255 255',
  '--color-warning-container': '254 243 199',
  '--color-on-warning-container': '146 64 14',
};

export const NATIVEWIND_THEME_VARS: Record<ThemeMode, ReturnType<typeof vars>> = {
  dark: vars(DARK_THEME_CSS_VARS),
  light: vars(LIGHT_THEME_CSS_VARS),
};

export const SPACING = {
  gutterXs: 4,
  gutterSm: 8,
  gutterMd: 12,
  gutterLg: 16,
  gutterXl: 24,
  section: 24,
  pageMargin: 16,
} as const;

export const RADII = {
  none: 0,
  xs: 2,
  sm: 4,
  default: 6,
  md: 8,
  lg: 12,
  full: 9999,
} as const;

export const FONTS = {
  display: 'SpaceGrotesk_700Bold',
  headline: 'SpaceGrotesk_700Bold',
  title: 'SpaceGrotesk_600SemiBold',
  body: 'Ubuntu_400Regular',
  label: 'Ubuntu_500Medium',
  mono: 'SpaceMono_400Regular',
  monoBold: 'SpaceMono_700Bold',
} as const;

export const TABULAR_NUMS_STYLE: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export const GLOW_STYLES: Record<'cyan' | 'purple' | 'success' | 'warning' | 'error' | 'none', ViewStyle> = {
  cyan: Platform.select<ViewStyle>({
    ios: {
      shadowColor: COLORS.neonCyan,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.24,
      shadowRadius: 8,
    },
    android: {
      elevation: 3,
    },
    default: {
      shadowColor: COLORS.neonCyan,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.22,
      shadowRadius: 8,
    },
  }) ?? {},
  purple: Platform.select<ViewStyle>({
    ios: {
      shadowColor: COLORS.electricPurple,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.24,
      shadowRadius: 8,
    },
    android: {
      elevation: 3,
    },
    default: {
      shadowColor: COLORS.electricPurple,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.22,
      shadowRadius: 8,
    },
  }) ?? {},
  success: Platform.select<ViewStyle>({
    ios: {
      shadowColor: COLORS.success,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.2,
      shadowRadius: 6,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }) ?? {},
  warning: Platform.select<ViewStyle>({
    ios: {
      shadowColor: COLORS.warning,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.2,
      shadowRadius: 6,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }) ?? {},
  error: Platform.select<ViewStyle>({
    ios: {
      shadowColor: COLORS.error,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.24,
      shadowRadius: 6,
    },
    android: {
      elevation: 2,
    },
    default: {},
  }) ?? {},
  none: {},
};
