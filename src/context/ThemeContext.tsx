'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_THEME_CONFIG, ThemeConfig, useAuth } from '@/context/AuthContext';

export interface ThemePresetMeta {
  id: ThemeConfig['theme'];
  name: string;
  description: string;
  isLight?: boolean;
  vars: {
    bg: string;
    bg2: string;
    card: string;
    line: string;
    text: string;
    dim: string;
  };
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: 'classic',
    name: 'FinDash Classic',
    description: 'Terminal oscura clásica con contraste equilibrado',
    vars: {
      bg: '#0c0f14',
      bg2: '#12161e',
      card: '#161b25',
      line: '#262d3b',
      text: '#e9e7df',
      dim: '#9ba6b8',
    },
  },
  {
    id: 'oled',
    name: 'OLED Pitch Black',
    description: 'Negro puro para pantallas AMOLED y sesiones nocturnas',
    vars: {
      bg: '#000000',
      bg2: '#080a0e',
      card: '#0e1117',
      line: '#1f2430',
      text: '#f3f4f6',
      dim: '#9ca3af',
    },
  },
  {
    id: 'amber',
    name: 'Terminal Amber',
    description: 'Inspiración Bloomberg clásica en tonos ámbar cálidos',
    vars: {
      bg: '#0e0b07',
      bg2: '#16110a',
      card: '#1d160d',
      line: '#362817',
      text: '#fef3c7',
      dim: '#c9a87c',
    },
  },
  {
    id: 'slate',
    name: 'Slate Midnight',
    description: 'Azul pizarra profundo estilo desk institucional',
    vars: {
      bg: '#0b1120',
      bg2: '#11192e',
      card: '#17213a',
      line: '#273659',
      text: '#e2e8f0',
      dim: '#94a3b8',
    },
  },
  {
    id: 'light',
    name: 'Light Pro',
    description: 'Modo claro profesional para entornos diurnos',
    isLight: true,
    vars: {
      bg: '#f2f4f8',
      bg2: '#ffffff',
      card: '#ffffff',
      line: '#d6dce6',
      text: '#111827',
      dim: '#4b5563',
    },
  },
];

export const ACCENT_COLORS: Array<{
  id: ThemeConfig['accent'];
  name: string;
  hex: string;
}> = [
  { id: 'gold', name: 'Oro FinDash', hex: '#d8ad3f' },
  { id: 'emerald', name: 'Esmeralda', hex: '#34d399' },
  { id: 'blue', name: 'Azul Eléctrico', hex: '#60a5fa' },
  { id: 'violet', name: 'Violeta', hex: '#a78bfa' },
  { id: 'amber', name: 'Ámbar', hex: '#f59e0b' },
];

const LIGHT_ACCENT_HEX: Record<ThemeConfig['accent'], string> = {
  gold: '#8a5a00',
  emerald: '#047857',
  blue: '#1d4ed8',
  violet: '#6d28d9',
  amber: '#b45309',
};

export const DENSITY_OPTIONS: Array<{
  id: ThemeConfig['density'];
  name: string;
  desc: string;
}> = [
  { id: 'compact', name: 'Compacta', desc: 'Mayor densidad de filas y datos' },
  { id: 'normal', name: 'Normal', desc: 'Balance estándar de lectura' },
  { id: 'spacious', name: 'Espaciosa', desc: 'Márgenes amplios y respirados' },
];

const THEME_STORAGE_KEY = 'findash:theme:v1';

