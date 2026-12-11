'use client';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useQuotes } from '@/hooks/useQuotes';
import { DEFAULT_PINNED, PinnedAsset, SP500_TICKERS, labelFor } from '@/lib/catalog';
import { fmtCompact, fmtPct, fmtPrice } from '@/lib/format';
import { DetailPanel } from '@/components/dashboard/DetailPanel';
import { BolsaNewsCard } from '@/components/dashboard/BolsaNewsCard';
import { TradingViewStockHeatmap } from '@/components/common/TradingViewStockHeatmap';
import { ModularGrid, ModularLayoutItem } from '@/components/common/ModularGrid';
import { AssetLogo } from '@/components/common/AssetLogo';
import { PriceCell, ChangeCell } from '@/components/common/PriceCell';
import { Sparkline } from '@/components/common/Sparkline';
import { TimeframeControl } from '@/components/common/TimeframeHeader';
import { ChangeTimeframe } from '@/lib/timeframe';
import { Asset } from '@/types';
import { SearchResultItem } from '@/app/api/search/route';
import type { ArIndicatorsResponse } from '@/app/api/ar-indicators/route';
import {
  Search,
  Globe,
  Loader2,
  X,
  Layers,
  Gem,
  Landmark,
  ChevronDown,
  ChevronUp,
  Gauge,
} from 'lucide-react';

type SortKey = 'symbol' | 'name' | 'price' | 'change' | 'volume';
type SectorGroup = 'all' | 'mag7' | 'finanzas' | 'consumo_salud' | 'energia_ind';
type PerformanceFilter = 'all' | 'gainers' | 'losers' | 'active' | 'favorites';

const DEFAULT_FAV_STOCKS = ['NVDA', 'AAPL', 'MSFT', 'MELI', 'AMZN', 'GOOGL'];
const INITIAL_CARD_ROWS = 7;

const SECTOR_GROUPS: Array<{
  key: SectorGroup;
  label: string;
  symbols: string[] | null;
}> = [
  { key: 'all', label: 'Todas (S&P 500)', symbols: null },
  {
    key: 'mag7',
    label: 'Mag 7 & IA',
    symbols: [
      'NVDA',
      'AAPL',
      'MSFT',
      'AMZN',
      'GOOGL',
      'META',
      'TSLA',
      'AVGO',
      'AMD',
      'PLTR',
      'ORCL',
      'CRM',
      'NFLX',
      'ADBE',
      'MU',
      'PANW',
      'CRWD',
      'SNOW',
    ],
  },
  {
    key: 'finanzas',
    label: 'Finanzas',
    symbols: ['BRK-B', 'JPM', 'V', 'MA', 'BAC', 'WFC', 'SPGI', 'BLK', 'C', 'SCHW', 'CB', 'PGR'],
  },
  {
    key: 'consumo_salud',
    label: 'Consumo & Salud',
    symbols: [
      'LLY',
      'UNH',
      'JNJ',
      'ABBV',
      'WMT',
      'COST',
      'PG',
      'KO',
      'PEP',
      'HD',
      'MCD',
      'DIS',
      'MRK',
      'TMO',
      'ABT',
      'ISRG',
      'AMGN',
      'PFE',
      'SBUX',
      'BKNG',
      'TJX',
    ],
  },
  {
    key: 'energia_ind',
    label: 'Energía & Ind.',
    symbols: ['XOM', 'CVX', 'COP', 'CAT', 'GE', 'RTX', 'LMT', 'UNP', 'DE', 'BA', 'ETN', 'HON', 'LIN', 'NEE'],
  },
];

const BOLSA_DEFAULT_LAYOUT: ModularLayoutItem[] = [
  { i: 'bolsa-heatmap', x: 0, y: 0, w: 6, h: 15, minW: 4, minH: 10 },
  { i: 'bolsa-sp500', x: 6, y: 0, w: 6, h: 15, minW: 4, minH: 9 },
  { i: 'bolsa-regional', x: 0, y: 15, w: 7, h: 15, minW: 4, minH: 9 },
  { i: 'bolsa-news', x: 7, y: 15, w: 5, h: 15, minW: 4, minH: 9 },
];

// 1. Columna "Oro & Materias Primas" (Commodities)
const COMMODITIES_ITEMS: Array<{ symbol: string; displayName: string; unit: string }> = [
  { symbol: 'GC=F', displayName: 'Oro (Gold Futures)', unit: 'oz' },
  { symbol: 'SI=F', displayName: 'Plata (Silver)', unit: 'oz' },
  { symbol: 'CL=F', displayName: 'Petróleo WTI', unit: 'bbl' },
  { symbol: 'BZ=F', displayName: 'Petróleo Brent', unit: 'bbl' },
  { symbol: 'NG=F', displayName: 'Gas Natural', unit: 'MMBtu' },
  { symbol: 'HG=F', displayName: 'Cobre (Copper)', unit: 'lb' },
  { symbol: 'ZS=F', displayName: 'Soja (Chicago)', unit: 'bu' },
  { symbol: 'ZW=F', displayName: 'Trigo (Wheat)', unit: 'bu' },
  { symbol: 'ZC=F', displayName: 'Maíz (Corn)', unit: 'bu' },
  { symbol: 'PL=F', displayName: 'Platino', unit: 'oz' },
];

