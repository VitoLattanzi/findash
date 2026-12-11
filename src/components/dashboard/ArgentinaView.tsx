'use client';
import React, { useEffect, useMemo, useState } from 'react';
import {
  CEDEARS_LIST,
  BONOS_SOBERANOS,
  INSTRUMENTOS_PESOS,
  CedearInfo,
  calculateCedearArs,
  calculateCalculatorData,
} from '@/lib/argentina';
import { DetailPanel } from '@/components/dashboard/DetailPanel';
import { AssetLogo } from '@/components/common/AssetLogo';
import { ModularGrid, ModularBreakpoint, ModularLayoutItem } from '@/components/common/ModularGrid';
import { PriceCell, ChangeCell } from '@/components/common/PriceCell';
import { Sparkline } from '@/components/common/Sparkline';
import { TimeframeControl } from '@/components/common/TimeframeHeader';
import { ChangeTimeframe } from '@/lib/timeframe';
import { Asset } from '@/types';
import { fmtPrice, fmtPct, fmtCompact } from '@/lib/format';
import { Search, Calculator, ArrowRightLeft, ShieldAlert, Sparkles, TrendingUp, ExternalLink } from 'lucide-react';
import { getTradingViewUrl } from '@/lib/tradingview';
import type { ArIndicatorsResponse } from '@/app/api/ar-indicators/route';

interface Quote {
  symbol: string;
  price: number | null;
  change: number | null;
  name: string | null;
  bars?: number[] | null;
  volume?: number | null;
}

type TabMode = 'cedears' | 'bonos' | 'calculadora';
type CedearSortField = 'ticker' | 'name' | 'usd' | 'ars' | 'change' | 'volume';

const AR_MACRO_DEFAULT_LAYOUT: ModularLayoutItem[] = [
  { i: 'ar-blue', x: 0, y: 0, w: 2, h: 3, minW: 2, minH: 3 },
  { i: 'ar-mep', x: 2, y: 0, w: 2, h: 3, minW: 2, minH: 3 },
  { i: 'ar-ccl', x: 4, y: 0, w: 2, h: 3, minW: 2, minH: 3 },
  { i: 'ar-oficial', x: 6, y: 0, w: 2, h: 3, minW: 2, minH: 3 },
  { i: 'ar-brecha', x: 8, y: 0, w: 2, h: 3, minW: 2, minH: 3 },
  { i: 'ar-riesgo', x: 10, y: 0, w: 2, h: 3, minW: 2, minH: 3 },
];

const AR_MACRO_DEFAULT_LAYOUTS: Partial<Record<ModularBreakpoint, ModularLayoutItem[]>> = {
  xs: [
    { i: 'ar-blue', x: 0, y: 0, w: 2, h: 3, minW: 2, minH: 3 },
    { i: 'ar-mep', x: 2, y: 0, w: 2, h: 3, minW: 2, minH: 3 },
    { i: 'ar-ccl', x: 0, y: 3, w: 2, h: 3, minW: 2, minH: 3 },
    { i: 'ar-oficial', x: 2, y: 3, w: 2, h: 3, minW: 2, minH: 3 },
    { i: 'ar-brecha', x: 0, y: 6, w: 2, h: 3, minW: 2, minH: 3 },
    { i: 'ar-riesgo', x: 2, y: 6, w: 2, h: 3, minW: 2, minH: 3 },
  ],
  xxs: [
    { i: 'ar-blue', x: 0, y: 0, w: 1, h: 3, minW: 1, minH: 3 },
    { i: 'ar-mep', x: 1, y: 0, w: 1, h: 3, minW: 1, minH: 3 },
    { i: 'ar-ccl', x: 0, y: 3, w: 1, h: 3, minW: 1, minH: 3 },
    { i: 'ar-oficial', x: 1, y: 3, w: 1, h: 3, minW: 1, minH: 3 },
    { i: 'ar-brecha', x: 0, y: 6, w: 1, h: 3, minW: 1, minH: 3 },
    { i: 'ar-riesgo', x: 1, y: 6, w: 1, h: 3, minW: 1, minH: 3 },
  ],
};

const AR_CEDEARS_DEFAULT_LAYOUT: ModularLayoutItem[] = [
  { i: 'cedears-table', x: 0, y: 0, w: 12, h: 15, minW: 6, minH: 8 },
];

const AR_BONOS_DEFAULT_LAYOUT: ModularLayoutItem[] = [
  { i: 'bonos-mep-info', x: 0, y: 0, w: 6, h: 6, minW: 4, minH: 5 },
  { i: 'bonos-ccl-info', x: 6, y: 0, w: 6, h: 6, minW: 4, minH: 5 },
  { i: 'bonos-curva-table', x: 0, y: 6, w: 12, h: 11, minW: 6, minH: 7 },
  ...INSTRUMENTOS_PESOS.map((inst, idx) => ({
    i: `pesos-${inst.ticker}`,
    x: (idx * 4) % 12,
    y: 17,
    w: 4,
    h: 6,
    minW: 3,
    minH: 5,
  })),
];

