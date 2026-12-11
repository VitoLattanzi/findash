'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  User,
  Save,
  LogIn,
  LogOut,
  CheckCircle2,
  Shield,
  Sliders,
  Sparkles,
  Palette,
  RotateCcw,
} from 'lucide-react';
import { BaseCurrency, useAuth } from '@/context/AuthContext';
import {
  ACCENT_COLORS,
  DENSITY_OPTIONS,
  THEME_PRESETS,
  useTheme,
} from '@/context/ThemeContext';
import { AuthModal } from '@/components/auth/AuthModal';
import { CHANGE_TIMEFRAMES, ChangeTimeframe } from '@/lib/timeframe';

const CURRENCY_OPTIONS: Array<{ value: BaseCurrency; label: string }> = [
  { value: 'USD', label: 'Dólar Estadounidense (USD)' },
  { value: 'ARS_MEP', label: 'Pesos / Dólar MEP' },
  { value: 'ARS_CCL', label: 'Pesos / Dólar CCL' },
  { value: 'ARS_BLUE', label: 'Pesos / Dólar Blue' },
];

const VIEW_OPTIONS = [
  { value: 'dashboard', label: 'Dashboard' },
  { value: 'cripto', label: 'Cripto' },
  { value: 'bolsa', label: 'Bolsa & Materias Primas' },
  { value: 'heatmaps', label: 'Heatmaps D3 por Sector' },
  { value: 'cedears', label: 'Arg / CEDEARs' },
  { value: 'paises', label: 'Países' },
  { value: 'cartera', label: 'Mi Cartera' },
  { value: 'noticias', label: 'Noticias' },
  { value: 'multi', label: 'Multigráficos' },
  { value: 'aprender', label: 'Aprender (Academy)' },
];

function isValidAvatarUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/');
}

