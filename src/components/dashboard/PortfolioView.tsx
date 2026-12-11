'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Plus,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  X,
  PieChart,
  History,
  DollarSign,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { usePersonalization } from '@/context/PersonalizationContext';
import { AssetLogo } from '@/components/common/AssetLogo';
import { PriceCell, ChangeCell } from '@/components/common/PriceCell';
import { Sparkline } from '@/components/common/Sparkline';
import { useQuotes } from '@/hooks/useQuotes';
import { fmtPrice, fmtQty } from '@/lib/format';
import {
  PortfolioAssetType,
  PortfolioCurrency,
  PortfolioStoreState,
  computePortfolioSummary,
  loadPortfolioState,
  recordPortfolioTransaction,
  removePortfolioHolding,
  resolveQuoteTickerForHolding,
} from '@/lib/portfolio';
import type { ArIndicatorsResponse } from '@/app/api/ar-indicators/route';
import type { Asset } from '@/types';
import { DetailPanel } from '@/components/dashboard/DetailPanel';

const CURRENCY_LABELS: Record<PortfolioCurrency, { label: string; prefix: string }> = {
  USD: { label: 'USD', prefix: 'US$ ' },
  ARS_MEP: { label: 'ARS (MEP)', prefix: '$ ' },
  ARS_CCL: { label: 'ARS (CCL)', prefix: '$ ' },
};

const ASSET_TYPE_OPTIONS: Array<{ value: PortfolioAssetType; label: string }> = [
  { value: 'stock', label: 'Acción (Wall St)' },
  { value: 'cedear', label: 'CEDEAR (BYMA)' },
  { value: 'crypto', label: 'Criptomoneda' },
  { value: 'etf', label: 'ETF' },
  { value: 'bond', label: 'Bono' },
];

const SLICE_COLORS = ['#d8ad3f', '#4fc7bd', '#3b82f6', '#8b5cf6', '#f97316'];

const INITIAL_PORTFOLIO_STATE: PortfolioStoreState = {
  portfolio: {
    id: 'local-default',
    name: 'Mi Cartera Principal',
    base_currency: 'USD',
    is_default: true,
  },
  holdings: [],
  transactions: [],
};

