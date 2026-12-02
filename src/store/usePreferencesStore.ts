import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { appPrefsStorage } from '@/services/storage';

export type ThemeMode = 'dark' | 'light';

const DEFAULT_USD_TO_BRL = 5.8;

const mmkvPrefsStorage: StateStorage = {
  getItem: (name: string) => appPrefsStorage.getString(name) ?? null,
  setItem: (name: string, value: string) => {
    appPrefsStorage.set(name, value);
  },
  removeItem: (name: string) => {
    appPrefsStorage.delete(name);
  },
};

interface PreferencesState {
  theme: ThemeMode;
  usdToBrlRate: number;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setUsdToBrlRate: (rate: number) => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'dark',
      usdToBrlRate: DEFAULT_USD_TO_BRL,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
      setUsdToBrlRate: (rate) => {
        if (Number.isFinite(rate) && rate > 0.5 && rate < 50) {
          set({ usdToBrlRate: rate });
        }
      },
    }),
    {
      name: 'rigforge-ui-prefs-v1',
      storage: createJSONStorage(() => mmkvPrefsStorage),
    }
  )
);
