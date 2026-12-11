'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { DealTag } from '@/lib/newsEdition';
import {
  EditorialNewsItem,
  formatRelativeTime,
  getDealBadgeClasses,
} from '@/components/dashboard/news/types';

interface BigMovesStripProps {
  items: EditorialNewsItem[];
  nowMs: number | null;
  onOpenSupplement?: () => void;
  fullMode?: boolean;
}

type DealFilter = 'ALL' | DealTag;

const DEAL_FILTERS: Array<{ key: DealFilter; label: string }> = [
  { key: 'ALL', label: 'Todos' },
  { key: 'COMPRA', label: 'Compra' },
  { key: 'VENTA', label: 'Venta' },
  { key: 'M&A', label: 'M&A' },
  { key: 'BANCO CENTRAL', label: 'Banco Central' },
  { key: 'FLUJO ETF', label: 'Flujo ETF' },
  { key: 'RECOMPRA', label: 'Recompra' },
];

function MoveCard({
  item,
  nowMs,
  cardClass,
}: {
  item: EditorialNewsItem;
  nowMs: number | null;
  cardClass: string;
}) {
  const badgeText = item.dealTag ?? 'MERCADO';
  return (
    <a
      href={item.link}
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex flex-col justify-between gap-2.5 transition-colors hover:bg-bg2/60 ${cardClass}`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
          <span
            className={`inline-flex items-center px-1.5 py-0.5 text-[9.5px] font-mono font-semibold uppercase tracking-[0.06em] border ${getDealBadgeClasses(
              item.dealTag
            )}`}
          >
            {badgeText}
          </span>
          {item.dealAmount && (
            <span className="text-[11px] font-mono font-bold tabular-nums text-gold">
              {item.dealAmount}
            </span>
          )}
        </div>
        <h4 className="font-editorial text-[15px] leading-[1.28] font-semibold text-text group-hover:underline decoration-1 underline-offset-4 line-clamp-3">
          {item.title}
        </h4>
      </div>

      <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono text-dim pt-1">
        <span className="truncate">
          {item.source} · {formatRelativeTime(item.pubDate, nowMs)}
        </span>
        <ArrowUpRight
          size={12}
          className="flex-shrink-0 text-gold opacity-80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
        />
      </div>
    </a>
  );
}

export const BigMovesStrip = ({
  items,
  nowMs,
  onOpenSupplement,
  fullMode = false,
}: BigMovesStripProps) => {
  const [filter, setFilter] = useState<DealFilter>('ALL');

  const filtered = useMemo(() => {
    const base =
      filter === 'ALL' ? items : items.filter((item) => item.dealTag === filter);
    return base;
  }, [items, filter]);

  if (items.length === 0) return null;

  const stripItems = fullMode ? filtered : filtered.slice(0, 4);

  return (
    <section
      aria-label="Grandes Movimientos: Bancos, Fondos y M&A"
      className="my-5 border-t-2 border-gold border-b border-line bg-bg2/40"
    >
      {/* Encabezado del suplemento */}
      <div className="px-3.5 sm:px-4 py-2.5 border-b border-line flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 bg-gold flex-shrink-0" aria-hidden="true" />
          <h3 className="font-editorial text-[13px] sm:text-[14px] font-bold uppercase tracking-[0.12em] text-text truncate">
            GRANDES MOVIMIENTOS · BANCOS, FONDOS &amp; M&amp;A
          </h3>
        </div>

        {onOpenSupplement && !fullMode && (
          <button
            type="button"
            onClick={onOpenSupplement}
            className="min-h-[40px] sm:min-h-0 px-2 py-1 text-[11px] font-mono text-gold hover:underline cursor-pointer whitespace-nowrap"
          >
            Ver suplemento →
          </button>
        )}
      </div>

      {/* Filtros operativos solo en vista completa */}
      {fullMode && (
        <div className="px-3.5 sm:px-4 py-2.5 border-b border-line flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
          {DEAL_FILTERS.map((df) => {
            const active = filter === df.key;
            return (
              <button
                key={df.key}
                type="button"
                onClick={() => setFilter(df.key)}
                className={`min-h-[40px] sm:min-h-[30px] px-2.5 py-1 text-[10.5px] font-mono uppercase tracking-[0.06em] border whitespace-nowrap flex-shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'border-gold bg-gold/15 text-gold font-semibold'
                    : 'border-line bg-card/60 text-dim hover:text-text'
                }`}
              >
                {df.label}
              </button>
            );
          })}
        </div>
      )}

      {stripItems.length === 0 ? (
        <div className="p-5 text-center text-[12px] font-mono text-dim">
          No hay movimientos registrados bajo este filtro en la edición actual.
        </div>
      ) : fullMode ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px bg-line/40">
          {stripItems.map((item) => (
            <MoveCard
              key={`move-full-${item.link}`}
              item={item}
              nowMs={nowMs}
              cardClass="bg-bg p-4"
            />
          ))}
        </div>
      ) : (
        <>
          {/* Mobile (< md): carrusel horizontal con snap sin desbordar viewport */}
          <div className="flex md:hidden overflow-x-auto snap-x snap-mandatory gap-3 p-3 no-scrollbar max-w-full">
            {stripItems.map((item) => (
              <MoveCard
                key={`move-mob-${item.link}`}
                item={item}
                nowMs={nowMs}
                cardClass="w-[272px] flex-shrink-0 snap-start border border-line bg-card/70 p-3.5"
              />
            ))}
          </div>

          {/* Desktop (>= md): 4 columnas separadas por filetes */}
          <div className="hidden md:grid md:grid-cols-4 md:divide-x md:divide-line">
            {stripItems.map((item) => (
              <MoveCard
                key={`move-desk-${item.link}`}
                item={item}
                nowMs={nowMs}
                cardClass="p-4"
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};