interface ThemeContextValue {
  config: ThemeConfig;
  isLight: boolean;
  semanticColors: { up: string; down: string; accent: string };
  setThemeConfig: (patch: Partial<ThemeConfig>) => void;
  resetTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyThemeToDocument(cfg: ThemeConfig) {
  if (typeof document === 'undefined') return;
  const preset = THEME_PRESETS.find((p) => p.id === cfg.theme) ?? THEME_PRESETS[0];
  const accent = ACCENT_COLORS.find((a) => a.id === cfg.accent) ?? ACCENT_COLORS[0];

  const isLight = Boolean(preset.isLight);
  const accentHex = isLight ? LIGHT_ACCENT_HEX[accent.id] : accent.hex;
  const up =
    cfg.paletteMode === 'accessible'
      ? isLight
        ? '#2563eb'
        : '#3b82f6'
      : isLight
        ? '#0f766e'
        : '#4fc7bd';
  const down =
    cfg.paletteMode === 'accessible'
      ? isLight
        ? '#ea580c'
        : '#f97316'
      : isLight
        ? '#dc2626'
        : '#d9685f';

  const root = document.documentElement;
  const themeChanged = root.dataset.theme !== undefined && root.dataset.theme !== cfg.theme;
  if (themeChanged) {
    root.classList.add('theme-switching');
  }

  root.style.setProperty('--bg', preset.vars.bg);
  root.style.setProperty('--bg2', preset.vars.bg2);
  root.style.setProperty('--card', preset.vars.card);
  root.style.setProperty('--line', preset.vars.line);
  root.style.setProperty('--text', preset.vars.text);
  root.style.setProperty('--dim', preset.vars.dim);
  root.style.setProperty('--gold', accentHex);
  root.style.setProperty('--on-accent', isLight ? '#ffffff' : '#0c0f14');
  root.style.setProperty('--teal', up);
  root.style.setProperty('--red', down);
  root.style.colorScheme = isLight ? 'light' : 'dark';
  root.dataset.theme = cfg.theme;
  root.dataset.density = cfg.density;
  root.dataset.palette = cfg.paletteMode;

  if (themeChanged && typeof window !== 'undefined') {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, user, updateProfile } = useAuth();
  const [config, setConfig] = useState<ThemeConfig>(DEFAULT_THEME_CONFIG);
  const configRef = useRef<ThemeConfig>(DEFAULT_THEME_CONFIG);

  // Hidrata primero desde localStorage, luego prevalece el perfil de Supabase cuando está autenticado
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      let next: ThemeConfig = DEFAULT_THEME_CONFIG;
      if (user && profile.theme_config) {
        next = { ...DEFAULT_THEME_CONFIG, ...profile.theme_config };
      } else {
        try {
          const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
          if (raw) {
            next = { ...DEFAULT_THEME_CONFIG, ...(JSON.parse(raw) as Partial<ThemeConfig>) };
          } else if (profile.theme_config) {
            next = { ...DEFAULT_THEME_CONFIG, ...profile.theme_config };
          }
        } catch {
          next = DEFAULT_THEME_CONFIG;
        }
      }
      configRef.current = next;
      setConfig(next);
      applyThemeToDocument(next);
    });
    return () => {
      cancelled = true;
    };
  }, [user, profile.theme_config]);

  const setThemeConfig = useCallback(
    (patch: Partial<ThemeConfig>) => {
      const next: ThemeConfig = { ...configRef.current, ...patch };
      configRef.current = next;
      setConfig(next);
      applyThemeToDocument(next);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      void updateProfile({ theme_config: next });
    },
    [updateProfile]
  );

  const resetTheme = useCallback(() => {
    setThemeConfig(DEFAULT_THEME_CONFIG);
  }, [setThemeConfig]);

  const value = useMemo<ThemeContextValue>(() => {
    const preset = THEME_PRESETS.find((p) => p.id === config.theme) ?? THEME_PRESETS[0];
    const accent = ACCENT_COLORS.find((a) => a.id === config.accent) ?? ACCENT_COLORS[0];
    const isLight = Boolean(preset.isLight);
    const accentHex = isLight ? LIGHT_ACCENT_HEX[accent.id] : accent.hex;
    const up =
      config.paletteMode === 'accessible'
        ? isLight
          ? '#2563eb'
          : '#3b82f6'
        : isLight
          ? '#0f766e'
          : '#4fc7bd';
    const down =
      config.paletteMode === 'accessible'
        ? isLight
          ? '#ea580c'
          : '#f97316'
        : isLight
          ? '#dc2626'
          : '#d9685f';

    return {
      config,
      isLight,
      semanticColors: { up, down, accent: accentHex },
      setThemeConfig,
      resetTheme,
    };
  }, [config, setThemeConfig, resetTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme debe utilizarse dentro de <ThemeProvider>');
  }
  return ctx;
}
