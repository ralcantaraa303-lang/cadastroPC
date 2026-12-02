import Constants from 'expo-constants';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { authStorage } from './storage';

interface ExpoExtraSupabaseConfig {
  supabaseUrl?: string;
  supabasePublishableKey?: string;
  supabaseJwksUrl?: string;
}

const extra = (Constants.expoConfig?.extra ?? {}) as ExpoExtraSupabaseConfig;

const SUPABASE_URL = (
  extra.supabaseUrl ||
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  ''
).trim();

const SUPABASE_PUBLISHABLE_KEY = (
  extra.supabasePublishableKey ||
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  ''
).trim();

export const SUPABASE_JWKS_URL = (
  extra.supabaseJwksUrl ||
  process.env.EXPO_PUBLIC_SUPABASE_JWKS_URL ||
  ''
).trim();

export const isSupabaseConfigured =
  SUPABASE_URL.length > 0 &&
  SUPABASE_PUBLISHABLE_KEY.length > 0 &&
  !SUPABASE_URL.includes('YOUR-PROJECT-REF');

const supabaseMMKVStorage = {
  getItem: (key: string): string | null => authStorage.getString(key) ?? null,
  setItem: (key: string, value: string): void => {
    authStorage.set(key, value);
  },
  removeItem: (key: string): void => {
    authStorage.delete(key);
  },
};

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        storage: supabaseMMKVStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;
