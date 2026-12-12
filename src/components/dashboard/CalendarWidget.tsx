'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock, GripHorizontal, RefreshCw, Sparkles, TrendingUp } from 'lucide-react';
import { AssetLogo } from '@/components/common/AssetLogo';
import { useCalendarEvents } from '@/hooks/useCalendarEvents';
import type { CalendarEvent } from '@/lib/calendar';

interface CalendarWidgetProps {
  onSelectTicker?: (symbol: string, name: string) => void;
}

type TypeFilter = 'all' | 'earnings' | 'macro';
type RangeFilter = 'all' | 'today' | 'week';

function formatCountdown(daysUntil: number): { label: string; highlight: boolean } {
  if (daysUntil <= 0) return { label: 'Hoy', highlight: true };
  if (daysUntil === 1) return { label: 'Mañana', highlight: true };
  return { label: `En ${daysUntil}d`, highlight: false };
}

function formatShortDate(dateIso: string): string {
  const ts = Date.parse(`${dateIso}T12:00:00Z`);
  if (!Number.isFinite(ts)) return dateIso;
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: 'short',
      timeZone: 'UTC',
    })
      .format(new Date(ts))
      .replace('.', '');
  } catch {
    return dateIso;
  }
}

export const CalendarWidget = ({ onSelectTicker }: CalendarWidgetProps) => {
  const { events, updatedAt, sources, loading, error, refresh } = useCalendarEvents(21);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [rangeFilter, setRangeFilter] = useState<RangeFilter>('all');
  const [nowTick, setNowTick] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setNowTick(Date.now());
    });
    const timer = setInterval(() => setNowTick(Date.now()), 60_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const updatedLabel = useMemo(() => {
    if (!updatedAt || nowTick === null) return 'En vivo';
    const parsed = Date.parse(updatedAt);
    if (!Number.isFinite(parsed)) return 'En vivo';
    const mins = Math.max(0, Math.floor((nowTick - parsed) / 60_000));
    return mins < 1 ? 'Recién' : `Hace ${mins}m`;
  }, [updatedAt, nowTick]);

  const counts = useMemo(() => {
    return {
      all: events.length,
      earnings: events.filter((e) => e.type === 'earnings').length,
      macro: events.filter((e) => e.type === 'macro' || e.type === 'launch').length,
    };
  }, [events]);

  const filtered = useMemo(() => {
    return events.filter((ev) => {
      if (typeFilter === 'earnings' && ev.type !== 'earnings') return false;
      if (typeFilter === 'macro' && ev.type === 'earnings') return false;
      if (rangeFilter === 'today' && ev.daysUntil > 0) return false;
      if (rangeFilter === 'week' && ev.daysUntil > 7) return false;
      return true;
    });
  }, [events, typeFilter, rangeFilter]);

  const renderEventRow = (ev: CalendarEvent) => {
    const countdown = formatCountdown(ev.daysUntil);
    const isClickableTicker = Boolean(ev.symbol && onSelectTicker);
    const badgeStyle =
      ev.type === 'macro'
        ? 'bg-gold/15 text-gold border-gold/30'
        : ev.type === 'launch'
          ? 'bg-teal/15 text-teal border-teal/30'
          : 'bg-bg2 text-dim border-line';

    const typeLabel =
      ev.type === 'macro' ? 'MACRO' : ev.type === 'launch' ? 'LANZAMIENTO' : 'BALANCE';

    const content = (
      <div className="flex items-start justify-between gap-2.5 min-w-0">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          {ev.symbol ? (
            <AssetLogo symbol={ev.symbol} name={ev.title} type="stock" size="sm" />
          ) : (
            <div className="w-7 h-7 rounded-md bg-gold/10 border border-gold/25 flex items-center justify-center text-gold flex-shrink-0">
              {ev.type === 'macro' ? <TrendingUp size={13} /> : <Sparkles size={13} />}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              {ev.symbol && (
                <span className="font-mono font-bold text-[12px] text-text group-hover:text-gold transition-colors">
                  {ev.symbol}
                </span>
              )}
              <span
                className={`text-[9.5px] font-mono font-semibold px-1.5 py-0.2 rounded border uppercase ${badgeStyle}`}
              >
                {typeLabel}
              </span>
              {ev.importance === 'high' && (
                <span className="text-[9.5px] font-mono px-1.5 py-0.2 rounded bg-red/10 text-red border border-red/25">
                  CLAVE
                </span>
              )}
            </div>

            <p className="text-[12px] font-medium text-text leading-snug truncate mt-0.5">
              {ev.title}
            </p>

            <div className="mt-1 flex items-center gap-2 flex-wrap text-[10.5px] font-mono text-dim tabular-nums">
              <span>{formatShortDate(ev.date)}</span>
              <span>·</span>
              <span>{ev.timeLabel}</span>
              {ev.epsEstimate && (
                <>
                  <span>·</span>
                  <span className="text-text">
                    BPA Est: <b className="text-gold">{ev.epsEstimate}</b>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <span
          className={`flex-shrink-0 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border tabular-nums ${
            countdown.highlight
              ? 'bg-teal/15 text-teal border-teal/35'
              : 'bg-bg2 text-dim border-line'
          }`}
        >
          {countdown.label}
        </span>
      </div>
    );

    if (isClickableTicker && ev.symbol) {
      const sym = ev.symbol;
      return (
        <button
          key={ev.id}
          type="button"
          onClick={() => onSelectTicker?.(sym, ev.title)}
          className="w-full text-left p-2.5 rounded-[6px] bg-bg2/65 border border-line hover:border-gold/50 transition-colors cursor-pointer group"
        >
          {content}
        </button>
      );
    }

    return (
      <div key={ev.id} className="w-full p-2.5 rounded-[6px] bg-bg2/45 border border-line/80">
        {content}
      </div>
    );
  };

  return (
    <div className="bg-card border border-line rounded-[6px] p-4 flex flex-col w-full h-full overflow-hidden min-w-0">
      {/* Cabecera draggable */}
      <div className="draggable-handle flex items-center justify-between pb-2.5 border-b border-line gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal size={13} className="text-dim/60 flex-shrink-0" />
          <div className="w-7 h-7 rounded-md bg-gold/15 border border-gold/30 flex items-center justify-center text-gold flex-shrink-0">
            <CalendarDays size={14} />
          </div>
          <div className="min-w-0">
            <h3 className="text-[13.5px] font-semibold text-text truncate">
              Calendario Balances &amp; Macro
            </h3>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-dim tabular-nums">
              <Clock size={10} className="text-gold" />
              {updatedLabel}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          aria-label="Actualizar calendario"
          title="Actualizar calendario"
          className="min-h-[40px] min-w-[40px] sm:min-h-[28px] sm:min-w-[28px] flex items-center justify-center p-1.5 rounded bg-bg2 hover:bg-line border border-line text-dim hover:text-text transition-colors cursor-pointer disabled:opacity-50 flex-shrink-0"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin text-gold' : ''} />
        </button>
      </div>

      {/* Filtros rápidos */}
      <div className="flex items-center justify-between gap-2 flex-wrap py-2 border-b border-line/60">
        <div className="flex items-center gap-1 flex-wrap">
          {(
            [
              { key: 'all', label: `Todos (${counts.all})` },
              { key: 'earnings', label: `Balances (${counts.earnings})` },
              { key: 'macro', label: `Macro (${counts.macro})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setTypeFilter(tab.key)}
              className={`min-h-[40px] sm:min-h-[26px] px-2 py-0.5 rounded-[4px] text-[10.5px] font-mono border tabular-nums transition-colors cursor-pointer ${
                typeFilter === tab.key
                  ? 'bg-gold text-on-accent border-gold font-semibold'
                  : 'bg-bg2 text-dim border-line hover:text-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {(
            [
              { key: 'all', label: '21d' },
              { key: 'week', label: '7d' },
              { key: 'today', label: 'Hoy' },
            ] as const
          ).map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRangeFilter(r.key)}
              className={`min-h-[40px] sm:min-h-[26px] px-2 py-0.5 rounded-[4px] text-[10.5px] font-mono border tabular-nums transition-colors cursor-pointer ${
                rangeFilter === r.key
                  ? 'border-teal text-teal bg-teal/10 font-semibold'
                  : 'border-line text-dim bg-bg2 hover:text-text'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista scrolleable */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 mt-2 space-y-2">
        {loading ? (
          <div className="space-y-2 py-1">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-16 rounded-[6px] bg-line/35 animate-pulse" />
            ))}
          </div>
        ) : error && events.length === 0 ? (
          <div className="py-8 text-center space-y-2.5">
            <p className="text-red text-[12px] font-mono">{error}</p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded bg-bg2 border border-line text-[11.5px] font-mono text-gold hover:text-text cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-8 text-center space-y-2 text-[11.5px] font-mono text-dim">
            <p>Sin eventos programados para este filtro.</p>
            {rangeFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setRangeFilter('all')}
                className="min-h-[40px] sm:min-h-0 px-3 py-1 rounded bg-bg2 border border-line text-gold cursor-pointer"
              >
                Ver próximos 21 días
              </button>
            )}
          </div>
        ) : (
          filtered.slice(0, 18).map((ev) => renderEventRow(ev))
        )}
      </div>

      {/* Pie */}
      <div className="pt-2 mt-2 border-t border-line/70 flex items-center justify-between text-[10px] font-mono text-dim gap-2">
        <span className="truncate">
          {sources.length > 0 ? sources.join(' · ') : 'Nasdaq · Macro Dinámico'}
        </span>
        <span className="text-gold tabular-nums flex-shrink-0">{filtered.length} eventos</span>
      </div>
    </div>
  );
};