// 2. Columna "Mercado Global" (Índices Mundiales, Tasas & Gigantes Internacionales)
const GLOBAL_MARKET_ITEMS: Array<{ symbol: string; displayName: string; region: string }> = [
  { symbol: '^GSPC', displayName: 'S&P 500 Index', region: 'EE.UU.' },
  { symbol: '^IXIC', displayName: 'Nasdaq Composite', region: 'EE.UU.' },
  { symbol: '^DJI', displayName: 'Dow Jones Ind.', region: 'EE.UU.' },
  { symbol: '^TNX', displayName: 'Bono Tesoro US 10Y', region: 'Tasa' },
  { symbol: '^VIX', displayName: 'Índice Volatilidad VIX', region: 'Riesgo' },
  { symbol: 'TSM', displayName: 'TSMC Semiconductores', region: 'Taiwán' },
  { symbol: 'ASML', displayName: 'ASML Holding', region: 'Europa' },
  { symbol: 'BABA', displayName: 'Alibaba Group', region: 'China' },
  { symbol: 'NVO', displayName: 'Novo Nordisk', region: 'Europa' },
  { symbol: 'NU', displayName: 'Nu Holdings (Nubank)', region: 'Brasil' },
  { symbol: 'SHEL', displayName: 'Shell plc', region: 'Reino Unido' },
  { symbol: 'TM', displayName: 'Toyota Motor', region: 'Japón' },
];

// 3. Columna "Argentina" (ADRs & Líderes Nacionales)
const ARGENTINA_MARKET_ITEMS: Array<{ symbol: string; displayName: string; sector: string }> = [
  { symbol: 'MELI', displayName: 'MercadoLibre', sector: 'E-Commerce & Fintech' },
  { symbol: 'YPF', displayName: 'YPF S.A.', sector: 'Petróleo & Vaca Muerta' },
  { symbol: 'GGAL', displayName: 'Grupo Fin. Galicia', sector: 'Bancos' },
  { symbol: 'VIST', displayName: 'Vista Energy', sector: 'Shale Oil & Gas' },
  { symbol: 'PAM', displayName: 'Pampa Energía', sector: 'Energía' },
  { symbol: 'BMA', displayName: 'Banco Macro', sector: 'Bancos' },
  { symbol: 'TGS', displayName: 'Transp. Gas del Sur', sector: 'Gasoductos' },
  { symbol: 'CEPU', displayName: 'Central Puerto', sector: 'Generación Eléctrica' },
  { symbol: 'LOMA', displayName: 'Loma Negra', sector: 'Construcción' },
  { symbol: 'EDN', displayName: 'Edenor', sector: 'Distribución Eléctrica' },
  { symbol: 'SUPV', displayName: 'Grupo Supervielle', sector: 'Bancos' },
  { symbol: 'TEO', displayName: 'Telecom Argentina', sector: 'Telecomunicaciones' },
  { symbol: 'CRESY', displayName: 'Cresud', sector: 'Agro & Real Estate' },
];

interface ArgMacroState {
  riesgoPais: number | null;
  mep: number | null;
  ccl: number | null;
  brechaPct: number | null;
}

