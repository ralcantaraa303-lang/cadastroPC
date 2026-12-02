import type { User as SupabaseUser } from '@supabase/supabase-js';

import { isSupabaseConfigured, supabase } from './supabaseClient';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

export type AuthErrorCode =
  | 'INVALID_EMAIL'
  | 'INVALID_USERNAME'
  | 'WEAK_PASSWORD'
  | 'PASSWORD_MISMATCH'
  | 'EMAIL_ALREADY_EXISTS'
  | 'USERNAME_ALREADY_EXISTS'
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_CONFIRMED'
  | 'SUPABASE_NOT_CONFIGURED'
  | 'NETWORK_ERROR';

export interface AuthResult {
  ok: boolean;
  user?: AuthUser;
  requiresEmailConfirmation?: boolean;
  errorCode?: AuthErrorCode;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,24}$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeUsername(username: string): string {
  return username.trim().replace(/^@+/, '');
}

export function validateEmail(email: string): boolean {
  return EMAIL_REGEX.test(normalizeEmail(email));
}

export function validateUsername(username: string): boolean {
  return USERNAME_REGEX.test(normalizeUsername(username));
}

export function validatePassword(password: string): boolean {
  return password.length >= 6;
}

function mapSupabaseAuthError(message: string): AuthErrorCode {
  const lower = message.toLowerCase();
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return 'EMAIL_ALREADY_EXISTS';
  }
  if (lower.includes('profiles_username') || lower.includes('username')) {
    return 'USERNAME_ALREADY_EXISTS';
  }
  if (lower.includes('email not confirmed')) {
    return 'EMAIL_NOT_CONFIRMED';
  }
  if (
    lower.includes('invalid login credentials') ||
    lower.includes('invalid credentials') ||
    lower.includes('wrong password')
  ) {
    return 'INVALID_CREDENTIALS';
  }
  if (lower.includes('password')) {
    return 'WEAK_PASSWORD';
  }
  return 'NETWORK_ERROR';
}

async function resolveProfileFromSupabase(
  supaUser: SupabaseUser,
  fallbackUsername?: string
): Promise<AuthUser> {
  const metaUsername =
    typeof supaUser.user_metadata?.username === 'string'
      ? normalizeUsername(supaUser.user_metadata.username)
      : '';
  const emailFallback = (supaUser.email ?? '').split('@')[0] || 'builder';
  const defaultUsername = fallbackUsername || metaUsername || emailFallback;

  if (!supabase) {
    return {
      id: supaUser.id,
      username: defaultUsername,
      email: supaUser.email ?? '',
      createdAt: supaUser.created_at ?? new Date().toISOString(),
    };
  }

  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, username, email, created_at')
      .eq('id', supaUser.id)
      .maybeSingle();

    if (profile && typeof profile.username === 'string') {
      return {
        id: profile.id,
        username: profile.username,
        email: profile.email || supaUser.email || '',
        createdAt: profile.created_at || supaUser.created_at || new Date().toISOString(),
      };
    }

    // Ensure profile row exists if trigger was added after user creation
    await supabase.from('profiles').upsert({
      id: supaUser.id,
      username: defaultUsername,
      email: normalizeEmail(supaUser.email ?? ''),
    });
  } catch {
    // Fallback gracefully to auth user metadata if profiles table query fails transiently
  }

  return {
    id: supaUser.id,
    username: defaultUsername,
    email: supaUser.email ?? '',
    createdAt: supaUser.created_at ?? new Date().toISOString(),
  };
}

/**
 * Registers a new user in Supabase Auth (email + password) and stores their unique
 * username in public.profiles via user_metadata + DB trigger.
 */
export async function registerAccount(params: {
  username: string;
  email: string;
  password: string;
  confirmPassword?: string;
}): Promise<AuthResult> {
  const username = normalizeUsername(params.username);
  const email = normalizeEmail(params.email);

  if (!validateUsername(username)) {
    return { ok: false, errorCode: 'INVALID_USERNAME' };
  }
  if (!validateEmail(email)) {
    return { ok: false, errorCode: 'INVALID_EMAIL' };
  }
  if (!validatePassword(params.password)) {
    return { ok: false, errorCode: 'WEAK_PASSWORD' };
  }
  if (
    params.confirmPassword !== undefined &&
    params.password !== params.confirmPassword
  ) {
    return { ok: false, errorCode: 'PASSWORD_MISMATCH' };
  }

  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, errorCode: 'SUPABASE_NOT_CONFIGURED' };
  }

  try {
    // Optional pre-check via RPC defined in supabase/schema.sql
    const { data: available, error: rpcError } = await supabase.rpc(
      'is_username_available',
      { candidate: username }
    );
    if (!rpcError && available === false) {
      return { ok: false, errorCode: 'USERNAME_ALREADY_EXISTS' };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password: params.password,
      options: {
        data: {
          username,
        },
      },
    });

    if (error) {
      return { ok: false, errorCode: mapSupabaseAuthError(error.message) };
    }

    const supaUser = data.user;
    if (!supaUser) {
      return { ok: false, errorCode: 'NETWORK_ERROR' };
    }

    // Supabase returns an empty identities array when email already exists with confirmation enabled
    if (Array.isArray(supaUser.identities) && supaUser.identities.length === 0) {
      return { ok: false, errorCode: 'EMAIL_ALREADY_EXISTS' };
    }

    // If email confirmation is enabled on the Supabase project, session is null until verified
    if (!data.session) {
      return {
        ok: true,
        requiresEmailConfirmation: true,
      };
    }

    const resolvedUser = await resolveProfileFromSupabase(supaUser, username);
    return { ok: true, user: resolvedUser };
  } catch {
    return { ok: false, errorCode: 'NETWORK_ERROR' };
  }
}

/**
 * Signs in an existing Supabase user using ONLY email and password.
 */
export async function authenticateAccount(params: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  const email = normalizeEmail(params.email);

  if (!validateEmail(email)) {
    return { ok: false, errorCode: 'INVALID_EMAIL' };
  }
  if (!params.password) {
    return { ok: false, errorCode: 'INVALID_CREDENTIALS' };
  }

  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, errorCode: 'SUPABASE_NOT_CONFIGURED' };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: params.password,
    });

    if (error || !data.user) {
      return {
        ok: false,
        errorCode: error ? mapSupabaseAuthError(error.message) : 'INVALID_CREDENTIALS',
      };
    }

    const resolvedUser = await resolveProfileFromSupabase(data.user);
    return { ok: true, user: resolvedUser };
  } catch {
    return { ok: false, errorCode: 'NETWORK_ERROR' };
  }
}

export async function signOutAccount(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.auth.signOut();
  } catch {
    // Always clear local session even if offline
  }
}

export async function fetchCurrentSessionUser(): Promise<AuthUser | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    const supaUser = data.session?.user;
    if (!supaUser) return null;
    return resolveProfileFromSupabase(supaUser);
  } catch {
    return null;
  }
}

export function subscribeToAuthState(
  onUserChange: (user: AuthUser | null) => void
): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (!session?.user) {
      onUserChange(null);
      return;
    }
    void resolveProfileFromSupabase(session.user).then(onUserChange);
  });
  return () => {
    data.subscription.unsubscribe();
  };
}
