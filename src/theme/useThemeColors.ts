import { usePreferencesStore } from '@/store/usePreferencesStore';
import { getThemePalette, type ThemePalette } from './tokens';

export function useThemeColors(): ThemePalette {
  const theme = usePreferencesStore((s) => s.theme);
  return getThemePalette(theme);
}

