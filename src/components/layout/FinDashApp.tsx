'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DashboardView } from '@/components/dashboard/DashboardView';
import { CryptoView } from '@/components/dashboard/CryptoView';
import { BolsaView } from '@/components/dashboard/BolsaView';
import { CountryView } from '@/components/dashboard/CountryView';
import { MultiChartView } from '@/components/dashboard/MultiChartView';
import { NewsFeed } from '@/components/dashboard/NewsFeed';
import { ArgentinaView } from '@/components/dashboard/ArgentinaView';
import { AcademyView } from '@/components/dashboard/AcademyView';
import { PortfolioView } from '@/components/dashboard/PortfolioView';
import { HeatmapsView } from '@/components/dashboard/HeatmapsView';
import { ProfileView } from '@/components/dashboard/ProfileView';
import { DetailPanel } from '@/components/dashboard/DetailPanel';
import { GlobalSearchModal } from '@/components/common/GlobalSearchModal';
import { Ticker } from '@/components/layout/Ticker';
import { Sidebar } from '@/components/layout/Sidebar';
import { useAuth } from '@/context/AuthContext';
import { Asset } from '@/types';

const VIEW_ORDER = ['dashboard', 'cripto', 'bolsa', 'cedears', 'paises', 'cartera', 'noticias', 'multi', 'aprender', 'perfil'];

export interface FinDashAppProps {
  initialView?: string;
}

export const FinDashApp: React.FC<FinDashAppProps> = ({ initialView = 'dashboard' }) => {
  const { profile, loading: authLoading } = useAuth();
  const [activeView, setActiveView] = useState(initialView);
  const appliedDefaultViewRef = useRef(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

  // Si el usuario entra a "/" y tiene configurada otra vista de inicio, aplicarla una sola vez
  useEffect(() => {
    if (appliedDefaultViewRef.current || authLoading) return;
    appliedDefaultViewRef.current = true;
    const prefView = profile.preferences.default_view;
    if (initialView === 'dashboard' && prefView && prefView !== 'dashboard' && VIEW_ORDER.includes(prefView)) {
      queueMicrotask(() => setActiveView(prefView));
    }
  }, [authLoading, initialView, profile.preferences.default_view]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen(true);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        setSearchModalOpen(true);
        return;
      }

      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= VIEW_ORDER.length) setActiveView(VIEW_ORDER[n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView onNavigateView={setActiveView} />;
      case 'cripto':
        return <CryptoView />;
      case 'bolsa':
        return <BolsaView />;
      case 'heatmaps':
        return <HeatmapsView />;
      case 'cedears':
        return <ArgentinaView />;
      case 'paises':
        return <CountryView />;
      case 'cartera':
        return <PortfolioView />;
      case 'multi':
        return <MultiChartView />;
      case 'noticias':
        return <NewsFeed />;
      case 'aprender':
        return <AcademyView />;
      case 'perfil':
        return <ProfileView />;
      default:
        return <DashboardView onNavigateView={setActiveView} />;
    }
  };

  return (
    <>
      <Ticker onOpenSearch={() => setSearchModalOpen(true)} />
      <div className="flex min-h-[calc(100svh-36px)]">
        <Sidebar activeView={activeView} setActiveView={setActiveView} />
        <main
          key={activeView}
          className="relative z-0 flex-1 min-w-0 p-4 pb-24 sm:p-[26px_28px] sm:pb-24 md:pb-[26px] view-enter flex flex-col"
        >
          <div className="flex-1">{renderView()}</div>

          {/* Footer Disclaimer Financiero */}
          <footer className="mt-8 pt-4 border-t border-line/60 text-[11px] text-dim flex flex-col sm:flex-row items-center justify-between gap-2">
            <p>
              Datos con fines informativos y educativos; pueden presentar demoras. No constituye asesoramiento financiero.
            </p>
            <span className="font-mono text-[10px] text-dim/80">
              FinDash v1.9.4 · Wall St · Cripto · BYMA
            </span>
          </footer>
        </main>
      </div>

      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        onSelectAsset={(asset) => setSelectedAsset(asset)}
      />

      <DetailPanel
        asset={selectedAsset}
        isOpen={!!selectedAsset}
        onClose={() => setSelectedAsset(null)}
      />
    </>
  );
};
