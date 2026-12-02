import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { appPrefsStorage } from '@/services/storage';

export type ThemeMode = 'dark' | 'light';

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
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'dark',
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
    }),
    {
      name: 'rigforge-ui-prefs-v1',
      storage: createJSONStorage(() => mmkvPrefsStorage),
    }
  )
);