export const PortfolioView: React.FC = () => {
  const { user, profile } = useAuth();
  const { maskMoney } = usePersonalization();

  const [store, setStore] = useState<PortfolioStoreState>(INITIAL_PORTFOLIO_STATE);
  const [displayCurrency, setDisplayCurrency] = useState<PortfolioCurrency>('USD');
  const [mepRate, setMepRate] = useState<number | null>(null);
  const [cclRate, setCclRate] = useState<number | null>(null);
  const [loadingStore, setLoadingStore] = useState(true);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

  // Modal de operación / alta rápida
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txSide, setTxSide] = useState<'buy' | 'sell'>('buy');
  const [txAssetType, setTxAssetType] = useState<PortfolioAssetType>('stock');
  const [txSymbol, setTxSymbol] = useState('');
  const [txQty, setTxQty] = useState('');
  const [txPrice, setTxPrice] = useState('');
  const [txFee, setTxFee] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!txModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTxModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [txModalOpen]);

  // Sincroniza moneda inicial con perfil
  useEffect(() => {
    const pref = profile.preferences.base_currency;
    if (pref === 'ARS_MEP' || pref === 'ARS_CCL') {
      queueMicrotask(() => setDisplayCurrency(pref));
    }
  }, [profile.preferences.base_currency]);

  // Carga cartera desde Supabase o localStorage
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(async () => {
      if (cancelled) return;
      setLoadingStore(true);
      const next = await loadPortfolioState(user?.id ?? null);
      if (!cancelled) {
        setStore(next);
        setLoadingStore(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Carga dólares MEP y CCL reales para valuación en ARS
  useEffect(() => {
    let cancelled = false;
    fetch('/api/ar-indicators')
      .then((r) => r.json())
      .then((data: ArIndicatorsResponse) => {
        if (cancelled || !data) return;
        setMepRate(data.mep ?? data.dolares?.mep ?? null);
        setCclRate(data.ccl ?? data.dolares?.ccl ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const quoteSymbols = useMemo(
    () => Array.from(new Set(store.holdings.map((h) => resolveQuoteTickerForHolding(h)))),
    [store.holdings]
  );

  const { quotesMap, loading: loadingQuotes } = useQuotes(quoteSymbols, {
    timeframe: '24h',
    withSpark: true,
    keepPreviousData: true,
  });

  const summary = useMemo(
    () =>
      computePortfolioSummary(
        store.holdings,
        {
          quotes: quotesMap,
          mepRate,
          cclRate,
        },
        displayCurrency
      ),
    [store.holdings, quotesMap, mepRate, cclRate, displayCurrency]
  );

  const curPrefix = CURRENCY_LABELS[displayCurrency].prefix;

  const openQuickTx = useCallback(
    (side: 'buy' | 'sell', symbol = '', assetType: PortfolioAssetType = 'stock', suggestedPrice?: number | null) => {
      setTxSide(side);
      setTxSymbol(symbol);
      setTxAssetType(assetType);
      setTxQty('');
      setTxPrice(suggestedPrice && suggestedPrice > 0 ? String(Number(suggestedPrice.toFixed(2))) : '');
      setTxFee('');
      setTxModalOpen(true);
    },
    []
  );

  const handleTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(txQty);
    const price = parseFloat(txPrice);
    const fee = parseFloat(txFee) || 0;
    if (!txSymbol.trim() || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price < 0) {
      return;
    }
    setSubmitting(true);
    try {
      const next = await recordPortfolioTransaction(user?.id ?? null, store, {
        symbol: txSymbol,
        asset_type: txAssetType,
        side: txSide,
        quantity: qty,
        price,
        fee,
      });
      setStore(next);
      setTxModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveHolding = async (holdingId: string) => {
    const next = await removePortfolioHolding(user?.id ?? null, store, holdingId);
    setStore(next);
  };

  // Prepara segmentos para donut SVG sin mutación externa en useMemo
  const donutSegments = useMemo(() => {
    return summary.allocation.map((slice, idx) => {
      const priorPct = summary.allocation
        .slice(0, idx)
        .reduce((acc, s) => acc + s.pct, 0);
      return {
        ...slice,
        color: SLICE_COLORS[idx % SLICE_COLORS.length],
        dasharray: `${slice.pct} ${100 - slice.pct}`,
        dashoffset: -priorPct,
      };
    });
  }, [summary.allocation]);

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="bg-card border border-line rounded-[6px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gold/15 border border-gold/30 text-gold flex items-center justify-center">
            <Briefcase size={18} />
          </div>
          <div>
            <h2 className="text-[20px] font-display font-semibold text-text">
              {store.portfolio.name || 'Mi Cartera'}
            </h2>
            <p className="text-[12px] text-dim">
              Seguimiento multi-moneda en vivo con Precio Promedio de Compra (PPC) y distribución real.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex border border-line rounded-[5px] overflow-hidden bg-bg2 text-[11.5px] font-mono">
            {(['USD', 'ARS_MEP', 'ARS_CCL'] as PortfolioCurrency[]).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setDisplayCurrency(cur)}
                className={`min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 px-2.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  displayCurrency === cur
                    ? 'bg-gold text-bg font-semibold'
                    : 'text-dim hover:text-text'
                }`}
              >
                {CURRENCY_LABELS[cur].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => openQuickTx('buy')}
            className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-[5px] bg-gold hover:bg-gold/90 text-bg font-semibold text-[12px] transition-colors cursor-pointer"
          >
            <Plus size={14} />
            <span>Nueva operación</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs Superiores (respetan Modo Privacidad) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="bg-card border border-line rounded-[6px] p-4">
          <div className="text-[11px] font-mono text-dim flex items-center justify-between">
            <span>VALUACIÓN TOTAL</span>
            <DollarSign size={13} className="text-gold" />
          </div>
          <div className="text-[22px] font-display font-semibold text-text mt-1 tabular-nums">
            {loadingStore && store.holdings.length === 0 ? (
              <span className="inline-block h-6 w-28 animate-pulse rounded bg-line/40" />
            ) : (
              maskMoney(fmtPrice(summary.totalValueDisplay, curPrefix))
            )}
          </div>
          <div className="text-[10.5px] font-mono text-dim mt-0.5">
            {store.holdings.length} posiciones activas
          </div>
        </div>

        <div className="bg-card border border-line rounded-[6px] p-4">
          <div className="text-[11px] font-mono text-dim">CAPITAL INVERTIDO</div>
          <div className="text-[22px] font-display font-semibold text-text mt-1 tabular-nums">
            {maskMoney(fmtPrice(summary.totalCostDisplay, curPrefix))}
          </div>
          <div className="text-[10.5px] font-mono text-dim mt-0.5">Costo base histórico (PPC)</div>
        </div>

        <div className="bg-card border border-line rounded-[6px] p-4">
          <div className="text-[11px] font-mono text-dim">P&amp;L ACUMULADO</div>
          <div className="flex items-baseline gap-2 mt-1">
            <span
              className={`text-[22px] font-display font-semibold tabular-nums ${
                (summary.totalPnlDisplay ?? 0) >= 0 ? 'text-teal' : 'text-red'
              }`}
            >
              {maskMoney(fmtPrice(summary.totalPnlDisplay, curPrefix))}
            </span>
          </div>
          <div className="text-[11px] font-mono mt-0.5">
            <ChangeCell change={summary.totalPnlPct} />
          </div>
        </div>

        <div className="bg-card border border-line rounded-[6px] p-4">
          <div className="text-[11px] font-mono text-dim">VARIACIÓN DIARIA</div>
          <div className="flex items-baseline gap-2 mt-1">
            <span
              className={`text-[22px] font-display font-semibold tabular-nums ${
                (summary.dayPnlDisplay ?? 0) >= 0 ? 'text-teal' : 'text-red'
              }`}
            >
              {maskMoney(fmtPrice(summary.dayPnlDisplay, curPrefix))}
            </span>
          </div>
          <div className="text-[11px] font-mono mt-0.5">
            <ChangeCell change={summary.dayPnlPct} />
          </div>
        </div>
      </div>

      {/* Tabla principal + Gráfico Distribución */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 bg-card border border-line rounded-[6px] overflow-hidden">
          <div className="px-4 py-3 bg-bg2 border-b border-line flex items-center justify-between">
            <span className="text-[13px] font-semibold text-text">Tenencias en Cartera</span>
            <span className="text-[11px] font-mono text-dim">Click en una fila para ver gráfico</span>
          </div>

          {store.holdings.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <Briefcase size={28} className="mx-auto text-gold/70" />
              <div className="text-[14px] font-medium text-text">Todavía no cargaste posiciones</div>
              <p className="text-[12px] text-dim max-w-md mx-auto">
                Registrá tus compras de acciones, CEDEARs, criptomonedas o bonos para calcular tu PPC y seguir tu rendimiento en USD, MEP o CCL.
              </p>
              <button
                type="button"
                onClick={() => openQuickTx('buy')}
                className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-4 py-2 rounded-lg bg-gold text-bg font-semibold text-[12.5px] cursor-pointer"
              >
                <Plus size={14} />
                <span>Agregar primera posición</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12.5px] border-collapse">
                <thead>
                  <tr className="bg-bg2/60 border-b border-line text-dim font-mono text-[10.5px] uppercase">
                    <th className="p-3 whitespace-nowrap">Activo</th>
                    <th className="p-3 text-right whitespace-nowrap">Cantidad</th>
                    <th className="p-3 text-right whitespace-nowrap">PPC (USD)</th>
                    <th className="p-3 text-right whitespace-nowrap">Precio Vivo</th>
                    <th className="p-3 text-right whitespace-nowrap">Valuación</th>
                    <th className="p-3 text-right whitespace-nowrap">Peso %</th>
                    <th className="p-3 text-right whitespace-nowrap">P&amp;L</th>
                    <th className="hidden md:table-cell p-3 text-center whitespace-nowrap">Tendencia</th>
                    <th className="p-3 text-right whitespace-nowrap">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {summary.holdings.map((row) => {
                    const { holding } = row;
                    return (
                      <tr
                        key={holding.id}
                        onClick={() =>
                          setSelectedAsset({
                            symbol: resolveQuoteTickerForHolding(holding),
                            name: row.displayName,
                            type: holding.asset_type === 'crypto' ? 'crypto' : 'stock',
                            price: row.unitPriceUsd,
                            change: row.dayChangePct,
                            bars: row.bars,
                          })
                        }
                        className="hover:bg-bg2/60 transition-colors cursor-pointer"
                      >
                        <td className="p-3">
                          <div className="flex items-center gap-2.5">
                            <AssetLogo
                              symbol={holding.symbol}
                              name={row.displayName}
                              type={holding.asset_type === 'crypto' ? 'crypto' : 'stock'}
                              size="sm"
                            />
                            <div>
                              <div className="font-mono font-bold text-text">{holding.symbol}</div>
                              <div className="text-[10px] font-mono text-dim uppercase">
                                {holding.asset_type}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums whitespace-nowrap">
                          {maskMoney(fmtQty(holding.quantity))}
                        </td>
                        <td className="p-3 text-right font-mono text-dim tabular-nums whitespace-nowrap">
                          {maskMoney(fmtPrice(holding.avg_buy_price, 'US$ '))}
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums whitespace-nowrap">
                          <PriceCell
                            price={row.unitPriceDisplay}
                            currency={curPrefix}
                            loading={loadingQuotes && row.unitPriceUsd == null}
                          />
                        </td>
                        <td className="p-3 text-right font-mono font-semibold text-text tabular-nums whitespace-nowrap">
                          {maskMoney(fmtPrice(row.marketValueDisplay, curPrefix))}
                        </td>
                        <td className="p-3 text-right font-mono text-gold tabular-nums whitespace-nowrap">
                          {row.weightPct.toFixed(1)}%
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="flex flex-col items-end">
                            <ChangeCell change={row.pnlPct} />
                            <span className="text-[10px] text-dim tabular-nums whitespace-nowrap">
                              {maskMoney(fmtPrice(row.pnlDisplay, curPrefix))}
                            </span>
                          </div>
                        </td>
                        <td className="hidden md:table-cell p-3 text-center">
                          <div className="inline-flex justify-center">
                            <Sparkline
                              data={row.bars}
                              change={row.dayChangePct ?? 0}
                              width={68}
                              height={22}
                            />
                          </div>
                        </td>
                        <td className="p-2 sm:p-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                openQuickTx('buy', holding.symbol, holding.asset_type, row.unitPriceUsd)
                              }
                              aria-label={`Registrar operación de ${holding.symbol}`}
                              className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 px-2 sm:px-1.5 py-0.5 rounded bg-teal/15 text-teal border border-teal/30 text-[10px] font-mono inline-flex items-center justify-center cursor-pointer"
                              title="Registrar compra o venta"
                            >
                              +/-
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRemoveHolding(holding.id)}
                              aria-label={`Eliminar tenencia ${holding.symbol}`}
                              className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-1 inline-flex items-center justify-center text-dim hover:text-red cursor-pointer"
                              title="Eliminar tenencia"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Columna derecha: Distribución por Clase + Historial Reciente */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-card border border-line rounded-[6px] p-4 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-line">
              <PieChart size={15} className="text-gold" />
              <h3 className="text-[13.5px] font-semibold text-text">Distribución por Activo</h3>
            </div>

            {summary.allocation.length === 0 ? (
              <div className="text-[12px] text-dim py-6 text-center">
                Sin tenencias para calcular distribución.
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row xl:flex-col items-center gap-4">
                <svg viewBox="0 0 42 42" className="w-36 h-36 -rotate-90">
                  <circle
                    cx="21"
                    cy="21"
                    r="15.915"
                    fill="transparent"
                    stroke="var(--bg2)"
                    strokeWidth="6"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.assetType}
                      cx="21"
                      cy="21"
                      r="15.915"
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth="6"
                      strokeDasharray={seg.dasharray}
                      strokeDashoffset={seg.dashoffset}
                    />
                  ))}
                </svg>

                <div className="w-full space-y-1.5">
                  {donutSegments.map((seg) => (
                    <div
                      key={seg.assetType}
                      className="flex items-center justify-between text-[12px] font-mono"
                    >
                      <span className="flex items-center gap-2 text-text">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span>{seg.label}</span>
                      </span>
                      <span className="text-dim tabular-nums">
                        {seg.pct.toFixed(1)}% ({maskMoney(fmtPrice(seg.valueDisplay, curPrefix))})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-card border border-line rounded-[6px] p-4 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-line">
              <History size={15} className="text-teal" />
              <h3 className="text-[13.5px] font-semibold text-text">Últimas Operaciones</h3>
            </div>
            {store.transactions.length === 0 ? (
              <div className="text-[12px] text-dim py-4 text-center">
                Aún no registraste movimientos.
              </div>
            ) : (
              <div className="divide-y divide-line max-h-60 overflow-y-auto pr-1">
                {store.transactions.slice(0, 12).map((tx) => (
                  <div
                    key={tx.id}
                    className="py-2 flex items-center justify-between text-[11.5px] font-mono"
                  >
                    <div className="flex items-center gap-1.5">
                      {tx.side === 'buy' ? (
                        <ArrowUpRight size={13} className="text-teal" />
                      ) : (
                        <ArrowDownRight size={13} className="text-red" />
                      )}
                      <span className="font-bold text-text">{tx.symbol}</span>
                      <span className={tx.side === 'buy' ? 'text-teal' : 'text-red'}>
                        {tx.side === 'buy' ? 'COMPRA' : 'VENTA'}
                      </span>
                    </div>
                    <div className="text-right text-dim tabular-nums">
                      <div>
                        {maskMoney(`${fmtQty(tx.quantity)} @ ${fmtPrice(tx.price, 'US$ ')}`)}
                      </div>
                      <div className="text-[9.5px]">
                        {new Date(tx.executed_at).toLocaleDateString('es-AR')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Nueva Operación Compra / Venta */}
      {txModalOpen && (
        <>
          <div className="fixed inset-0 bg-black/75 z-[85]" onClick={() => setTxModalOpen(false)} />
          <div className="fixed inset-0 z-[86] flex items-center justify-center p-4 pointer-events-none">
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Registrar Operación en Cartera"
              className="pointer-events-auto bg-card border border-line rounded-xl w-full max-w-md p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-line pb-3">
                <h3 className="text-[15px] font-display font-semibold text-text">
                  Registrar Operación en Cartera
                </h3>
                <button
                  type="button"
                  aria-label="Cerrar modal"
                  onClick={() => setTxModalOpen(false)}
                  className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-md text-dim hover:text-text cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleTxSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5 bg-bg2 p-1 rounded-lg border border-line text-[12px] font-mono">
                  <button
                    type="button"
                    onClick={() => setTxSide('buy')}
                    className={`min-h-[40px] sm:min-h-0 py-1.5 rounded cursor-pointer ${
                      txSide === 'buy' ? 'bg-teal text-bg font-semibold' : 'text-dim'
                    }`}
                  >
                    Compra
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxSide('sell')}
                    className={`min-h-[40px] sm:min-h-0 py-1.5 rounded cursor-pointer ${
                      txSide === 'sell' ? 'bg-red text-white font-semibold' : 'text-dim'
                    }`}
                  >
                    Venta
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-mono text-dim block mb-1">Tipo de Activo</label>
                    <select
                      value={txAssetType}
                      onChange={(e) => setTxAssetType(e.target.value as PortfolioAssetType)}
                      className="w-full bg-bg2 border border-line rounded px-2.5 py-2 text-[16px] sm:text-[12.5px] text-text focus:outline-none focus:border-gold"
                    >
                      {ASSET_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-mono text-dim block mb-1">Ticker / Símbolo</label>
                    <input
                      type="text"
                      required
                      value={txSymbol}
                      onChange={(e) => setTxSymbol(e.target.value.toUpperCase())}
                      placeholder="AAPL, BTC, SPY..."
                      className="w-full bg-bg2 border border-line rounded px-2.5 py-2 text-[16px] sm:text-[12.5px] font-mono text-text focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-mono text-dim block mb-1">Cantidad</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={txQty}
                      onChange={(e) => setTxQty(e.target.value)}
                      placeholder="10"
                      className="w-full bg-bg2 border border-line rounded px-2.5 py-2 text-[16px] sm:text-[12.5px] font-mono text-text focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-mono text-dim block mb-1">Precio (USD)</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={txPrice}
                      onChange={(e) => setTxPrice(e.target.value)}
                      placeholder="185.50"
                      className="w-full bg-bg2 border border-line rounded px-2.5 py-2 text-[16px] sm:text-[12.5px] font-mono text-text focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-mono text-dim block mb-1">Comisión</label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={txFee}
                      onChange={(e) => setTxFee(e.target.value)}
                      placeholder="0"
                      className="w-full bg-bg2 border border-line rounded px-2.5 py-2 text-[16px] sm:text-[12.5px] font-mono text-text focus:outline-none focus:border-gold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] sm:min-h-0 py-2.5 rounded-lg bg-gold hover:bg-gold/90 text-bg font-semibold text-[13px] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Registrando...' : 'Confirmar operación'}
                </button>
              </form>
            </div>
          </div>
        </>
      )}

      <DetailPanel
        asset={selectedAsset}
        isOpen={!!selectedAsset}
        onClose={() => setSelectedAsset(null)}
      />
    </section>
  );
};
