import { MMKV } from 'react-native-mmkv';

export interface KeyValueStorage {
  getString: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
  delete: (key: string) => void;
}

class MemoryFallbackStorage implements KeyValueStorage {
  private readonly store = new Map<string, string>();
  private readonly prefix: string;

  constructor(id: string) {
    this.prefix = `${id}::`;
  }

  getString(key: string): string | undefined {
    const namespaced = `${this.prefix}${key}`;
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      try {
        const val = globalThis.localStorage.getItem(namespaced);
        if (val !== null) return val;
      } catch {
        // Ignore restricted storage environments
      }
    }
    return this.store.get(namespaced);
  }

  set(key: string, value: string): void {
    const namespaced = `${this.prefix}${key}`;
    this.store.set(namespaced, value);
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      try {
        globalThis.localStorage.setItem(namespaced, value);
      } catch {
        // Ignore restricted storage environments
      }
    }
  }

  delete(key: string): void {
    const namespaced = `${this.prefix}${key}`;
    this.store.delete(namespaced);
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      try {
        globalThis.localStorage.removeItem(namespaced);
      } catch {
        // Ignore restricted storage environments
      }
    }
  }
}

/**
 * Instantiates native react-native-mmkv on Dev Client / standalone native builds,
 * and falls back gracefully to a synchronous web/memory adapter in Expo Go or Web
 * without crashing module initialization.
 */
export function createMMKVStorage(id: string): KeyValueStorage {
  try {
    const mmkv = new MMKV({ id });
    // Verify native JSI bridge availability
    mmkv.getString('__rigforge_probe__');
    return {
      getString: (key: string) => mmkv.getString(key),
      set: (key: string, value: string) => mmkv.set(key, value),
      delete: (key: string) => mmkv.delete(key),
    };
  } catch {
    return new MemoryFallbackStorage(id);
  }
}

export const appPrefsStorage = createMMKVStorage('rigforge-app-prefs');
export const savedRigsStorage = createMMKVStorage('rigforge-saved-rigs');
export const authStorage = createMMKVStorage('rigforge-auth');

