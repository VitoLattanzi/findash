'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import type { ChangeTimeframe } from '@/lib/timeframe';

export type BaseCurrency = 'USD' | 'ARS_MEP' | 'ARS_CCL' | 'ARS_BLUE';

export interface ThemeConfig {
  theme: 'classic' | 'oled' | 'amber' | 'slate' | 'light';
  accent: 'gold' | 'emerald' | 'blue' | 'violet' | 'amber';
  density: 'compact' | 'normal' | 'spacious';
  paletteMode: 'standard' | 'accessible';
}

export interface UserPreferences {
  base_currency: BaseCurrency;
  default_view: string;
  default_timeframe: ChangeTimeframe;
}

export interface UserProfile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  theme_config: ThemeConfig;
  preferences: UserPreferences;
}

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  theme: 'classic',
  accent: 'gold',
  density: 'normal',
  paletteMode: 'standard',
};

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  base_currency: 'USD',
  default_view: 'dashboard',
  default_timeframe: '24h',
};

const GUEST_PROFILE_STORAGE_KEY = 'findash:profile:v1';
const THEME_STORAGE_KEY = 'findash:theme:v1';
const AUTH_TIMEOUT_MS = 4000;
const PROFILE_TIMEOUT_MS = 4000;
const MIGRATION_TIMEOUT_MS = 3000;

function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Request timeout')), ms);
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function buildFallbackAuthProfile(authUser: User): UserProfile {
  return {
    ...DEFAULT_GUEST_PROFILE,
    id: authUser.id,
    display_name:
      (authUser.user_metadata?.display_name as string | undefined) ||
      authUser.email?.split('@')[0] ||
      'Inversor FinDash',
  };
}

const DEFAULT_GUEST_PROFILE: UserProfile = {
  id: 'guest',
  username: null,
  display_name: 'Invitado FinDash',
  avatar_url: null,
  theme_config: DEFAULT_THEME_CONFIG,
  preferences: DEFAULT_USER_PREFERENCES,
};

interface AuthActionResult {
  error: string | null;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile;
  loading: boolean;
  isGuest: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (email: string, password: string, displayName?: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthActionResult>;
  updateProfile: (patch: Partial<Pick<UserProfile, 'username' | 'display_name' | 'avatar_url' | 'theme_config'>>) => Promise<AuthActionResult>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<AuthActionResult>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readGuestProfileFromStorage(): UserProfile {
  if (typeof window === 'undefined') return DEFAULT_GUEST_PROFILE;
  try {
    const raw = window.localStorage.getItem(GUEST_PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_GUEST_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      ...DEFAULT_GUEST_PROFILE,
      ...parsed,
      id: 'guest',
      theme_config: { ...DEFAULT_THEME_CONFIG, ...(parsed.theme_config ?? {}) },
      preferences: { ...DEFAULT_USER_PREFERENCES, ...(parsed.preferences ?? {}) },
    };
  } catch {
    return DEFAULT_GUEST_PROFILE;
  }
}

function writeGuestProfileToStorage(profile: UserProfile) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota errors
  }
}