export const ProfileView: React.FC = () => {
  const { user, profile, isGuest, isConfigured, signOut, updateProfile, updatePreferences } = useAuth();
  const { config: themeConfig, setThemeConfig, resetTheme } = useTheme();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [displayName, setDisplayName] = useState(profile.display_name ?? '');
  const [username, setUsername] = useState(profile.username ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '');
  const [avatarError, setAvatarError] = useState(false);
  const [baseCurrency, setBaseCurrency] = useState<BaseCurrency>(profile.preferences.base_currency);
  const [defaultView, setDefaultView] = useState(profile.preferences.default_view);
  const [defaultTimeframe, setDefaultTimeframe] = useState<ChangeTimeframe>(
    profile.preferences.default_timeframe
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setDisplayName(profile.display_name ?? '');
      setUsername(profile.username ?? '');
      setAvatarUrl(profile.avatar_url ?? '');
      setAvatarError(false);
      setBaseCurrency(profile.preferences.base_currency);
      setDefaultView(profile.preferences.default_view);
      setDefaultTimeframe(profile.preferences.default_timeframe);
    });
    return () => {
      cancelled = true;
    };
  }, [profile]);

  const initials = (displayName || 'FD')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const cleanUsername = username.trim().replace(/^@/, '').toLowerCase();
    const res1 = await updateProfile({
      display_name: displayName.trim() || 'Inversor FinDash',
      username: cleanUsername || null,
      avatar_url: avatarUrl.trim() || null,
    });

    if (res1.error) {
      setSaving(false);
      setFeedback({ type: 'err', msg: res1.error });
      return;
    }

    const res2 = await updatePreferences({
      base_currency: baseCurrency,
      default_view: defaultView,
      default_timeframe: defaultTimeframe,
    });

    setSaving(false);
    if (res2.error) {
      setFeedback({ type: 'err', msg: res2.error });
    } else {
      setFeedback({
        type: 'ok',
        msg: isGuest
          ? 'Preferencias guardadas en modo invitado local.'
          : 'Perfil y preferencias sincronizados en Supabase.',
      });
    }
  };

  return (
    <section className="space-y-5 max-w-4xl">
      <div className="bg-card border border-line rounded-[6px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {isValidAvatarUrl(avatarUrl) && !avatarError ? (
            <Image
              src={avatarUrl.trim()}
              alt={displayName || 'Avatar'}
              width={48}
              height={48}
              unoptimized
              onError={() => setAvatarError(true)}
              className="w-12 h-12 flex-shrink-0 rounded-full object-cover border border-gold/40 bg-bg2"
            />
          ) : (
            <div className="w-12 h-12 flex-shrink-0 rounded-full bg-gold/15 border border-gold/40 text-gold flex items-center justify-center font-display font-semibold text-[18px]">
              {initials || <User size={20} />}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[20px] font-display font-semibold text-text">
                {displayName || 'Mi Perfil'}
              </h2>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                  isGuest
                    ? 'bg-bg2 border-line text-dim'
                    : 'bg-teal/15 border-teal/30 text-teal'
                }`}
              >
                {isGuest ? 'Modo Invitado Local' : 'Cuenta Sincronizada'}
              </span>
            </div>
            <p className="text-[12px] text-dim mt-0.5">
              {user?.email ||
                (isConfigured
                  ? 'Iniciá sesión para sincronizar tus módulos, cartera y temas entre dispositivos.'
                  : 'Trabajando localmente con localStorage (configurá Supabase para sincronización cloud).')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isGuest ? (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-gold hover:bg-gold/90 text-on-accent font-semibold text-[12.5px] transition-colors cursor-pointer"
            >
              <LogIn size={14} />
              <span>Iniciar sesión / Registro</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-bg2 hover:bg-red/15 border border-line hover:border-red/40 text-dim hover:text-red text-[12.5px] font-mono transition-colors cursor-pointer"
            >
              <LogOut size={14} />
              <span>Cerrar sesión</span>
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Datos de Identidad */}
        <div className="bg-card border border-line rounded-[6px] p-5 space-y-4">
          <div className="flex items-center gap-2 pb-2.5 border-b border-line">
            <Shield size={16} className="text-gold" />
            <h3 className="text-[14px] font-semibold text-text">Identidad del Inversor</h3>
          </div>

          <div>
            <label className="text-[11px] font-mono text-dim block mb-1">Nombre visible</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ej: Vito Lattanzi"
              className="w-full bg-bg2 border border-line rounded-[5px] px-3 py-2 text-[16px] sm:text-[13px] text-text focus:outline-none focus:border-gold"
            />
          </div>

          <div>
            <label className="text-[11px] font-mono text-dim block mb-1">
              Nombre de usuario (@username único)
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ej: vitolattanzi"
              className="w-full bg-bg2 border border-line rounded-[5px] px-3 py-2 text-[16px] sm:text-[13px] font-mono text-text focus:outline-none focus:border-gold"
            />
          </div>

          <div>
            <label className="text-[11px] font-mono text-dim block mb-1">
              URL de Avatar (opcional)
            </label>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => {
                setAvatarUrl(e.target.value);
                setAvatarError(false);
              }}
              placeholder="https://..."
              className="w-full bg-bg2 border border-line rounded-[5px] px-3 py-2 text-[16px] sm:text-[13px] text-text focus:outline-none focus:border-gold"
            />
          </div>
        </div>

        {/* Preferencias Operativas */}
        <div className="bg-card border border-line rounded-[6px] p-5 space-y-4">
          <div className="flex items-center gap-2 pb-2.5 border-b border-line">
            <Sliders size={16} className="text-teal" />
            <h3 className="text-[14px] font-semibold text-text">Preferencias de Terminal</h3>
          </div>

          <div>
            <label className="text-[11px] font-mono text-dim block mb-1">
              Moneda Base de Referencia
            </label>
            <select
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value as BaseCurrency)}
              className="w-full bg-bg2 border border-line rounded-[5px] px-3 py-2 text-[16px] sm:text-[13px] text-text focus:outline-none focus:border-gold"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-mono text-dim block mb-1">Vista Inicial</label>
            <select
              value={defaultView}
              onChange={(e) => setDefaultView(e.target.value)}
              className="w-full bg-bg2 border border-line rounded-[5px] px-3 py-2 text-[16px] sm:text-[13px] text-text focus:outline-none focus:border-gold"
            >
              {VIEW_OPTIONS.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-mono text-dim block mb-1">
              Temporalidad por Defecto
            </label>
            <select
              value={defaultTimeframe}
              onChange={(e) => setDefaultTimeframe(e.target.value as ChangeTimeframe)}
              className="w-full bg-bg2 border border-line rounded-[5px] px-3 py-2 text-[16px] sm:text-[13px] text-text focus:outline-none focus:border-gold"
            >
              {CHANGE_TIMEFRAMES.map((tf) => (
                <option key={tf.key} value={tf.key}>
                  {tf.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-line rounded-[6px] p-4">
          <div className="flex items-center gap-2 text-[12px]">
            {feedback ? (
              <span
                className={`inline-flex items-center gap-1.5 ${
                  feedback.type === 'ok' ? 'text-teal' : 'text-red'
                }`}
              >
                <CheckCircle2 size={14} />
                <span>{feedback.msg}</span>
              </span>
            ) : (
              <span className="text-dim inline-flex items-center gap-1.5">
                <Sparkles size={13} className="text-gold" />
                <span>
                  Tus cambios se aplican al instante y migran a tu cuenta al iniciar sesión.
                </span>
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 px-4 py-2 rounded-lg bg-gold hover:bg-gold/90 text-on-accent font-semibold text-[12.5px] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Save size={14} />
            <span>{saving ? 'Guardando...' : 'Guardar preferencias'}</span>
          </button>
        </div>
      </form>

      {/* Motor de Estilos Visuales: 5 Temas, Acentos, Densidad y Accesibilidad */}
      <div className="bg-card border border-line rounded-[6px] p-5 space-y-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-line flex-wrap">
          <div className="flex items-center gap-2">
            <Palette size={17} className="text-gold" />
            <div>
              <h3 className="text-[15px] font-semibold text-text">Estilos Visuales &amp; Apariencia</h3>
              <p className="text-[11.5px] text-dim">
                Personalizá tema base, color de acento, densidad y paleta accesible para daltonismo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetTheme}
            className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-2.5 py-1 rounded-[5px] bg-bg2 hover:bg-card border border-line text-[11px] font-mono text-dim hover:text-gold transition-colors cursor-pointer"
          >
            <RotateCcw size={12} />
            <span>Tema por defecto</span>
          </button>
        </div>

        {/* 5 Temas Base */}
        <div>
          <label className="text-[11px] font-mono uppercase tracking-wider text-dim block mb-2">
            Tema Base (5 modos)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {THEME_PRESETS.map((preset) => {
              const active = themeConfig.theme === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setThemeConfig({ theme: preset.id })}
                  className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-gold ring-1 ring-gold/40 bg-bg2'
                      : 'border-line bg-bg2/60 hover:border-dim'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <span
                      className="w-4 h-4 rounded border border-text/25"
                      style={{ backgroundColor: preset.vars.bg }}
                    />
                    <span
                      className="w-4 h-4 rounded border border-text/25"
                      style={{ backgroundColor: preset.vars.card }}
                    />
                    <span
                      className="w-4 h-4 rounded border border-text/25"
                      style={{ backgroundColor: preset.vars.text }}
                    />
                  </div>
                  <div className="text-[12px] font-semibold text-text">{preset.name}</div>
                  <div className="text-[10.5px] text-dim leading-snug mt-0.5">{preset.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {/* Color de Acento */}
          <div>
            <label className="text-[11px] font-mono uppercase tracking-wider text-dim block mb-2">
              Color de Acento
            </label>
            <div className="flex flex-wrap gap-2">
              {ACCENT_COLORS.map((acc) => {
                const active = themeConfig.accent === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setThemeConfig({ accent: acc.id })}
                    className={`inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-[5px] border text-[11.5px] font-mono transition-colors cursor-pointer ${
                      active
                        ? 'border-gold bg-bg2 text-text font-semibold'
                        : 'border-line bg-bg2/60 text-dim hover:text-text'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: acc.hex }} />
                    <span>{acc.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Densidad */}
          <div>
            <label className="text-[11px] font-mono uppercase tracking-wider text-dim block mb-2">
              Densidad de Interfaz
            </label>
            <div className="flex flex-wrap gap-2">
              {DENSITY_OPTIONS.map((den) => {
                const active = themeConfig.density === den.id;
                return (
                  <button
                    key={den.id}
                    type="button"
                    title={den.desc}
                    onClick={() => setThemeConfig({ density: den.id })}
                    className={`min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-[5px] border text-[11.5px] font-mono transition-colors cursor-pointer ${
                      active
                        ? 'border-gold bg-gold text-on-accent font-semibold'
                        : 'border-line bg-bg2/60 text-dim hover:text-text'
                    }`}
                  >
                    {den.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paleta Semántica (Accesible Daltonismo) */}
          <div>
            <label className="text-[11px] font-mono uppercase tracking-wider text-dim block mb-2">
              Paleta de Variación (%)
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setThemeConfig({ paletteMode: 'standard' })}
                className={`flex-1 min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-[5px] border text-[11.5px] font-mono transition-colors cursor-pointer ${
                  themeConfig.paletteMode === 'standard'
                    ? 'border-gold bg-bg2 text-text font-semibold'
                    : 'border-line bg-bg2/60 text-dim hover:text-text'
                }`}
              >
                Verde / Rojo
              </button>
              <button
                type="button"
                onClick={() => setThemeConfig({ paletteMode: 'accessible' })}
                className={`flex-1 min-h-[40px] sm:min-h-0 px-2.5 py-1.5 rounded-[5px] border text-[11.5px] font-mono transition-colors cursor-pointer ${
                  themeConfig.paletteMode === 'accessible'
                    ? 'border-gold bg-bg2 text-text font-semibold'
                    : 'border-line bg-bg2/60 text-dim hover:text-text'
                }`}
              >
                Azul / Naranja
              </button>
            </div>
          </div>
        </div>
      </div>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </section>
  );
};