const AR_CALC_DEFAULT_LAYOUT: ModularLayoutItem[] = [
  { i: 'calc-cedear', x: 0, y: 0, w: 6, h: 12, minW: 4, minH: 9 },
  { i: 'calc-mep', x: 6, y: 0, w: 6, h: 12, minW: 4, minH: 9 },
];

const AR_CALC_DEFAULT_LAYOUTS: Partial<Record<ModularBreakpoint, ModularLayoutItem[]>> = {
  xs: [
    { i: 'calc-cedear', x: 0, y: 0, w: 4, h: 16, minW: 4, minH: 13 },
    { i: 'calc-mep', x: 0, y: 16, w: 4, h: 16, minW: 4, minH: 13 },
  ],
  xxs: [
    { i: 'calc-cedear', x: 0, y: 0, w: 2, h: 16, minW: 2, minH: 13 },
    { i: 'calc-mep', x: 0, y: 16, w: 2, h: 16, minW: 2, minH: 13 },
  ],
};

export const ArgentinaView = () => {
  const [tab, setTab] = useState<TabMode>('cedears');
  const [arIndicators, setArIndicators] = useState<ArIndicatorsResponse | null>(null);
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const [loadingQuotes, setLoadingQuotes] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'etf' | 'tech' | 'latam' | 'value'>('all');
  const [timeframe, setTimeframe] = useState<ChangeTimeframe>('24h');
  const [sort, setSort] = useState<{ field: CedearSortField; dir: 1 | -1 }>({ field: 'ticker', dir: 1 });
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

  // Estados de calculadora
  const [calcTicker, setCalcTicker] = useState<string>('SPY');
  const [calcArsAmount, setCalcArsAmount] = useState<string>('500000');
  const [mepPesosInput, setMepPesosInput] = useState<string>('1000000');

  // Carga de indicadores argentinos desde /api/ar-indicators
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetch('/api/ar-indicators')
        .then((res) => res.json())
        .then((data: ArIndicatorsResponse) => {
          if (!cancelled && data) setArIndicators(data);
        })
        .catch(() => {});
    };
    load();
    const id = setInterval(load, 120_000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  // Carga de cotizaciones de acciones subyacentes de CEDEARs desde Yahoo Finance con el rango elegido
  useEffect(() => {
    let cancelled = false;
    const underlyings = Array.from(new Set(CEDEARS_LIST.map((c) => c.underlying))).join(',');
    queueMicrotask(() => {
      if (!cancelled) setLoadingQuotes(true);
    });

    fetch(`/api/market?tickers=${encodeURIComponent(underlyings)}&timeframe=${encodeURIComponent(timeframe)}&spark=1`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled || !Array.isArray(data)) return;
        const map: Record<string, Quote> = {};
        for (const q of data) {
          if (q?.symbol) map[q.symbol] = q;
        }
        setQuotes(map);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingQuotes(false);
      });

    return () => {
      cancelled = true;
    };
  }, [timeframe]);

  // Referencias de dólares desde /api/ar-indicators
  const cclPrice = arIndicators?.ccl ?? 0;
  const mepPrice = arIndicators?.mep ?? 0;
  const bluePrice = arIndicators?.blue ?? 0;
  const oficialPrice = arIndicators?.oficial ?? 0;
  const mayoristaPrice = arIndicators?.mayorista ?? null;
  const riskCountry = arIndicators?.riesgoPais ?? null;
  const inflacionMensual = arIndicators?.inflacionMensual ?? null;

  // Cálculos de brechas cambiarias
  const brechaMep = arIndicators?.brechaMep ?? (oficialPrice > 0 && mepPrice > 0 ? ((mepPrice / oficialPrice) - 1) * 100 : null);
  const brechaCcl = oficialPrice > 0 && cclPrice > 0 ? ((cclPrice - oficialPrice) / oficialPrice) * 100 : null;
  const brechaBlue = oficialPrice > 0 && bluePrice > 0 ? ((bluePrice - oficialPrice) / oficialPrice) * 100 : null;
  const canjeRate = mepPrice > 0 && cclPrice > 0 ? ((cclPrice - mepPrice) / mepPrice) * 100 : null;

  const toggleSort = (field: CedearSortField) => {
    setSort((prev) =>
      prev.field === field
        ? { field, dir: prev.dir === 1 ? -1 : 1 }
        : { field, dir: field === 'ticker' || field === 'name' ? 1 : -1 }
    );
  };

  // Filtrado y ordenamiento de CEDEARs
  const filteredCedears = useMemo(() => {
    const base = CEDEARS_LIST.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return item.ticker.toLowerCase().includes(q) || item.name.toLowerCase().includes(q);
    });

    return [...base].sort((a, b) => {
      const qa = quotes[a.underlying];
      const qb = quotes[b.underlying];
      if (sort.field === 'ticker') return a.ticker.localeCompare(b.ticker, 'es') * sort.dir;
      if (sort.field === 'name') return a.name.localeCompare(b.name, 'es') * sort.dir;
      if (sort.field === 'usd') return ((qa?.price ?? -Infinity) - (qb?.price ?? -Infinity)) * sort.dir;
      if (sort.field === 'ars') {
        const arsA = qa?.price != null ? calculateCedearArs(qa.price, a.ratio, cclPrice) ?? -Infinity : -Infinity;
        const arsB = qb?.price != null ? calculateCedearArs(qb.price, b.ratio, cclPrice) ?? -Infinity : -Infinity;
        return (arsA - arsB) * sort.dir;
      }
      if (sort.field === 'volume') return ((qa?.volume ?? -Infinity) - (qb?.volume ?? -Infinity)) * sort.dir;
      return ((qa?.change ?? -Infinity) - (qb?.change ?? -Infinity)) * sort.dir;
    });
  }, [categoryFilter, search, quotes, sort, cclPrice]);

  const parsedArs = parseFloat(calcArsAmount) || 0;

  // Selección de CEDEAR para la calculadora
  const calcData = useMemo(() => {
    const usdPrice = quotes[calcTicker]?.price ?? null;
    return calculateCalculatorData(calcTicker, parsedArs, usdPrice, cclPrice);
  }, [calcTicker, parsedArs, quotes, cclPrice]);

  const {
    priceArs: calcEstimatedArsPerCedear,
    qtyCedears,
    totalInvestedUsd,
    equivalentUnderlyingShares,
    usdPrice: calcUsdPrice,
  } = calcData;

  // Calculadora de Dólar MEP
  const parsedMepPesos = parseFloat(mepPesosInput) || 0;
  const estimatedMepUsd = mepPrice > 0 ? (parsedMepPesos / mepPrice) * 0.995 : 0; // Comisión estimada ~0.5%

  const openCedearChart = (cedear: CedearInfo) => {
    const q = quotes[cedear.underlying];
    setSelectedAsset({
      name: `${cedear.name} (CEDEAR)`,
      symbol: cedear.underlying,
      type: 'stock',
      price: q?.price ?? null,
      change: q?.change ?? null,
      bars: q?.bars ?? [],
    });
  };

  const sortArrow = (field: CedearSortField) =>
    sort.field === field ? (sort.dir === 1 ? '▲' : '▼') : '↕';

  return (
    <section className="space-y-6">
      {/* Título y descripción */}
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="text-gold font-mono text-[13px] font-semibold">◆ BYMA / MERCADO ARGENTINO</span>
          <span className="text-[11px] bg-bg2 border border-line text-dim px-2 py-0.5 rounded-[3px]">
            DolarAPI + ArgentinaDatos
          </span>
          {inflacionMensual != null && (
            <span className="text-[11px] bg-bg2 border border-line text-gold px-2 py-0.5 rounded-[3px] font-mono">
              IPC Mensual INDEC: {fmtPct(inflacionMensual)}
            </span>
          )}
        </div>
        <h1 className="text-[26px] tracking-tight">CEDEARs, Bonos &amp; Dólares</h1>
        <p className="text-dim text-[13px] max-w-2xl mt-0.5">
          Cotizaciones en vivo, ratios de conversión oficiales, curva soberana de deuda (AL30/GD30) y brechas cambiarias de la City porteña.
        </p>
      </div>

      {/* Panel Superior Modular: Dólares y Riesgo País */}
      <ModularGrid
        layoutId="argentina-macro"
        defaultLayout={AR_MACRO_DEFAULT_LAYOUT}
        defaultLayouts={AR_MACRO_DEFAULT_LAYOUTS}
        rowHeight={30}
        margin={[10, 10]}
        showToolbar={false}
      >
        <div key="ar-blue" className="w-full h-full">
          <div className="bg-card border border-line p-3 rounded-[6px] w-full h-full flex flex-col justify-between">
            <div className="draggable-handle text-[11px] text-dim flex items-center justify-between">
              <span>Dólar Blue</span>
              <span className="text-[9px] text-teal">Libre</span>
            </div>
            <div className="text-[17px] font-mono font-semibold mt-1">
              <PriceCell price={arIndicators?.blue ?? null} currency="$" loading={!arIndicators} />
            </div>
            <div className="text-[10px] text-dim mt-0.5 font-mono tabular-nums">
              Brecha: {fmtPct(brechaBlue)}
            </div>
          </div>
        </div>

        <div key="ar-mep" className="w-full h-full">
          <div className="bg-card border border-line p-3 rounded-[6px] w-full h-full flex flex-col justify-between">
            <div className="draggable-handle text-[11px] text-dim flex items-center justify-between">
              <span>Dólar MEP (Bolsa)</span>
              <span className="text-[9px] text-gold">AL30</span>
            </div>
            <div className="text-[17px] font-mono font-semibold mt-1 text-gold">
              <PriceCell price={arIndicators?.mep ?? null} currency="$" loading={!arIndicators} />
            </div>
            <div className="text-[10px] text-dim mt-0.5 font-mono tabular-nums">
              Brecha: {fmtPct(brechaMep)} vs Of.
            </div>
          </div>
        </div>

        <div key="ar-ccl" className="w-full h-full">
          <div className="bg-card border border-line p-3 rounded-[6px] w-full h-full flex flex-col justify-between">
            <div className="draggable-handle text-[11px] text-dim flex items-center justify-between">
              <span>Dólar CCL</span>
              <span className="text-[9px] text-teal">GD30 / Cable</span>
            </div>
            <div className="text-[17px] font-mono font-semibold mt-1">
              <PriceCell price={arIndicators?.ccl ?? null} currency="$" loading={!arIndicators} />
            </div>
            <div className="text-[10px] text-dim mt-0.5 font-mono tabular-nums">
              Canje (CCL/MEP): {fmtPct(canjeRate)}
            </div>
          </div>
        </div>

        <div key="ar-oficial" className="w-full h-full">
          <div className="bg-card border border-line p-3 rounded-[6px] w-full h-full flex flex-col justify-between">
            <div className="draggable-handle text-[11px] text-dim flex items-center justify-between">
              <span>Dólar Oficial</span>
              <span className="text-[9px] text-dim">BNA</span>
            </div>
            <div className="text-[17px] font-mono font-semibold mt-1">
              <PriceCell price={arIndicators?.oficial ?? null} currency="$" loading={!arIndicators} />
            </div>
            <div className="text-[10px] text-dim mt-0.5 font-mono tabular-nums">
              Mayorista: {fmtPrice(mayoristaPrice)}
            </div>
          </div>
        </div>

        <div key="ar-brecha" className="w-full h-full">
          <div className="bg-card border border-line p-2.5 sm:p-3 rounded-[6px] w-full h-full flex flex-col justify-between">
            <div className="draggable-handle text-[10.5px] sm:text-[11px] text-dim flex items-center justify-between gap-1">
              <span className="whitespace-nowrap truncate">Brecha Cambiaria</span>
              <span className="text-[9px] text-dim whitespace-nowrap flex-shrink-0">MEP/BNA</span>
            </div>
            <div className="text-[17px] font-mono font-semibold mt-1 text-teal">
              <ChangeCell change={brechaMep} loading={!arIndicators} />
            </div>
            <div className="text-[10px] text-dim mt-0.5 font-mono tabular-nums whitespace-nowrap truncate">
              CCL vs Of: {fmtPct(brechaCcl)}
            </div>
          </div>
        </div>

        <div key="ar-riesgo" className="w-full h-full">
          <div className="bg-card border border-line p-3 rounded-[6px] w-full h-full flex flex-col justify-between">
            <div className="draggable-handle text-[11px] text-dim flex items-center justify-between">
              <span>Riesgo País</span>
              <span className="text-[9px] text-dim">EMBI+</span>
            </div>
            <div className="text-[17px] font-mono font-semibold mt-1 text-gold tabular-nums">
              {riskCountry != null ? (
                `${riskCountry.toLocaleString('es-AR')} pb`
              ) : (
                <span className="inline-block h-4 w-16 animate-pulse rounded bg-line/40 align-middle" />
              )}
            </div>
            <div className="text-[10px] text-dim mt-0.5">
              ArgentinaDatos API
            </div>
          </div>
        </div>
      </ModularGrid>

      {/* Selector de sub-pestañas */}
      <div className="flex border-b border-line gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar max-w-full">
        <button
          type="button"
          onClick={() => setTab('cedears')}
          className={`flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-2.5 sm:px-3 py-2 text-[12px] sm:text-[13px] border-b-2 font-medium transition-colors whitespace-nowrap flex-shrink-0 cursor-pointer ${
            tab === 'cedears' ? 'border-gold text-gold' : 'border-transparent text-dim hover:text-text'
          }`}
        >
          <TrendingUp size={15} />
          <span>CEDEARs &amp; Ratios</span>
          <span className="text-[10px] bg-bg2 px-1.5 py-0.2 rounded font-mono text-dim tabular-nums">{CEDEARS_LIST.length}</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('bonos')}
          className={`flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-2.5 sm:px-3 py-2 text-[12px] sm:text-[13px] border-b-2 font-medium transition-colors whitespace-nowrap flex-shrink-0 cursor-pointer ${
            tab === 'bonos' ? 'border-gold text-gold' : 'border-transparent text-dim hover:text-text'
          }`}
        >
          <ShieldAlert size={15} />
          <span>Curva Soberana (AL30/GD30)</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('calculadora')}
          className={`flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-2.5 sm:px-3 py-2 text-[12px] sm:text-[13px] border-b-2 font-medium transition-colors whitespace-nowrap flex-shrink-0 cursor-pointer ${
            tab === 'calculadora' ? 'border-gold text-gold' : 'border-transparent text-dim hover:text-text'
          }`}
        >
          <Calculator size={15} />
          <span>Calculadoras MEP &amp; CEDEAR</span>
        </button>
      </div>

      {/* PESTAÑA 1: CEDEARS */}
      {tab === 'cedears' && (
        <div className="space-y-4">
          {/* Barra de búsqueda y categorías */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: 'all', label: 'Todos' },
                  { key: 'etf', label: 'ETFs' },
                  { key: 'tech', label: 'Tecnología' },
                  { key: 'latam', label: 'Latam & Arg' },
                  { key: 'value', label: 'Value / Consumo' },
                ] as const
              ).map((cat) => (
                <button
                  type="button"
                  key={cat.key}
                  onClick={() => setCategoryFilter(cat.key)}
                  className={`min-h-[40px] sm:min-h-0 text-[11.5px] px-3 sm:px-2.5 py-1 rounded-[4px] border transition-colors cursor-pointer ${
                    categoryFilter === cat.key
                      ? 'bg-card border-gold text-gold font-medium'
                      : 'bg-bg2 border-line text-dim hover:text-text'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-dim" />
              <input
                type="text"
                aria-label="Buscar CEDEAR"
                placeholder="Buscar CEDEAR (SPY, NVDA)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-h-[40px] sm:min-h-0 bg-card border border-line rounded-[5px] pl-8 pr-3 py-1.5 text-[16px] sm:text-[12.5px] focus:outline-none focus:border-gold"
              />
            </div>
          </div>

          {/* Tabla de CEDEARs Modular */}
          <ModularGrid layoutId="argentina-cedears" defaultLayout={AR_CEDEARS_DEFAULT_LAYOUT} rowHeight={32}>
            <div key="cedears-table" className="w-full h-full">
              <div className="bg-card border border-line rounded-[6px] w-full h-full flex flex-col overflow-hidden">
                <div className="draggable-handle px-3 py-2 bg-bg2 border-b border-line flex items-center justify-between flex-shrink-0">
                  <span className="font-semibold text-[13px] text-text">
                    Panel de CEDEARs &amp; Ratios de Conversión
                  </span>
                  <span className="text-[11px] font-mono text-dim">
                    {filteredCedears.length} especies
                  </span>
                </div>
                <div className="flex-1 min-h-0 overflow-auto">
                  <table className="w-full text-left text-[12.5px] border-collapse">
                    <thead className="sticky top-0 z-10">
                  <tr className="bg-bg2 text-dim border-b border-line text-[11px] uppercase tracking-wider">
                    <th
                      onClick={() => toggleSort('ticker')}
                      className={`p-3 cursor-pointer select-none hover:text-text whitespace-nowrap ${
                        sort.field === 'ticker' ? 'text-gold' : ''
                      }`}
                    >
                      Activo / CEDEAR <span className="text-[9px] ml-0.5">{sortArrow('ticker')}</span>
                    </th>
                    <th
                      onClick={() => toggleSort('name')}
                      className={`p-3 cursor-pointer select-none hover:text-text whitespace-nowrap ${
                        sort.field === 'name' ? 'text-gold' : ''
                      }`}
                    >
                      Nombre <span className="text-[9px] ml-0.5">{sortArrow('name')}</span>
                    </th>
                    <th className="p-3 text-center whitespace-nowrap">Ratio BYMA</th>
                    <th
                      onClick={() => toggleSort('usd')}
                      className={`p-3 text-right cursor-pointer select-none hover:text-text whitespace-nowrap ${
                        sort.field === 'usd' ? 'text-gold' : ''
                      }`}
                    >
                      Precio (USD) <span className="text-[9px] ml-0.5">{sortArrow('usd')}</span>
                    </th>
                    <th
                      onClick={() => toggleSort('ars')}
                      className={`p-3 text-right cursor-pointer select-none hover:text-text whitespace-nowrap ${
                        sort.field === 'ars' ? 'text-gold' : ''
                      }`}
                    >
                      Teórico ARS (CCL) <span className="text-[9px] ml-0.5">{sortArrow('ars')}</span>
                    </th>
                    <th className="p-3 text-right whitespace-nowrap">
                      <TimeframeControl
                        timeframe={timeframe}
                        onTimeframeChange={setTimeframe}
                        sortActive={sort.field === 'change'}
                        sortDir={sort.dir}
                        onSortClick={() => toggleSort('change')}
                        align="right"
                        mode="stock"
                      />
                    </th>
                    <th
                      onClick={() => toggleSort('volume')}
                      className={`p-3 text-right cursor-pointer select-none hover:text-text hidden lg:table-cell whitespace-nowrap ${
                        sort.field === 'volume' ? 'text-gold' : ''
                      }`}
                    >
                      Volumen <span className="text-[9px] ml-0.5">{sortArrow('volume')}</span>
                    </th>
                    <th className="p-3 text-center whitespace-nowrap">Gráfico</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredCedears.map((item) => {
                    const q = quotes[item.underlying];
                    const usdPrice = q?.price ?? null;
                    const change = q?.change ?? null;
                    const arsPrice =
                      usdPrice != null && usdPrice > 0 && cclPrice > 0
                        ? calculateCedearArs(usdPrice, item.ratio, cclPrice)
                        : null;

                    return (
                      <tr
                        key={item.ticker}
                        className="hover:bg-bg2 transition-colors cursor-pointer"
                        onClick={() => openCedearChart(item)}
                      >
                        <td className="p-3 font-mono font-semibold text-text">
                          <div className="flex items-center gap-2">
                            <AssetLogo symbol={item.underlying} name={item.name} type="stock" size={22} />
                            <span className="text-gold font-bold">{item.ticker}</span>
                          </div>
                        </td>
                        <td className="p-3 text-dim truncate max-w-[180px]">{item.name}</td>
                        <td className="p-3 text-center font-mono text-[11.5px] tabular-nums whitespace-nowrap">
                          <span className="bg-bg2 border border-line px-1.5 py-0.5 rounded text-gold">
                            {item.ratio}:1
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums whitespace-nowrap">
                          <PriceCell price={usdPrice} currency="$" loading={loadingQuotes && usdPrice == null} />
                        </td>
                        <td className="p-3 text-right font-mono font-semibold text-teal tabular-nums whitespace-nowrap">
                          <PriceCell price={arsPrice} currency="$" loading={loadingQuotes && arsPrice == null} />
                        </td>
                        <td className="p-3 text-right font-mono tabular-nums whitespace-nowrap">
                          <ChangeCell change={change} loading={loadingQuotes && change == null} />
                        </td>
                        <td className="p-3 text-right font-mono text-dim text-[11.5px] hidden lg:table-cell tabular-nums whitespace-nowrap">
                          {fmtCompact(q?.volume)}
                        </td>
                        <td className="p-2 sm:p-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Sparkline data={q?.bars ?? []} change={change ?? 0} width={68} height={22} />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openCedearChart(item);
                              }}
                              className="min-h-[40px] sm:min-h-0 inline-flex items-center text-[11px] bg-bg2 hover:bg-card border border-line hover:border-gold px-2.5 sm:px-2 py-0.5 rounded text-dim hover:text-gold transition-colors cursor-pointer"
                              title="Ver gráfico en panel lateral"
                            >
                              Vela
                            </button>
                            <a
                              href={getTradingViewUrl(item.underlying, 'stock')}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-0.5 text-[11px] bg-bg2 hover:bg-card border border-line hover:border-gold px-2.5 sm:px-2 py-0.5 rounded text-dim hover:text-gold transition-colors font-mono"
                              title={`Ver ${item.ticker} en TradingView`}
                            >
                              <span>TV</span>
                              <ExternalLink size={9} />
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          </div>
          </ModularGrid>

          <div className="text-[11px] text-dim flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1 pb-2">
            <span className="leading-relaxed">
              💡 <b>¿Cómo se calcula el precio en pesos?</b> <code className="tabular-nums">(Precio USD / Ratio) × Dólar CCL actual ({fmtPrice(cclPrice || null)})</code>.
            </span>
            <span className="flex-shrink-0">Hacé click en cualquier fila para ver el gráfico técnico.</span>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: BONOS SOBERANOS & DEUDA */}
      {tab === 'bonos' && (
        <ModularGrid layoutId="argentina-bonos" defaultLayout={AR_BONOS_DEFAULT_LAYOUT} rowHeight={32}>
          <div key="bonos-mep-info" className="w-full h-full">
            <div className="bg-card border border-line p-4 rounded-[6px] w-full h-full flex flex-col">
              <div className="draggable-handle flex items-center gap-2 mb-2 pb-2 border-b border-line/60 flex-shrink-0">
                <ArrowRightLeft className="text-gold" size={18} />
                <h3 className="font-semibold text-[14px]">Mecánica del Dólar MEP (Dólar Bolsa)</h3>
              </div>
              <ol className="flex-1 min-h-0 overflow-y-auto text-[12px] text-dim space-y-1.5 list-decimal list-inside">
                <li>
                  <b className="text-text">Compra del bono en pesos:</b> Se compra <b>AL30</b> en pesos (plazo contado inmediato o 24hs).
                </li>
                <li>
                  <b className="text-text">Parking regulatorio:</b> Se mantiene el bono en cartera durante 1 día hábil (normativa CNV).
                </li>
                <li>
                  <b className="text-text">Venta en dólares:</b> Se vende en la especie dólares <b>AL30D</b>. Los USD quedan acreditados en tu comitente listos para transferir a tu cuenta bancaria.
                </li>
              </ol>
            </div>
          </div>

          <div key="bonos-ccl-info" className="w-full h-full">
            <div className="bg-card border border-line p-4 rounded-[6px] w-full h-full flex flex-col">
              <div className="draggable-handle flex items-center gap-2 mb-2 pb-2 border-b border-line/60 flex-shrink-0">
                <Sparkles className="text-teal" size={18} />
                <h3 className="font-semibold text-[14px]">Dólar CCL vs MEP (El &quot;Canje&quot; o Cable)</h3>
              </div>
              <p className="flex-1 min-h-0 overflow-y-auto text-[12px] text-dim leading-relaxed">
                El <b>Dólar CCL</b> (Contado con Liquidación) se opera con bonos ley extranjera (como <b>GD30 / GD30C</b>) o CEDEARs y permite enviar divisas a cuentas bancarias del exterior (o ingresarlas). El diferencial de precio entre el dólar cable (CCL) y el dólar MEP se conoce como <b>tasa de canje</b> (actualmente <span className="text-gold font-mono font-semibold">{fmtPct(canjeRate)}</span>).
              </p>
            </div>
          </div>

          {/* Tabla de la Curva Soberana de Bonos */}
          <div key="bonos-curva-table" className="w-full h-full">
            <div className="bg-card border border-line rounded-[6px] w-full h-full flex flex-col overflow-hidden">
              <div className="draggable-handle p-3 bg-bg2 border-b border-line flex items-center justify-between flex-shrink-0">
                <span className="font-semibold text-[13px] text-text">Curva Soberana en Dólares (Bonares vs Globales)</span>
                <span className="text-[11px] text-dim">Amortizaciones semestrales (Julio / Enero)</span>
              </div>
              <div className="flex-1 min-h-0 overflow-auto">
                <table className="w-full text-left text-[12.5px] border-collapse">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-bg2 text-dim border-b border-line text-[11px] uppercase tracking-wider">
                      <th className="p-3 whitespace-nowrap">Bono</th>
                      <th className="p-3 whitespace-nowrap">Legislación</th>
                      <th className="p-3 whitespace-nowrap">Vencimiento</th>
                      <th className="p-3 text-center whitespace-nowrap">Cupón</th>
                      <th className="p-3 text-right whitespace-nowrap">Paridad Ref.</th>
                      <th className="p-3 text-right whitespace-nowrap">TIR Estimada</th>
                      <th className="p-3 whitespace-nowrap">Uso Principal en la City</th>
                      <th className="p-3 text-center whitespace-nowrap">Gráfico</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {BONOS_SOBERANOS.map((b) => (
                      <tr key={b.ticker} className="hover:bg-bg2 transition-colors">
                        <td className="p-3 font-mono font-bold text-gold">
                          <div className="flex items-center gap-2">
                            <AssetLogo symbol={b.ticker} type="stock" size={22} />
                            <span>{b.ticker}</span>
                          </div>
                        </td>
                        <td className="p-3 text-[12px]">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10.5px] font-mono ${
                              b.legislation.includes('Local')
                                ? 'bg-teal/10 text-teal border border-teal/20'
                                : 'bg-gold/10 text-gold border border-gold/20'
                            }`}
                          >
                            {b.legislation}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-dim text-[11.5px] tabular-nums whitespace-nowrap">{b.maturity}</td>
                        <td className="p-3 text-center font-mono text-[11.5px] text-dim tabular-nums whitespace-nowrap">{b.coupon}</td>
                        <td className="p-3 text-right font-mono font-semibold text-text tabular-nums whitespace-nowrap">{b.paridadRef}%</td>
                        <td className="p-3 text-right font-mono font-semibold text-teal tabular-nums whitespace-nowrap">{b.tirRef}%</td>
                        <td className="p-3 text-dim text-[12px]">{b.useCase}</td>
                        <td className="p-2 sm:p-3 text-center">
                          <a
                            href={getTradingViewUrl(b.ticker)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] sm:min-h-0 text-[11px] bg-bg2 hover:bg-card border border-line hover:border-gold px-2.5 sm:px-2 py-0.5 rounded text-dim hover:text-gold transition-colors inline-flex items-center justify-center gap-1 font-mono"
                            title={`Abrir ${b.ticker} en TradingView`}
                          >
                            <span>TV</span>
                            <ExternalLink size={10} />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Instrumentos en pesos: Lecaps, CER, Bopreales */}
          {INSTRUMENTOS_PESOS.map((inst) => (
            <div key={`pesos-${inst.ticker}`} className="w-full h-full">
              <div className="bg-card border border-line p-3.5 rounded-[6px] w-full h-full flex flex-col justify-between space-y-2">
                <div className="draggable-handle flex items-center justify-between pb-1.5 border-b border-line/60">
                  <span className="font-mono font-bold text-gold text-[13px]">{inst.ticker}</span>
                  <span className="text-[10px] bg-bg2 border border-line px-1.5 py-0.5 rounded text-dim">
                    {inst.type}
                  </span>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5">
                  <div className="text-[12px] font-medium text-text">{inst.name}</div>
                  <p className="text-[11.5px] text-dim leading-relaxed">{inst.description}</p>
                </div>
                <div className="text-[11px] text-teal/90 bg-teal/5 p-2 rounded border border-teal/15">
                  <b>Estrategia:</b> {inst.mechanism}
                </div>
              </div>
            </div>
          ))}
        </ModularGrid>
      )}

      {/* PESTAÑA 3: CALCULADORAS DEL INVERSOR ARGENTINO */}
      {tab === 'calculadora' && (
        <ModularGrid layoutId="argentina-calc" defaultLayout={AR_CALC_DEFAULT_LAYOUT} defaultLayouts={AR_CALC_DEFAULT_LAYOUTS} rowHeight={32}>
          {/* Calculadora de CEDEARs */}
          <div key="calc-cedear" className="w-full h-full">
            <div className="bg-card border border-line p-4 sm:p-5 rounded-[6px] w-full h-full flex flex-col space-y-3.5 sm:space-y-4 overflow-y-auto">
              <div className="draggable-handle flex items-center gap-2 border-b border-line pb-3 flex-shrink-0">
                <Calculator className="text-gold" size={18} />
                <div>
                  <h3 className="font-semibold text-[15px]">Calculadora de Compra de CEDEARs</h3>
                  <p className="text-dim text-[11.5px]">Simulá cuántos CEDEARs podés comprar con tu capital en pesos.</p>
                </div>
              </div>

            <div>
              <label className="text-[11.5px] text-dim block mb-1">Elegí el CEDEAR</label>
              <select
                value={calcTicker}
                onChange={(e) => setCalcTicker(e.target.value)}
                className="w-full min-h-[42px] sm:min-h-0 bg-bg2 border border-line rounded-[5px] p-2 text-[16px] sm:text-[13px] text-text focus:outline-none focus:border-gold"
              >
                {CEDEARS_LIST.map((c) => (
                  <option key={c.ticker} value={c.ticker}>
                    {c.ticker} — {c.name} (Ratio {c.ratio}:1)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11.5px] text-dim block mb-1">Capital disponible en Pesos (ARS)</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-dim font-mono">$</span>
                <input
                  type="number"
                  value={calcArsAmount}
                  onChange={(e) => setCalcArsAmount(e.target.value)}
                  className="w-full min-h-[42px] sm:min-h-0 bg-bg2 border border-line rounded-[5px] pl-7 pr-3 py-2 text-[16px] sm:text-[13.5px] font-mono tabular-nums focus:outline-none focus:border-gold"
                />
              </div>
            </div>

            <div className="bg-bg2 border border-line p-3.5 rounded-[5px] space-y-2.5 text-[12px]">
              <div className="flex justify-between">
                <span className="text-dim">Cotización subyacente en USA:</span>
                <span className="font-mono text-text tabular-nums">
                  {fmtPrice(calcUsdPrice || null)} USD
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-dim">Dólar CCL de referencia:</span>
                <span className="font-mono text-text tabular-nums">
                  {fmtPrice(cclPrice || null)} ARS
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-dim">Precio teórico por CEDEAR:</span>
                <span className="font-mono text-teal font-semibold tabular-nums">
                  {fmtPrice(calcEstimatedArsPerCedear || null)} ARS
                </span>
              </div>
              <div className="border-t border-line pt-2 flex justify-between text-[13px]">
                <span className="font-semibold text-text">Cantidad de CEDEARs:</span>
                <span className="font-mono font-bold text-gold text-[15px]">{qtyCedears} u.</span>
              </div>
              <div className="flex justify-between text-[11px] text-dim">
                <span>Acciones equivalentes de USA:</span>
                <span className="font-mono text-text">{equivalentUnderlyingShares.toFixed(3)} acc.</span>
              </div>
              <div className="flex justify-between text-[11px] text-dim">
                <span>Valuación aproximada en USD:</span>
                <span className="font-mono text-teal tabular-nums">{fmtPrice(totalInvestedUsd || null)} USD</span>
              </div>
            </div>
          </div>
          </div>

          {/* Calculadora de Dólar MEP */}
          <div key="calc-mep" className="w-full h-full">
            <div className="bg-card border border-line p-4 sm:p-5 rounded-[6px] w-full h-full flex flex-col space-y-3.5 sm:space-y-4 overflow-y-auto">
              <div className="draggable-handle flex items-center gap-2 border-b border-line pb-3 flex-shrink-0">
                <ArrowRightLeft className="text-teal" size={18} />
                <div>
                  <h3 className="font-semibold text-[15px]">Simulador de Dólar MEP</h3>
                  <p className="text-dim text-[11.5px]">Estimá cuántos dólares recibís en mano al comprar bono AL30.</p>
                </div>
              </div>

            <div>
              <label className="text-[11.5px] text-dim block mb-1">Monto en Pesos a dolarizar</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-dim font-mono">$</span>
                <input
                  type="number"
                  value={mepPesosInput}
                  onChange={(e) => setMepPesosInput(e.target.value)}
                  className="w-full min-h-[42px] sm:min-h-0 bg-bg2 border border-line rounded-[5px] pl-7 pr-3 py-2 text-[16px] sm:text-[13.5px] font-mono tabular-nums focus:outline-none focus:border-gold"
                />
              </div>
            </div>

            <div className="bg-bg2 border border-line p-3.5 rounded-[5px] space-y-2.5 text-[12px]">
              <div className="flex justify-between">
                <span className="text-dim">Cotización Dólar MEP (Bolsa):</span>
                <span className="font-mono text-gold font-semibold tabular-nums">{fmtPrice(mepPrice || null)} ARS</span>
              </div>
              <div className="flex justify-between">
                <span className="text-dim">Arancel / Comisión broker estimada:</span>
                <span className="font-mono text-dim">~0,5%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-dim">Parking requerido:</span>
                <span className="font-mono text-dim">1 día hábil</span>
              </div>
              <div className="border-t border-line pt-2 flex justify-between text-[14px]">
                <span className="font-semibold text-text">Dólares netos estimados:</span>
                <span className="font-mono font-bold text-teal text-[16px] tabular-nums">
                  {fmtPrice(estimatedMepUsd || null, 'US$ ')}
                </span>
              </div>
              <p className="text-[10.5px] text-dim/80 pt-1 leading-relaxed">
                * El cálculo no incluye el riesgo de variación de precio del bono AL30 durante el día de parking regulatorio.
              </p>
            </div>
            </div>
          </div>
        </ModularGrid>
      )}

      {/* Panel lateral con el gráfico interactivo */}
      <DetailPanel asset={selectedAsset} isOpen={!!selectedAsset} onClose={() => setSelectedAsset(null)} />
    </section>
  );
};