async function migrateLocalStateToSupabase(userId: string) {
  const supabase = createClient();
  if (!supabase || typeof window === 'undefined') return;

  try {
    const migFlagKey = `findash:migrated:${userId}:v1`;
    if (window.localStorage.getItem(migFlagKey)) return;

    const guestProfile = readGuestProfileFromStorage();
    let localTheme = guestProfile.theme_config;

    try {
      const rawTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (rawTheme) {
        localTheme = { ...DEFAULT_THEME_CONFIG, ...(JSON.parse(rawTheme) as Partial<ThemeConfig>) };
      }
    } catch {
      // ignore
    }

    await supabase
      .from('profiles')
      .update({
        theme_config: localTheme,
        preferences: guestProfile.preferences,
      })
      .eq('id', userId);

    // Migrar layouts locales personalizados (`findash:layout:*`)
    const layoutKeys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('findash:layout:')) {
        layoutKeys.push(key);
      }
    }

    for (const key of layoutKeys) {
      const viewName = key.replace('findash:layout:', '');
      const rawLayout = window.localStorage.getItem(key);
      if (!rawLayout) continue;
      try {
        const parsedLayout = JSON.parse(rawLayout);
        await supabase.from('user_layouts').upsert(
          {
            user_id: userId,
            view_name: viewName,
            preset_name: 'default',
            is_active: true,
            layout_json: parsedLayout,
          },
          { onConflict: 'user_id,view_name,preset_name' }
        );
      } catch {
        // ignore individual layout errors
      }
    }

    window.localStorage.setItem(migFlagKey, new Date().toISOString());
  } catch {
    // Silencioso para no interrumpir el inicio de sesión
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_GUEST_PROFILE);
  const [loading, setLoading] = useState<boolean>(true);

  const loadRemoteProfile = useCallback(async (authUser: User) => {
    const supabase = createClient();
    if (!supabase) return;

    try {
      await withTimeout(migrateLocalStateToSupabase(authUser.id), MIGRATION_TIMEOUT_MS).catch(() => {});

      const { data, error } = await withTimeout(
        supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url, theme_config, preferences')
          .eq('id', authUser.id)
          .maybeSingle(),
        PROFILE_TIMEOUT_MS
      );

      if (error || !data) {
        setProfile(buildFallbackAuthProfile(authUser));
        return;
      }

      setProfile({
        id: data.id,
        username: data.username ?? null,
        display_name: data.display_name ?? authUser.email?.split('@')[0] ?? 'Inversor FinDash',
        avatar_url: data.avatar_url ?? null,
        theme_config: { ...DEFAULT_THEME_CONFIG, ...((data.theme_config as Partial<ThemeConfig>) ?? {}) },
        preferences: { ...DEFAULT_USER_PREFERENCES, ...((data.preferences as Partial<UserPreferences>) ?? {}) },
      });
    } catch {
      setProfile(buildFallbackAuthProfile(authUser));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    if (!supabase) {
      queueMicrotask(() => {
        if (cancelled) return;
        setProfile(readGuestProfileFromStorage());
        setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }

    withTimeout(supabase.auth.getUser(), AUTH_TIMEOUT_MS)
      .then(async ({ data }) => {
        if (cancelled) return;
        const currentUser = data.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          await loadRemoteProfile(currentUser);
        } else {
          setProfile(readGuestProfileFromStorage());
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
          setProfile(readGuestProfileFromStorage());
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (cancelled) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        void loadRemoteProfile(nextUser);
      } else {
        setProfile(readGuestProfileFromStorage());
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [loadRemoteProfile]);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    const supabase = createClient();
    if (!supabase) {
      return { error: 'Supabase no está configurado. Podés seguir usando el modo invitado local.' };
    }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return { error: error ? error.message : null };
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName?: string): Promise<AuthActionResult> => {
      const supabase = createClient();
      if (!supabase) {
        return { error: 'Supabase no está configurado. Podés seguir usando el modo invitado local.' };
      }
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: displayName?.trim() || email.split('@')[0],
          },
        },
      });
      return { error: error ? error.message : null };
    },
    []
  );

  const signOut = useCallback(async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(readGuestProfileFromStorage());
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<AuthActionResult> => {
    const supabase = createClient();
    if (!supabase) {
      return { error: 'Supabase no está configurado en este entorno.' };
    }
    const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/perfil` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    return { error: error ? error.message : null };
  }, []);

  const updateProfile = useCallback(
    async (
      patch: Partial<Pick<UserProfile, 'username' | 'display_name' | 'avatar_url' | 'theme_config'>>
    ): Promise<AuthActionResult> => {
      const next: UserProfile = {
        ...profile,
        ...patch,
        theme_config: patch.theme_config ? { ...profile.theme_config, ...patch.theme_config } : profile.theme_config,
      };
      setProfile(next);

      const supabase = createClient();
      if (!supabase || !user) {
        writeGuestProfileToStorage(next);
        return { error: null };
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          username: next.username || null,
          display_name: next.display_name,
          avatar_url: next.avatar_url || null,
          theme_config: next.theme_config,
        })
        .eq('id', user.id);

      if (error) {
        return { error: error.message };
      }
      return { error: null };
    },
    [profile, user]
  );

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>): Promise<AuthActionResult> => {
      const nextPrefs: UserPreferences = { ...profile.preferences, ...patch };
      const next: UserProfile = { ...profile, preferences: nextPrefs };
      setProfile(next);

      const supabase = createClient();
      if (!supabase || !user) {
        writeGuestProfileToStorage(next);
        return { error: null };
      }

      const { error } = await supabase
        .from('profiles')
        .update({ preferences: nextPrefs })
        .eq('id', user.id);

      return { error: error ? error.message : null };
    },
    [profile, user]
  );

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadRemoteProfile(user);
    } else {
      setProfile(readGuestProfileFromStorage());
    }
  }, [user, loadRemoteProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      isGuest: !user,
      isConfigured: configured,
      signIn,
      signUp,
      signOut,
      resetPassword,
      updateProfile,
      updatePreferences,
      refreshProfile,
    }),
    [user, profile, loading, configured, signIn, signUp, signOut, resetPassword, updateProfile, updatePreferences, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de <AuthProvider>');
  }
  return ctx;
}