export const BolsaView = () => {
  const [sectorGroup, setSectorGroup] = useState<SectorGroup>('all');
  const [perfFilter, setPerfFilter] = useState<PerformanceFilter>('all');
  const [search, setSearch] = useState('');
  const [timeframe, setTimeframe] = useState<ChangeTimeframe>('24h');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'change', dir: -1 });
  const [favStocks, setFavStocks] = useLocalStorage<string[]>('findash:fav_stocks:v1', DEFAULT_FAV_STOCKS);
  const [pinned, setPinned] = useLocalStorage<PinnedAsset[]>('findash:pinned:v1', DEFAULT_PINNED);
  const [selected, setSelected] = useState<Asset | null>(null);

  const [expandCommodities, setExpandCommodities] = useState(false);
  const [expandGlobal, setExpandGlobal] = useState(false);
  const [expandArgentina, setExpandArgentina] = useState(false);

  const [argMacro, setArgMacro] = useState<ArgMacroState>({
    riesgoPais: null,
    mep: null,
    ccl: null,
    brechaPct: null,
  });

  const [globalResults, setGlobalResults] = useState<SearchResultItem[]>([]);
  const [isSearchingGlobal, setIsSearchingGlobal] = useState(false);

  const allTickersList = useMemo(() => {
    const spList = SP500_TICKERS.split(',');
    const commList = COMMODITIES_ITEMS.map((i) => i.symbol);
    const globList = GLOBAL_MARKET_ITEMS.map((i) => i.symbol);
    const argList = ARGENTINA_MARKET_ITEMS.map((i) => i.symbol);
    return Array.from(new Set([...spList, ...commList, ...globList, ...argList]));
  }, []);

  const { quotesMap, loading, error } = useQuotes(allTickersList, {
    timeframe,
    withSpark: true,
    keepPreviousData: true,
  });

  // Carga de indicadores Macro de Argentina desde /api/ar-indicators
  useEffect(() => {
    let cancelled = false;

    fetch('/api/ar-indicators')
      .then((r) => r.json())
      .then((data: ArIndicatorsResponse) => {
        if (cancelled || !data) return;
        setArgMacro({
          riesgoPais: data.riesgoPais ?? null,
          mep: data.dolares?.mep ?? null,
          ccl: data.dolares?.ccl ?? null,
          brechaPct: data.dolares?.brechaMep ?? data.dolares?.brechaCcl ?? null,
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // Búsqueda en vivo en todo el mercado (Yahoo Finance search) con debounce
  useEffect(() => {
    let cancelled = false;
    const q = search.trim();
    if (q.length < 2) {
      queueMicrotask(() => {
        if (cancelled) return;
        setGlobalResults([]);
        setIsSearchingGlobal(false);
      });
      return () => {
        cancelled = true;
      };
    }

    queueMicrotask(() => {
      if (!cancelled) setIsSearchingGlobal(true);
    });

    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .then((data) => {
          if (!cancelled && Array.isArray(data)) {
            const localSymbols = new Set(Object.keys(quotesMap).map((s) => s.toUpperCase()));
            const notInLocal = data.filter((item) => !localSymbols.has(item.symbol.toUpperCase()));
            setGlobalResults(notInLocal);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setIsSearchingGlobal(false);
        });
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, quotesMap]);

  const toggleSort = (key: SortKey) =>
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 1 ? -1 : 1 }
        : { key, dir: key === 'symbol' || key === 'name' ? 1 : -1 }
    );

  const sortArrow = (key: SortKey) =>
    sort.key === key ? (sort.dir === 1 ? '▲' : '▼') : '↕';

  const handlePerfFilterChange = (next: PerformanceFilter) => {
    setPerfFilter(next);
    if (next === 'gainers') {
      setSort({ key: 'change', dir: -1 });
    } else if (next === 'losers') {
      setSort({ key: 'change', dir: 1 });
    } else if (next === 'active') {
      setSort({ key: 'volume', dir: -1 });
    }
  };

  const toggleFavorite = (symbol: string, customLabel?: string) => {
    const existsFav = favStocks.includes(symbol);
    if (existsFav) {
      setFavStocks(favStocks.filter((s) => s !== symbol));
    } else {
      setFavStocks([...favStocks, symbol]);
    }

    const isPinned = pinned.some((p) => p.symbol === symbol);
    if (existsFav && isPinned) {
      setPinned(pinned.filter((p) => p.symbol !== symbol));
    } else if (!existsFav && !isPinned) {
      setPinned([...pinned, { symbol, label: customLabel || labelFor(symbol), type: 'stock' }]);
    }
  };

  // VIX (^VIX) como termómetro de Miedo y Volatilidad en Wall Street
  const vixQuote = quotesMap['^VIX'];
  const vixValue = vixQuote?.price ?? null;
  const vixStatus = useMemo(() => {
    if (vixValue == null) return null;
    if (vixValue < 16) {
      return {
        label: 'Calma / Complacencia',
        dot: 'bg-teal',
        tone: 'text-teal border-teal/30 bg-teal/10',
      };
    }
    if (vixValue < 25) {
      return {
        label: 'Volatilidad Normal',
        dot: 'bg-gold',
        tone: 'text-gold border-gold/30 bg-gold/10',
      };
    }
    return {
      label: 'Miedo / Tensión',
      dot: 'bg-red animate-pulse',
      tone: 'text-red border-red/30 bg-red/10',
    };
  }, [vixValue]);

  // Filas para el Bloque 2 (Principales Acciones & Conjuntos S&P 500): jamás inicializadas con 0
  const sp500Rows = useMemo(() => {
    const activeGroupObj = SECTOR_GROUPS.find((g) => g.key === sectorGroup);
    const allowedSymbols = activeGroupObj?.symbols
      ? activeGroupObj.symbols
      : SP500_TICKERS.split(',');

    const favSet = new Set(favStocks);
    const q = search.trim().toLowerCase();
    const list = [];

    for (const sym of allowedSymbols) {
      const item = quotesMap[sym] ?? {
        symbol: sym,
        name: labelFor(sym),
        price: null,
        change: null,
        changePct: null,
        volume: null,
        bars: [],
      };

      if (perfFilter === 'favorites' && !favSet.has(sym)) continue;
      if (perfFilter === 'gainers' && (item.change == null || item.change <= 0)) continue;
      if (perfFilter === 'losers' && (item.change == null || item.change >= 0)) continue;

      if (q) {
        const matchSym = item.symbol.toLowerCase().includes(q);
        const matchName = (item.name ?? '').toLowerCase().includes(q);
        if (!matchSym && !matchName) continue;
      }
      list.push(item);
    }

    return list.sort((a, b) => {
      if (sort.key === 'symbol') return a.symbol.localeCompare(b.symbol, 'es') * sort.dir;
      if (sort.key === 'name') {
        return (a.name ?? a.symbol).localeCompare(b.name ?? b.symbol, 'es') * sort.dir;
      }
      if (sort.key === 'price') {
        if (a.price == null && b.price == null) return 0;
        if (a.price == null) return 1;
        if (b.price == null) return -1;
        return (a.price - b.price) * sort.dir;
      }
      if (sort.key === 'volume') {
        if (a.volume == null && b.volume == null) return 0;
        if (a.volume == null) return 1;
        if (b.volume == null) return -1;
        return (a.volume - b.volume) * sort.dir;
      }
      if (a.change == null && b.change == null) return 0;
      if (a.change == null) return 1;
      if (b.change == null) return -1;
      return (a.change - b.change) * sort.dir;
    });
  }, [quotesMap, sectorGroup, perfFilter, favStocks, search, sort]);

  // Helper para ordenar cualquiera de las 3 columnas del Bloque 3
  const getSortedMiniColumn = useCallback(
    <T extends { symbol: string; displayName: string }>(items: T[]) => {
      const q = search.trim().toLowerCase();
      const filtered = items
        .map((meta) => {
          const quote = quotesMap[meta.symbol];
          return {
            ...meta,
            price: quote?.price ?? null,
            change: quote?.change ?? null,
            bars: quote?.bars ?? [],
            volume: quote?.volume ?? null,
            marketCap: quote?.marketCap ?? null,
            marketState: quote?.marketState ?? null,
          };
        })
        .filter((row) => {
          if (!q) return true;
          return (
            row.symbol.toLowerCase().includes(q) ||
            row.displayName.toLowerCase().includes(q)
          );
        });

      return filtered.sort((a, b) => {
        if (sort.key === 'symbol' || sort.key === 'name') {
          return a.displayName.localeCompare(b.displayName, 'es') * sort.dir;
        }
        if (sort.key === 'price') {
          if (a.price == null && b.price == null) return 0;
          if (a.price == null) return 1;
          if (b.price == null) return -1;
          return (a.price - b.price) * sort.dir;
        }
        if (sort.key === 'volume') {
          if (a.volume == null && b.volume == null) return 0;
          if (a.volume == null) return 1;
          if (b.volume == null) return -1;
          return (a.volume - b.volume) * sort.dir;
        }
        if (a.change == null && b.change == null) return 0;
        if (a.change == null) return 1;
        if (b.change == null) return -1;
        return (a.change - b.change) * sort.dir;
      });
    },
    [quotesMap, search, sort]
  );

  const commoditiesRows = useMemo(() => getSortedMiniColumn(COMMODITIES_ITEMS), [getSortedMiniColumn]);
  const globalRows = useMemo(() => getSortedMiniColumn(GLOBAL_MARKET_ITEMS), [getSortedMiniColumn]);
  const argentinaRows = useMemo(() => getSortedMiniColumn(ARGENTINA_MARKET_ITEMS), [getSortedMiniColumn]);

  const visibleCommodities = expandCommodities ? commoditiesRows : commoditiesRows.slice(0, INITIAL_CARD_ROWS);
  const visibleGlobal = expandGlobal ? globalRows : globalRows.slice(0, INITIAL_CARD_ROWS);
  const visibleArgentina = expandArgentina ? argentinaRows : argentinaRows.slice(0, INITIAL_CARD_ROWS);

  const isInitialLoading = loading && Object.keys(quotesMap).length === 0;

  const openTickerInDetail = (symbol: string, name: string) => {
    const q = quotesMap[symbol];
    setSelected({
      name: q?.name || name || symbol,
      symbol,
      type: 'stock',
      price: q?.price ?? null,
      change: q?.change ?? null,
      bars: q?.bars ?? [],
    });
  };

  return (
    <section className="space-y-5">
      {/* BARRA SUPERIOR: Título + Termómetro VIX (^VIX) + Buscador Global Universal */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 bg-card border border-line rounded-[6px] p-4 shadow-sm">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-[20px] font-display font-semibold text-text">
              Bolsa &amp; Materias Primas
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-gold/15 text-gold border border-gold/30">
              Wall St · Global · BYMA
            </span>

            {/* Chip de Volatilidad & Sentimiento Wall St (VIX ^VIX) */}
            <button
              type="button"
              onClick={() => openTickerInDetail('^VIX', 'Índice Volatilidad VIX')}
              title="Termómetro de Miedo y Volatilidad de Wall Street (CBOE VIX)"
              className={`inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-2.5 py-0.5 rounded text-[11px] font-mono border transition-colors cursor-pointer ${
                vixStatus ? vixStatus.tone : 'bg-bg2 border-line text-dim'
              }`}
            >
              <Gauge size={12} />
              {vixStatus && <span className={`w-1.5 h-1.5 rounded-full ${vixStatus.dot}`} />}
              <span>VIX:</span>
              {vixValue != null && vixStatus ? (
                <>
                  <b className="font-semibold tabular-nums">
                    {fmtPrice(vixValue, '')}
                  </b>
                  <span className="opacity-85">· {vixStatus.label}</span>
                </>
              ) : (
                <span className="inline-block h-3.5 w-20 animate-pulse rounded bg-line/40" />
              )}
            </button>
          </div>
          <p className="text-[12px] text-dim mt-0.5">
            Mapa de calor sectorial S&amp;P 500, conjuntos líderes, materias primas, índices globales, ADRs argentinos y calendario Quartr.
          </p>
        </div>

        {/* Input de búsqueda universal */}
        <div className="relative w-full lg:w-80">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar acción o ticker mundial"
            placeholder="Buscar acción o ticker (NVDA, YPF)..."
            className="bg-bg2 border border-line text-text pl-9 pr-10 py-1.5 rounded-lg text-[16px] sm:text-[12.5px] w-full min-h-[40px] sm:min-h-0 focus:outline-none focus:border-gold transition-colors placeholder-dim/60"
          />
          {isSearchingGlobal ? (
            <Loader2 size={13} className="absolute right-3 top-1/2 -translate-y-1/2 text-gold animate-spin" />
          ) : search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-1 sm:right-2.5 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center text-dim hover:text-text cursor-pointer"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>
      </div>

      {/* Grilla Modular Redimensionable: Heatmap, Principales Acciones, Panel Triple y Noticias */}
      <ModularGrid layoutId="bolsa" defaultLayout={BOLSA_DEFAULT_LAYOUT} rowHeight={32}>
        {/* BLOQUE 1: Mapa de Calor de Acciones */}
        <div key="bolsa-heatmap" className="w-full h-full">
          <TradingViewStockHeatmap />
        </div>

        {/* BLOQUE 2: Principales Acciones & Conjuntos al estilo S&P 500 */}
        <div key="bolsa-sp500" className="w-full h-full">
          <div className="bg-card border border-line rounded-[6px] p-3.5 flex flex-col w-full h-full shadow-sm">
            {/* Cabecera del Panel */}
            <div className="draggable-handle flex items-center justify-between pb-2 border-b border-line gap-2 flex-wrap flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-gold/15 text-gold border border-gold/30 flex items-center justify-center">
                  <Layers size={14} />
                </div>
                <h3 className="text-[13.5px] font-semibold text-text flex items-center gap-2 flex-wrap">
                  <span>Principales Acciones &amp; Conjuntos</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-bg2 border border-line text-dim whitespace-nowrap shrink-0 tabular-nums">
                    {`${sp500Rows.length} activos`}
                  </span>
                </h3>
              </div>

              {error && <span className="text-[11px] text-red font-mono">{error}</span>}
            </div>

            {/* Píldoras de Sectores */}
            <div className="flex items-center gap-1.5 pt-2 pb-1.5 overflow-x-auto no-scrollbar flex-shrink-0">
              {SECTOR_GROUPS.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setSectorGroup(g.key)}
                  className={`min-h-[40px] sm:min-h-0 px-2.5 py-1 rounded-[5px] text-[11px] font-mono whitespace-nowrap border transition-colors cursor-pointer ${
                    sectorGroup === g.key
                      ? 'bg-gold text-bg border-gold font-semibold'
                      : 'bg-bg2 text-dim border-line hover:text-text'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {/* Sub-tabs de Rendimiento */}
            <div className="flex items-center gap-1.5 pb-2 border-b border-line/60 overflow-x-auto no-scrollbar flex-shrink-0">
              {(
                [
                  { key: 'all', label: 'Todas' },
                  { key: 'gainers', label: '🔥 Top Ganadoras' },
                  { key: 'losers', label: '🩸 Top Perdedoras' },
                  { key: 'active', label: '⚡ Más Activas' },
                  { key: 'favorites', label: `⭐ Mis Favoritas (${favStocks.length})` },
                ] as const
              ).map((pf) => (
                <button
                  key={pf.key}
                  type="button"
                  onClick={() => handlePerfFilterChange(pf.key)}
                  className={`min-h-[40px] sm:min-h-0 px-2.5 sm:px-2 py-0.5 rounded-[4px] text-[10.5px] font-mono whitespace-nowrap border transition-colors cursor-pointer ${
                    perfFilter === pf.key
                      ? 'bg-teal/15 text-teal border-teal/40 font-semibold'
                      : 'bg-bg/60 text-dim border-line/70 hover:text-text'
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            {/* Tabla Scrolleable de Principales Acciones (Cero "$0,00" inicial con <PriceCell/> y <ChangeCell/>) */}
            <div className="flex-1 overflow-y-auto overflow-x-auto pr-0.5 min-h-0">
              <table className="w-full text-left text-[12px] border-collapse min-w-0 sm:min-w-[340px]">
                <thead className="sticky top-0 bg-card z-20">
                  <tr className="border-b border-line text-dim font-medium text-[10.5px] uppercase tracking-wider">
                    <th
                      onClick={() => toggleSort('symbol')}
                      className={`py-2 px-1.5 sm:px-2 cursor-pointer select-none hover:text-text whitespace-nowrap ${
                        sort.key === 'symbol' ? 'text-gold' : ''
                      }`}
                    >
                      Activo <span className="text-[9px] ml-0.5">{sortArrow('symbol')}</span>
                    </th>
                    <th
                      onClick={() => toggleSort('price')}
                      className={`py-2 px-1.5 sm:px-2 text-right cursor-pointer select-none hover:text-text whitespace-nowrap ${
                        sort.key === 'price' ? 'text-gold' : ''
                      }`}
                    >
                      Precio <span className="text-[9px] ml-0.5">{sortArrow('price')}</span>
                    </th>
                    <th className="py-2 px-1.5 sm:px-2 text-right whitespace-nowrap">
                      <TimeframeControl
                        timeframe={timeframe}
                        onTimeframeChange={setTimeframe}
                        sortActive={sort.key === 'change'}
                        sortDir={sort.dir}
                        onSortClick={() => toggleSort('change')}
                        align="right"
                        mode="stock"
                      />
                    </th>
                    <th
                      onClick={() => toggleSort('volume')}
                      className={`hidden sm:table-cell py-2 px-2 text-right cursor-pointer select-none hover:text-text whitespace-nowrap ${
                        sort.key === 'volume' ? 'text-gold' : ''
                      }`}
                    >
                      Volumen <span className="text-[9px] ml-0.5">{sortArrow('volume')}</span>
                    </th>
                    <th className="hidden md:table-cell py-2 px-2 text-center whitespace-nowrap">Gráfico</th>
                    <th className="py-2 px-1 text-center w-9 sm:w-7 whitespace-nowrap">★</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/40">
                  {sp500Rows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-dim text-[12px]">
                        No hay acciones que coincidan con el filtro seleccionado.
                      </td>
                    </tr>
                  ) : (
                    sp500Rows.map((q) => {
                      const isFav = favStocks.includes(q.symbol);

                      return (
                        <tr
                          key={q.symbol}
                          onClick={() =>
                            setSelected({
                              name: q.name || q.symbol,
                              symbol: q.symbol,
                              type: 'stock',
                              price: q.price,
                              change: q.change,
                              bars: q.bars ?? [],
                            })
                          }
                          className="cursor-pointer hover:bg-bg2/70 transition-colors group"
                        >
                          <td className="py-2 px-1.5 sm:px-2">
                            <div className="flex items-center gap-1.5 sm:gap-2">
                              <AssetLogo
                                symbol={q.symbol}
                                name={q.name ?? undefined}
                                type="stock"
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="font-mono font-bold text-text group-hover:text-gold transition-colors leading-tight">
                                  {q.symbol}
                                </div>
                                <span className="text-[10.5px] text-dim block truncate max-w-[92px] sm:max-w-[125px]">
                                  {q.name || '—'}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="py-2 px-1.5 sm:px-2 text-right font-medium text-text tabular-nums whitespace-nowrap">
                            <PriceCell price={q.price} loading={isInitialLoading} />
                          </td>

                          <td className="py-2 px-1.5 sm:px-2 text-right tabular-nums whitespace-nowrap">
                            <ChangeCell change={q.change} loading={isInitialLoading} />
                          </td>

                          <td className="hidden sm:table-cell py-2 px-2 text-right font-mono text-dim text-[11px] tabular-nums whitespace-nowrap">
                            {isInitialLoading && q.volume == null ? (
                              <span className="inline-block h-3.5 w-10 animate-pulse rounded bg-line/40" />
                            ) : (
                              fmtCompact(q.volume)
                            )}
                          </td>

                          <td className="hidden md:table-cell py-2 px-2 text-center">
                            <div className="w-[64px] h-[20px] mx-auto">
                              <Sparkline
                                data={q.bars ?? []}
                                change={q.change ?? 0}
                                width={64}
                                height={20}
                              />
                            </div>
                          </td>

                          <td
                            className="py-1 sm:py-2 px-0.5 sm:px-1 text-center"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(q.symbol, q.name || q.symbol);
                            }}
                          >
                            <button
                              type="button"
                              aria-label={isFav ? `Quitar ${q.symbol} de favoritas` : `Agregar ${q.symbol} a favoritas`}
                              title={isFav ? 'Quitar de Mis Favoritas' : 'Agregar a Mis Favoritas'}
                              className={`min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center text-[14px] transition-transform active:scale-125 cursor-pointer ${
                                isFav ? 'text-gold' : 'text-dim hover:text-text'
                              }`}
                            >
                              {isFav ? '★' : '☆'}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}

                  {/* Resultados Globales en Vivo cuando el usuario busca cualquier ticker fuera de la lista */}
                  {search.trim().length >= 2 && globalResults.length > 0 && (
                    <>
                      <tr className="bg-bg2/90 border-t border-line">
                        <td
                          colSpan={6}
                          className="py-1.5 px-2 text-[10px] font-mono text-gold uppercase tracking-wider"
                        >
                          <span className="flex items-center gap-1.5 font-semibold">
                            <Globe size={11} />
                            Resultados globales en Yahoo Finance ({globalResults.length})
                          </span>
                        </td>
                      </tr>
                      {globalResults.map((r) => {
                        const isFav = favStocks.includes(r.symbol);

                        return (
                          <tr
                            key={r.symbol}
                            onClick={() =>
                              setSelected({
                                name: r.name || r.symbol,
                                symbol: r.symbol,
                                type: r.type === 'crypto' ? 'crypto' : 'stock',
                                price: r.price ?? null,
                                change: r.change ?? null,
                                bars: [],
                              })
                            }
                            className="cursor-pointer hover:bg-bg2/80 transition-colors bg-card/40"
                          >
                            <td className="py-2 px-1.5 sm:px-2">
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <AssetLogo symbol={r.symbol} name={r.name} type="stock" size="sm" />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1">
                                    <span className="font-mono font-bold text-text">{r.symbol}</span>
                                    {r.exchange && (
                                      <span className="text-[9px] font-mono px-1 rounded bg-bg border border-line text-dim">
                                        {r.exchange}
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[10px] text-dim block truncate max-w-[90px] sm:max-w-[120px]">
                                    {r.name}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="py-2 px-1.5 sm:px-2 text-right font-medium tabular-nums whitespace-nowrap">
                              <PriceCell price={r.price} />
                            </td>
                            <td className="py-2 px-1.5 sm:px-2 text-right tabular-nums whitespace-nowrap">
                              <ChangeCell change={r.change} />
                            </td>
                            <td className="hidden sm:table-cell py-2 px-2 text-right text-dim tabular-nums">—</td>
                            <td className="hidden md:table-cell py-2 px-2 text-center text-dim">—</td>
                            <td
                              className="py-1 sm:py-2 px-0.5 sm:px-1 text-center"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(r.symbol, r.name || r.symbol);
                              }}
                            >
                              <button
                                type="button"
                                aria-label={isFav ? `Quitar ${r.symbol} de favoritas` : `Agregar ${r.symbol} a favoritas`}
                                className={`min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center text-[14px] cursor-pointer ${
                                  isFav ? 'text-gold' : 'text-dim hover:text-text'
                                }`}
                              >
                                {isFav ? '★' : '☆'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* BLOQUE 3: Panel Triple en Paralelo (Commodities | Global | Argentina) */}
        <div key="bolsa-regional" className="w-full h-full">
          <div className="bg-card border border-line rounded-[6px] p-3.5 flex flex-col w-full h-full shadow-sm">
            {/* Barra de control compartida para las 3 columnas */}
            <div className="draggable-handle flex items-center justify-between pb-2 mb-2 border-b border-line gap-2 flex-wrap flex-shrink-0">
              <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-wider text-dim">
                <button
                  type="button"
                  onClick={() => toggleSort('name')}
                  className={`min-h-[40px] sm:min-h-0 hover:text-text transition-colors cursor-pointer ${
                    sort.key === 'name' || sort.key === 'symbol' ? 'text-gold font-semibold' : ''
                  }`}
                >
                  Activo <span className="text-[9px] ml-0.5">{sortArrow('name')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleSort('price')}
                  className={`min-h-[40px] sm:min-h-0 hover:text-text transition-colors cursor-pointer ${
                    sort.key === 'price' ? 'text-gold font-semibold' : ''
                  }`}
                >
                  Precio <span className="text-[9px] ml-0.5">{sortArrow('price')}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10.5px] font-mono text-dim hidden sm:inline">Rango:</span>
                <TimeframeControl
                  timeframe={timeframe}
                  onTimeframeChange={setTimeframe}
                  sortActive={sort.key === 'change'}
                  sortDir={sort.dir}
                  onSortClick={() => toggleSort('change')}
                  align="right"
                  mode="stock"
                />
              </div>
            </div>

            {/* Grilla de 3 Columnas Verticales Lado a Lado */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
              {/* COLUMNA 1: Oro & Materias Primas */}
              <div className="bg-bg2/60 border border-line rounded-[6px] flex flex-col overflow-hidden">
                <div className="px-3 py-2 bg-bg2 border-b border-line flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Gem size={13} className="text-gold" />
                    <h4 className="text-[12px] font-semibold text-text">Oro &amp; Materias Primas</h4>
                  </div>
                  <span className="text-[9.5px] font-mono text-dim">{commoditiesRows.length}</span>
                </div>

                <div className="divide-y divide-line/40 px-1">
                  {visibleCommodities.map((item) => (
                    <div
                      key={item.symbol}
                      onClick={() =>
                        setSelected({
                          name: item.displayName,
                          symbol: item.symbol,
                          type: 'stock',
                          price: item.price,
                          change: item.change,
                          bars: item.bars,
                        })
                      }
                      className="flex items-center justify-between py-1.5 px-1.5 hover:bg-card/80 rounded transition-colors cursor-pointer group gap-1.5"
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <AssetLogo symbol={item.symbol} name={item.displayName} type="stock" size="sm" />
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-semibold text-text group-hover:text-gold transition-colors truncate">
                            {item.displayName}
                          </div>
                          <span className="text-[9.5px] font-mono text-dim block">
                            {item.symbol.replace('=F', '')} · {item.unit}
                          </span>
                        </div>
                      </div>

                      <div className="w-[44px] h-[18px] flex-shrink-0 hidden 2xl:block">
                        <Sparkline
                          data={item.bars ?? []}
                          change={item.change ?? 0}
                          width={44}
                          height={18}
                        />
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="text-[11px] font-medium text-text">
                          <PriceCell price={item.price} loading={isInitialLoading} />
                        </div>
                        <div className="text-[10px]">
                          <ChangeCell change={item.change} loading={isInitialLoading} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {commoditiesRows.length > INITIAL_CARD_ROWS && (
                  <button
                    type="button"
                    onClick={() => setExpandCommodities((prev) => !prev)}
                    className="w-full min-h-[40px] sm:min-h-0 py-2 px-3 bg-bg2/90 hover:bg-bg2 border-t border-line text-[11px] font-mono text-gold hover:text-text flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    {expandCommodities ? (
                      <>
                        <span>Mostrar menos</span>
                        <ChevronUp size={12} />
                      </>
                    ) : (
                      <>
                        <span>Ver todos ({commoditiesRows.length})</span>
                        <ChevronDown size={12} />
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* COLUMNA 2: Mercado Global (Índices, Bonos & Internacionales) */}
              <div className="bg-bg2/60 border border-line rounded-[6px] flex flex-col overflow-hidden">
                <div className="px-3 py-2 bg-bg2 border-b border-line flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Globe size={13} className="text-teal" />
                    <h4 className="text-[12px] font-semibold text-text">Mercado Global</h4>
                  </div>
                  <span className="text-[9.5px] font-mono text-dim">{globalRows.length}</span>
                </div>

                <div className="divide-y divide-line/40 px-1">
                  {visibleGlobal.map((item) => (
                    <div
                      key={item.symbol}
                      onClick={() =>
                        setSelected({
                          name: item.displayName,
                          symbol: item.symbol,
                          type: 'stock',
                          price: item.price,
                          change: item.change,
                          bars: item.bars,
                        })
                      }
                      className="flex items-center justify-between py-1.5 px-1.5 hover:bg-card/80 rounded transition-colors cursor-pointer group gap-1.5"
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <AssetLogo symbol={item.symbol} name={item.displayName} type="stock" size="sm" />
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-semibold text-text group-hover:text-gold transition-colors truncate">
                            {item.displayName}
                          </div>
                          <span className="text-[9.5px] font-mono text-dim block">
                            {item.symbol} · <span className="text-gold/90">{item.region}</span>
                          </span>
                        </div>
                      </div>

                      <div className="w-[44px] h-[18px] flex-shrink-0 hidden 2xl:block">
                        <Sparkline
                          data={item.bars ?? []}
                          change={item.change ?? 0}
                          width={44}
                          height={18}
                        />
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="text-[11px] font-medium text-text">
                          <PriceCell
                            price={item.price}
                            currency={item.symbol === '^TNX' ? '' : '$'}
                            suffix={item.symbol === '^TNX' ? '%' : ''}
                            loading={isInitialLoading}
                          />
                        </div>
                        <div className="text-[10px]">
                          <ChangeCell change={item.change} loading={isInitialLoading} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {globalRows.length > INITIAL_CARD_ROWS && (
                  <button
                    type="button"
                    onClick={() => setExpandGlobal((prev) => !prev)}
                    className="w-full min-h-[40px] sm:min-h-0 py-2 px-3 bg-bg2/90 hover:bg-bg2 border-t border-line text-[11px] font-mono text-gold hover:text-text flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    {expandGlobal ? (
                      <>
                        <span>Mostrar menos</span>
                        <ChevronUp size={12} />
                      </>
                    ) : (
                      <>
                        <span>Ver todos ({globalRows.length})</span>
                        <ChevronDown size={12} />
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* COLUMNA 3: Argentina (ADRs & Header Macro desde /api/ar-indicators) */}
              <div className="bg-bg2/60 border border-line rounded-[6px] flex flex-col overflow-hidden">
                <div className="px-3 py-2 bg-bg2 border-b border-line flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Landmark size={13} className="text-gold" />
                    <h4 className="text-[12px] font-semibold text-text">Argentina (ADRs)</h4>
                  </div>
                  <span className="text-[9.5px] font-mono text-dim">{argentinaRows.length}</span>
                </div>

                {/* Header Macro en Tiempo Real: Riesgo País, Dólar MEP, Dólar CCL y Brecha % */}
                <div className="grid grid-cols-2 gap-1 p-1.5 bg-card/70 border-b border-line text-[9.5px] font-mono">
                  <div className="px-2 py-1 rounded bg-bg2 border border-line/60 flex flex-col gap-0.5">
                    <span className="text-dim whitespace-nowrap">Riesgo País</span>
                    <b className="text-gold tabular-nums text-[10.5px] whitespace-nowrap">
                      {argMacro.riesgoPais != null ? (
                        `${argMacro.riesgoPais.toLocaleString('es-AR')} pb`
                      ) : (
                        <span className="inline-block h-3 w-10 animate-pulse rounded bg-line/40" />
                      )}
                    </b>
                  </div>
                  <div className="px-2 py-1 rounded bg-bg2 border border-line/60 flex flex-col gap-0.5">
                    <span className="text-dim whitespace-nowrap">Dólar MEP</span>
                    <b className="text-text tabular-nums text-[10.5px] whitespace-nowrap">
                      {argMacro.mep != null ? (
                        fmtPrice(argMacro.mep)
                      ) : (
                        <span className="inline-block h-3 w-12 animate-pulse rounded bg-line/40" />
                      )}
                    </b>
                  </div>
                  <div className="px-2 py-1 rounded bg-bg2 border border-line/60 flex flex-col gap-0.5">
                    <span className="text-dim whitespace-nowrap">Dólar CCL</span>
                    <b className="text-text tabular-nums text-[10.5px] whitespace-nowrap">
                      {argMacro.ccl != null ? (
                        fmtPrice(argMacro.ccl)
                      ) : (
                        <span className="inline-block h-3 w-12 animate-pulse rounded bg-line/40" />
                      )}
                    </b>
                  </div>
                  <div className="px-2 py-1 rounded bg-bg2 border border-line/60 flex flex-col gap-0.5">
                    <span className="text-dim whitespace-nowrap">Brecha</span>
                    <b className="text-teal tabular-nums text-[10.5px] whitespace-nowrap">
                      {argMacro.brechaPct != null ? (
                        fmtPct(argMacro.brechaPct)
                      ) : (
                        <span className="inline-block h-3 w-10 animate-pulse rounded bg-line/40" />
                      )}
                    </b>
                  </div>
                </div>

                <div className="divide-y divide-line/40 px-1">
                  {visibleArgentina.map((item) => (
                    <div
                      key={item.symbol}
                      onClick={() =>
                        setSelected({
                          name: item.displayName,
                          symbol: item.symbol,
                          type: 'stock',
                          price: item.price,
                          change: item.change,
                          bars: item.bars,
                        })
                      }
                      className="flex items-center justify-between py-1.5 px-1.5 hover:bg-card/80 rounded transition-colors cursor-pointer group gap-1.5"
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <AssetLogo symbol={item.symbol} name={item.displayName} type="stock" size="sm" />
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-semibold text-text group-hover:text-gold transition-colors truncate">
                            {item.symbol}{' '}
                            <span className="font-normal text-dim text-[10px]">
                              · {item.displayName}
                            </span>
                          </div>
                          <span className="text-[9.5px] font-mono text-dim block truncate">
                            {item.sector}
                          </span>
                        </div>
                      </div>

                      <div className="w-[44px] h-[18px] flex-shrink-0 hidden 2xl:block">
                        <Sparkline
                          data={item.bars ?? []}
                          change={item.change ?? 0}
                          width={44}
                          height={18}
                        />
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="text-[11px] font-medium text-text">
                          <PriceCell price={item.price} loading={isInitialLoading} />
                        </div>
                        <div className="text-[10px]">
                          <ChangeCell change={item.change} loading={isInitialLoading} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {argentinaRows.length > INITIAL_CARD_ROWS && (
                  <button
                    type="button"
                    onClick={() => setExpandArgentina((prev) => !prev)}
                    className="w-full min-h-[40px] sm:min-h-0 py-2 px-3 bg-bg2/90 hover:bg-bg2 border-t border-line text-[11px] font-mono text-gold hover:text-text flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    {expandArgentina ? (
                      <>
                        <span>Mostrar menos</span>
                        <ChevronUp size={12} />
                      </>
                    ) : (
                      <>
                        <span>Ver todos ({argentinaRows.length})</span>
                        <ChevronDown size={12} />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
          </div>
        </div>

        {/* BLOQUE 4: Noticias / Balances (Quartr) / Habló X Persona */}
        <div key="bolsa-news" className="w-full h-full">
          <BolsaNewsCard onSelectTicker={openTickerInDetail} />
        </div>
      </ModularGrid>

      {/* Modal Central de Detalle al hacer clic en cualquier activo de cualquiera de los bloques */}
      <DetailPanel asset={selected} isOpen={!!selected} onClose={() => setSelected(null)} />
    </section>
  );
};
