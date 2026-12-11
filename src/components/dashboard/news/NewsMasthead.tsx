'use client';

import React, { useState } from 'react';
import { RefreshCw, Search, X } from 'lucide-react';
import {
  EDITORIAL_SECTIONS,
  EditorialSectionKey,
  formatClockTime,
  formatEditionDate,
} from '@/components/dashboard/news/types';

interface PulseSummary {
  bullPct: number;
  bearPct: number;
  label: string;
  tone: 'bull' | 'bear' | 'neutral';
}

interface NewsMastheadProps {
  activeSection: EditorialSectionKey;
  onSelectSection: (section: EditorialSectionKey) => void;
  nowMs: number | null;
  lastUpdatedAt: number | null;
  loading: boolean;
  onRefresh: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  pulse: PulseSummary;
}

export const NewsMasthead = ({
  activeSection,
  onSelectSection,
  nowMs,
  lastUpdatedAt,
  loading,
  onRefresh,
  searchQuery,
  onSearchChange,
  pulse,
}: NewsMastheadProps) => {
  const [searchOpen, setSearchOpen] = useState(false);

  const editionDateLabel = formatEditionDate(nowMs);
  const updatedClock = lastUpdatedAt ? formatClockTime(lastUpdatedAt) : null;
  const updatedStatus =
    updatedClock && updatedClock !== '--:--'
      ? `EDICIÓN DIARIA · ACTUALIZADO ${updatedClock}`
      : 'EDICIÓN DIARIA · ACTUALIZADO RECIÉN';

  const pulseClass =
    pulse.tone === 'bull'
      ? 'text-teal border-teal/35 bg-teal/10'
      : pulse.tone === 'bear'
        ? 'text-red border-red/35 bg-red/10'
        : 'text-dim border-line bg-bg2';

  return (
    <header className="mb-5">
      {/* Cabecera estilo diario con doble filete superior */}
      <div className="news-masthead-rule">
        <div className="news-masthead-rule-inner py-3 sm:py-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-3">
            {/* Columna izquierda: Plaza + Fecha + Hora actualización */}
            <div className="lg:col-span-4 flex flex-col gap-0.5 text-center lg:text-left order-2 lg:order-1">
              <span className="text-[10.5px] font-mono tracking-[0.12em] uppercase text-text/90">
                {editionDateLabel}
              </span>
              <span className="text-[10px] font-mono tracking-[0.1em] uppercase text-dim tabular-nums">
                {updatedStatus}
              </span>
            </div>

            {/* Columna central: Nombre del diario en Newsreader */}
            <div className="lg:col-span-4 text-center order-1 lg:order-2">
              <h1 className="font-editorial text-[26px] sm:text-[34px] font-bold tracking-[0.06em] leading-none text-text uppercase">
                FINDASH
              </h1>
              <p className="mt-1 text-[10px] font-mono tracking-[0.26em] uppercase text-gold font-medium">
                DIARIO FINANCIERO
              </p>
            </div>

            {/* Columna derecha: Pulso + Actualizar + Buscador */}
            <div className="lg:col-span-4 flex items-center justify-center lg:justify-end gap-2 flex-wrap order-3">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10.5px] font-mono font-semibold uppercase tracking-[0.06em] border tabular-nums ${pulseClass}`}
                title="Balance de sentimiento de los titulares visibles"
              >
                <span>PULSO:</span>
                <span>{pulse.label}</span>
              </span>

              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                aria-label="Actualizar edición"
                className="min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1 border border-line bg-bg2 hover:border-gold text-[11px] font-mono text-dim hover:text-text transition-colors disabled:opacity-50 cursor-pointer"
                title="Actualizar edición"
              >
                <RefreshCw size={12} className={loading ? 'animate-spin text-gold' : ''} />
                <span className="hidden sm:inline">Actualizar</span>
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-label="Buscar titulares"
                aria-expanded={searchOpen || Boolean(searchQuery)}
                className={`min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1 border text-[11px] font-mono transition-colors cursor-pointer ${
                  searchOpen || searchQuery
                    ? 'border-gold text-gold bg-gold/10'
                    : 'border-line bg-bg2 text-dim hover:text-text hover:border-gold'
                }`}
              >
                <Search size={12} />
                <span className="hidden sm:inline">Buscar</span>
              </button>
            </div>
          </div>

          {(searchOpen || searchQuery) && (
            <div className="mt-3 pt-3 border-t border-line/70 flex items-center gap-2 max-w-xl mx-auto">
              <div className="relative flex-1">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-dim pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  aria-label="Buscar titulares"
                  placeholder="Filtrar por titular, medio o empresa (ej. Powell, BCRA, Nvidia)..."
                  className="w-full min-h-[40px] sm:min-h-[34px] pl-9 pr-9 py-1.5 bg-bg border border-line text-[16px] sm:text-[12px] font-mono text-text placeholder:text-dim/70 focus:outline-none focus:border-gold"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center text-dim hover:text-text cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Barra de secciones editoriales */}
      <nav
        aria-label="Secciones del diario"
        className="border-b border-line flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar max-w-full"
      >
        {EDITORIAL_SECTIONS.map((sec) => {
          const isActive = activeSection === sec.key;
          return (
            <button
              key={sec.key}
              type="button"
              onClick={() => onSelectSection(sec.key)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[42px] min-w-[44px] sm:min-h-[38px] sm:min-w-0 px-3 py-2 text-[11px] font-mono tracking-[0.11em] uppercase whitespace-nowrap flex-shrink-0 border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? 'border-gold text-text font-semibold'
                  : 'border-transparent text-dim hover:text-text hover:border-line'
              }`}
            >
              {sec.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
