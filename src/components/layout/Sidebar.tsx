'use client';
import React, { useState } from 'react';
import {
  LayoutDashboard,
  Coins,
  TrendingUp,
  Globe,
  Newspaper,
  BarChart3,
  Briefcase,
  Landmark,
  GraduationCap,
  Sparkles,
  User,
  LogIn,
  LayoutGrid,
} from 'lucide-react';
import { MarketStatusWidget } from '@/components/layout/MarketStatusWidget';
import { UpdatesModal } from '@/components/common/UpdatesModal';
import { AuthModal } from '@/components/auth/AuthModal';
import { useAuth } from '@/context/AuthContext';

const navItems = [
  { name: 'Dashboard', icon: LayoutDashboard, target: 'dashboard' },
  { name: 'Cripto', icon: Coins, target: 'cripto' },
  { name: 'Bolsa', icon: TrendingUp, target: 'bolsa' },
  { name: 'Heatmaps', icon: LayoutGrid, target: 'heatmaps' },
  { name: 'Arg / CEDEARs', mobileName: 'Arg/CED', icon: Landmark, target: 'cedears' },
  { name: 'Países', icon: Globe, target: 'paises' },
  { name: 'Mi Cartera', icon: Briefcase, target: 'cartera' },
  { name: 'Noticias', icon: Newspaper, target: 'noticias' },
  { name: 'Multigráficos', icon: BarChart3, target: 'multi' },
  { name: 'Aprender', icon: GraduationCap, target: 'aprender' },
  { name: 'Perfil', icon: User, target: 'perfil' },
];

export const Sidebar = ({ activeView, setActiveView }: { activeView: string, setActiveView: (v: string) => void }) => {
  const [showUpdates, setShowUpdates] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const { profile, isGuest } = useAuth();

  return (
    <>
      <aside className="hidden md:flex w-[var(--sidebar-w)] flex-shrink-0 bg-bg2 border-r border-line p-[18px_10px] sticky top-9 h-[calc(100dvh-36px)] overflow-y-auto flex-col z-20">
        <div className="font-display font-semibold text-[18px] p-[4px_10px_18px] tracking-tight flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className="hover:text-gold transition-colors cursor-pointer text-left"
          >
            <span className="text-gold">◆</span> FinDash
          </button>
          <button
            onClick={() => setShowUpdates(true)}
            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gold/15 text-gold border border-gold/30 hover:bg-gold hover:text-bg transition-colors"
            title="Ver últimas novedades de la plataforma"
          >
            v1.9.3
          </button>
        </div>
        <nav className="flex flex-col gap-0.5">
          {navItems.map((item) => (
            <button
              key={item.target}
              onClick={() => setActiveView(item.target)}
              className={`group flex items-center gap-2.5 w-full text-left text-[13px] p-[10px] rounded-[5px] transition-colors ${
                activeView === item.target
                  ? 'bg-card text-text shadow-[inset_2px_0_0_var(--gold)]'
                  : 'text-dim hover:bg-card hover:text-text'
              }`}
            >
              <item.icon size={16} className={activeView === item.target ? 'text-gold' : ''} />
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        {/* Botón Novedades & Changelog */}
        <button
          onClick={() => setShowUpdates(true)}
          className="flex items-center justify-between w-full px-2.5 py-2 my-2 rounded-lg bg-card/60 hover:bg-card border border-line hover:border-gold/50 text-[11.5px] text-dim hover:text-text transition-all group shadow-sm"
          title="Ver qué hay de nuevo en FinDash"
        >
          <span className="flex items-center gap-1.5 font-medium">
            <Sparkles size={13} className="text-gold group-hover:scale-110 transition-transform" />
            <span>Novedades</span>
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-teal animate-pulse" />
        </button>

        {/* Bloque de Usuario / Perfil / Login */}
        <div className="mb-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveView('perfil')}
            className={`flex-1 min-w-0 flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
              activeView === 'perfil'
                ? 'bg-card border-gold/60 text-text'
                : 'bg-card/40 border-line text-dim hover:text-text hover:border-gold/40'
            }`}
            title="Configurar perfil, moneda base y temas"
          >
            <div className="w-6 h-6 rounded-full bg-gold/15 border border-gold/30 text-gold flex items-center justify-center text-[10px] font-mono font-bold flex-shrink-0">
              {(profile.display_name || 'FD').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-text truncate">
                {profile.display_name || 'Invitado'}
              </div>
              <div className="text-[9.5px] font-mono text-dim truncate">
                {isGuest ? 'Modo invitado' : `@${profile.username || 'usuario'}`}
              </div>
            </div>
          </button>

          {isGuest && (
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="p-2 rounded-lg bg-gold/15 hover:bg-gold text-gold hover:text-bg border border-gold/30 transition-colors cursor-pointer flex-shrink-0"
              title="Iniciar sesión o crear cuenta"
              aria-label="Iniciar sesión"
            >
              <LogIn size={13} />
            </button>
          )}
        </div>

        <MarketStatusWidget />
      </aside>

      <UpdatesModal isOpen={showUpdates} onClose={() => setShowUpdates(false)} />
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />

      <nav
        aria-label="Navegación principal"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-bg2/95 backdrop-blur border-t border-line safe-bottom"
      >
        <div className="flex overflow-x-auto no-scrollbar">
          {navItems.map((item) => (
            <button
              key={item.target}
              onClick={() => setActiveView(item.target)}
              aria-label={item.name}
              aria-current={activeView === item.target ? 'page' : undefined}
              className={`flex-1 min-w-[60px] flex flex-col items-center justify-center gap-1 min-h-[52px] px-1 py-1.5 transition-colors ${
                activeView === item.target ? 'text-gold' : 'text-dim active:text-text'
              }`}
            >
              <item.icon size={16} />
              <span className="text-[8.5px] leading-tight truncate w-full text-center">
                {'mobileName' in item && item.mobileName ? item.mobileName : item.name}
              </span>
            </button>
          ))}
        </div>
      </nav>
    </>
  );
};
