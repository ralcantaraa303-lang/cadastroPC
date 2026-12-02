import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import {
  authenticateAccount,
  fetchCurrentSessionUser,
  registerAccount,
  signOutAccount,
  type AuthErrorCode,
  type AuthResult,
  type AuthUser,
} from '@/services/authService';
import { authStorage } from '@/services/storage';

export const AUTH_SCHEMA_VERSION = 2;

const mmkvAuthZustandStorage: StateStorage = {
  getItem: (name: string) => authStorage.getString(name) ?? null,
  setItem: (name: string, value: string) => {
    authStorage.set(name, value);
  },
  removeItem: (name: string) => {
    authStorage.delete(name);
  },
};

interface PersistedAuthState {
  schemaVersion: number;
  user: AuthUser | null;
}

export interface AuthStoreState extends PersistedAuthState {
  isHydrated: boolean;
  isSubmitting: boolean;
  lastError: AuthErrorCode | null;
  confirmationPending: boolean;

  setSessionUser: (user: AuthUser | null) => void;
  hydrateSession: () => Promise<void>;
  signIn: (params: { email: string; password: string }) => Promise<AuthResult>;
  signUp: (params: {
    username: string;
    email: string;
    password: string;
    confirmPassword?: string;
  }) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthStoreState>()(
  persist(
    (set) => ({
      schemaVersion: AUTH_SCHEMA_VERSION,
      user: null,
      isHydrated: false,
      isSubmitting: false,
      lastError: null,
      confirmationPending: false,

      setSessionUser: (user) =>
        set({
          user,
          isHydrated: true,
        }),

      hydrateSession: async () => {
        const user = await fetchCurrentSessionUser();
        set({
          user,
          isHydrated: true,
        });
      },

      signIn: async ({ email, password }) => {
        set({ isSubmitting: true, lastError: null, confirmationPending: false });
        const result = await authenticateAccount({ email, password });
        if (result.ok && result.user) {
          set({
            user: result.user,
            isSubmitting: false,
            lastError: null,
            confirmationPending: false,
          });
        } else {
          set({
            isSubmitting: false,
            lastError: result.errorCode ?? 'INVALID_CREDENTIALS',
          });
        }
        return result;
      },

      signUp: async ({ username, email, password, confirmPassword }) => {
        set({ isSubmitting: true, lastError: null, confirmationPending: false });
        const result = await registerAccount({
          username,
          email,
          password,
          confirmPassword,
        });
        if (result.ok && result.user) {
          set({
            user: result.user,
            isSubmitting: false,
            lastError: null,
            confirmationPending: false,
          });
        } else if (result.ok && result.requiresEmailConfirmation) {
          set({
            isSubmitting: false,
            lastError: null,
            confirmationPending: true,
          });
        } else {
          set({
            isSubmitting: false,
            lastError: result.errorCode ?? 'NETWORK_ERROR',
          });
        }
        return result;
      },

      signOut: async () => {
        // Clear session immediately so UI navigates to Welcome without blocking on network
        set({
          user: null,
          isSubmitting: false,
          lastError: null,
          confirmationPending: false,
        });
        await signOutAccount();
      },

      clearError: () => set({ lastError: null, confirmationPending: false }),
    }),
    {
      name: 'rigforge-auth-session-v1',
      version: AUTH_SCHEMA_VERSION,
      storage: createJSONStorage(() => mmkvAuthZustandStorage),
      migrate: () => ({
        schemaVersion: AUTH_SCHEMA_VERSION,
        user: null,
      }),
      partialize: (state): PersistedAuthState => ({
        schemaVersion: AUTH_SCHEMA_VERSION,
        user: state.user,
      }),
    }
  )
);
