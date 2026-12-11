'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { hierarchy, treemap, treemapSquarify } from 'd3-hierarchy';
import { LayoutGrid, Grid2x2, Layers, SlidersHorizontal } from 'lucide-react';
import {
  HEATMAP_MARKETS,
  HeatmapMarketKey,
  HeatmapUniverseItem,
} from '@/data/heatmapCatalog';
import { useQuotes } from '@/hooks/useQuotes';
import { useTheme } from '@/context/ThemeContext';
import { AssetLogo } from '@/components/common/AssetLogo';
import { ChangeCell, PriceCell } from '@/components/common/PriceCell';
import { DetailPanel } from '@/components/dashboard/DetailPanel';
import { fmtCompact, fmtPct, fmtPrice } from '@/lib/format';
import { ChangeTimeframe } from '@/lib/timeframe';
import { Asset } from '@/types';

type ViewMode = 'map' | 'matrix';
type SizeMode = 'marketCap' | 'equal';

interface EnrichedHeatmapItem extends HeatmapUniverseItem {
  price: number | null;
  change: number | null;
  marketCap: number | null;
  bars: number[];
  weight: number;
}

interface TreeNodeData {
  name: string;
  sector?: string;
  item?: EnrichedHeatmapItem;
  weight?: number;
  children?: TreeNodeData[];
}

const HEATMAP_TIMEFRAMES: Array<{ key: ChangeTimeframe; label: string }> = [
  { key: '24h', label: '1D' },
  { key: '1sem', label: '1sem' },
  { key: '1mes', label: '1 mes' },
  { key: '3meses', label: '3meses' },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getTileStyle(
  change: number | null,
  upHex: string,
  downHex: string,
  isLight: boolean
): { backgroundColor: string; textColor: string; borderColor: string } {
  if (change == null || Math.abs(change) < 0.05) {
    return {
      backgroundColor: isLight ? '#e5e7eb' : '#1b2230',
      textColor: isLight ? '#111827' : '#e9e7df',
      borderColor: isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.08)',
    };
  }

  const intensity = Math.min(Math.max(Math.abs(change) / 4.5, 0.22), 1);
  const [r, g, b] = hexToRgb(change > 0 ? upHex : downHex);
  const alpha = isLight ? 0.25 + intensity * 0.55 : 0.24 + intensity * 0.6;

  return {
    backgroundColor: `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`,
    textColor: isLight && alpha < 0.45 ? '#0f172a' : '#ffffff',
    borderColor: `rgba(${r}, ${g}, ${b}, 0.55)`,
  };
}

export const HeatmapsView: React.FC = () => {
  const { semanticColors, isLight } = useTheme();
  const [marketKey, setMarketKey] = useState<HeatmapMarketKey>('sp500');
  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [sizeMode, setSizeMode] = useState<SizeMode>('marketCap');
  const [timeframe, setTimeframe] = useState<ChangeTimeframe>('24h');
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [hovered, setHovered] = useState<{
    item: EnrichedHeatmapItem;
    x: number;
    y: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 960, h: 620 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, Math.floor(entry.contentRect.width));
        const h = Math.max(460, Math.floor(entry.contentRect.height));
        setDims({ w, h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewMode]);

  const activeMarket = useMemo(
    () => HEATMAP_MARKETS.find((m) => m.key === marketKey) ?? HEATMAP_MARKETS[0],
    [marketKey]
  );

  const symbols = useMemo(
    () => activeMarket.items.map((i) => i.symbol),
    [activeMarket.items]
  );

  const { quotesMap, loading } = useQuotes(symbols, {
    timeframe,
    withSpark: false,
    keepPreviousData: true,
  });

  const enrichedItems: EnrichedHeatmapItem[] = useMemo(() => {
    return activeMarket.items.map((meta) => {
      const q = quotesMap[meta.symbol];
      const cap = q?.marketCap && q.marketCap > 0 ? q.marketCap : meta.fallbackCapB * 1e9;
      return {
        ...meta,
        price: q?.price ?? null,
        change: q?.change ?? null,
        marketCap: cap,
        bars: q?.bars ?? [],
        weight: sizeMode === 'equal' ? 1 : Math.pow(Math.max(cap, 1e8), 0.65),
      };
    });
  }, [activeMarket.items, quotesMap, sizeMode]);

  // Agrupación jerárquica por sector en español para d3-hierarchy treemap
  const sectorMap = useMemo(() => {
    const map = new Map<string, EnrichedHeatmapItem[]>();
    for (const item of enrichedItems) {
      const list = map.get(item.sector) ?? [];
      list.push(item);
      map.set(item.sector, list);
    }
    return map;
  }, [enrichedItems]);

  const treemapResult = useMemo(() => {
    const rootData: TreeNodeData = {
      name: activeMarket.label,
      children: Array.from(sectorMap.entries()).map(([sectorName, items]) => ({
        name: sectorName,
        sector: sectorName,
        children: items.map((item) => ({
          name: item.symbol,
          sector: sectorName,
          item,
          weight: item.weight,
        })),
      })),
    };

    const root = hierarchy<TreeNodeData>(rootData)
      .sum((d) => d.weight ?? 0)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    const layout = treemap<TreeNodeData>()
      .size([dims.w, dims.h])
      .tile(treemapSquarify)
      .paddingOuter(4)
      .paddingTop(22)
      .paddingInner(2);

    const laidOut = layout(root);
    return {
      sectors: laidOut.children ?? [],
      leaves: laidOut.leaves(),
    };
  }, [activeMarket.label, sectorMap, dims.w, dims.h]);

  const openItemDetail = (item: EnrichedHeatmapItem) => {
    setSelectedAsset({
      symbol: item.symbol,
      name: item.name,
      type: item.type,
      price: item.price,
      change: item.change,
      bars: item.bars,
    });
  };

  return (
    <section className="space-y-4">
      {/* Cabecera */}
      <div className="bg-card border border-line rounded-[6px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gold/15 border border-gold/30 text-gold flex items-center justify-center">
            <LayoutGrid size={18} />
          </div>
          <div>
            <h2 className="text-[20px] font-display font-semibold text-text">
              Heatmaps Nativos por Sector
            </h2>
            <p className="text-[12px] text-dim">{activeMarket.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-mono text-dim">
          <span>Motor: d3-hierarchy (Squarified)</span>
          {loading && Object.keys(quotesMap).length === 0 && (
            <span className="px-2 py-0.5 rounded bg-gold/15 text-gold border border-gold/30">
              Sincronizando...
            </span>
          )}
        </div>
      </div>

      {/* Layout Principal: Panel Lateral de Filtros + Lienzo Treemap / Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Panel Lateral de Filtros */}
        <aside className="lg:col-span-3 bg-card border border-line rounded-[6px] p-4 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-line text-[13px] font-semibold text-text">
            <SlidersHorizontal size={14} className="text-gold" />
            <span>Controles del Mapa</span>
          </div>

          {/* Mercado */}
          <div>
            <label className="text-[10.5px] font-mono uppercase tracking-wider text-dim block mb-1.5">
              Mercado
            </label>
            <div className="space-y-1">
              {HEATMAP_MARKETS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMarketKey(m.key)}
                  className={`w-full min-h-[40px] sm:min-h-0 text-left px-2.5 py-1.5 rounded-[5px] border text-[12px] font-mono transition-colors cursor-pointer ${
                    marketKey === m.key
                      ? 'bg-gold text-bg border-gold font-semibold'
                      : 'bg-bg2 border-line text-dim hover:text-text'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Vista */}
          <div>
            <label className="text-[10.5px] font-mono uppercase tracking-wider text-dim block mb-1.5">
              Vista
            </label>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[11.5px]">
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`min-h-[40px] sm:min-h-0 py-1.5 px-2 rounded-[5px] border inline-flex items-center justify-center gap-1 cursor-pointer ${
                  viewMode === 'map'
                    ? 'bg-gold/15 border-gold text-gold font-semibold'
                    : 'bg-bg2 border-line text-dim hover:text-text'
                }`}
              >
                <LayoutGrid size={12} />
                <span>Map (D3)</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('matrix')}
                className={`min-h-[40px] sm:min-h-0 py-1.5 px-2 rounded-[5px] border inline-flex items-center justify-center gap-1 cursor-pointer ${
                  viewMode === 'matrix'
                    ? 'bg-gold/15 border-gold text-gold font-semibold'
                    : 'bg-bg2 border-line text-dim hover:text-text'
                }`}
              >
                <Grid2x2 size={12} />
                <span>Matrix</span>
              </button>
            </div>
          </div>

          {/* Tamaño */}
          <div>
            <label className="text-[10.5px] font-mono uppercase tracking-wider text-dim block mb-1.5">
              Tamaño de Bloques
            </label>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[11.5px]">
              <button
                type="button"
                onClick={() => setSizeMode('marketCap')}
                className={`min-h-[40px] sm:min-h-0 py-1.5 px-2 rounded-[5px] border cursor-pointer ${
                  sizeMode === 'marketCap'
                    ? 'bg-gold/15 border-gold text-gold font-semibold'
                    : 'bg-bg2 border-line text-dim hover:text-text'
                }`}
              >
                Market Cap
              </button>
              <button
                type="button"
                onClick={() => setSizeMode('equal')}
                className={`min-h-[40px] sm:min-h-0 py-1.5 px-2 rounded-[5px] border cursor-pointer ${
                  sizeMode === 'equal'
                    ? 'bg-gold/15 border-gold text-gold font-semibold'
                    : 'bg-bg2 border-line text-dim hover:text-text'
                }`}
              >
                Igualitario
              </button>
            </div>
          </div>

          {/* Temporalidad */}
          <div>
            <label className="text-[10.5px] font-mono uppercase tracking-wider text-dim block mb-1.5">
              Temporalidad
            </label>
            <div className="grid grid-cols-4 gap-1 font-mono text-[11px]">
              {HEATMAP_TIMEFRAMES.map((tf) => (
                <button
                  key={tf.key}
                  type="button"
                  onClick={() => setTimeframe(tf.key)}
                  className={`min-h-[40px] sm:min-h-0 py-1.5 rounded-[5px] border cursor-pointer ${
                    timeframe === tf.key
                      ? 'bg-gold text-bg border-gold font-semibold'
                      : 'bg-bg2 border-line text-dim hover:text-text'
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Lienzo Principal */}
        <div className="lg:col-span-9 bg-card border border-line rounded-[6px] p-3">
          {viewMode === 'map' ? (
            <div
              ref={containerRef}
              onMouseLeave={() => setHovered(null)}
              className="relative w-full h-[580px] sm:h-[640px] bg-bg rounded-[5px] overflow-hidden select-none"
            >
              {/* Contenedores de Sectores (depth === 1) */}
              {treemapResult.sectors.map((secNode) => {
                const w = secNode.x1 - secNode.x0;
                const h = secNode.y1 - secNode.y0;
                if (w < 12 || h < 22) return null;
                return (
                  <div
                    key={secNode.data.name}
                    title={secNode.data.name}
                    style={{
                      left: secNode.x0,
                      top: secNode.y0,
                      width: w,
                      height: h,
                    }}
                    className="absolute border border-line/70 rounded-[4px] bg-bg2/40 pointer-events-none"
                  >
                    {w >= 38 && (
                      <div className="px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-dim truncate">
                        {secNode.data.name}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Hojas de Activos (depth === 2) */}
              {treemapResult.leaves.map((leaf) => {
                const item = leaf.data.item;
                if (!item) return null;
                const w = Math.max(0, leaf.x1 - leaf.x0);
                const h = Math.max(0, leaf.y1 - leaf.y0);
                if (w < 6 || h < 6) return null;

                const style = getTileStyle(
                  item.change,
                  semanticColors.up,
                  semanticColors.down,
                  isLight
                );
                const showTicker = w >= 28 && h >= 18;
                const showChange = w >= 42 && h >= 32;
                const showPrice = w >= 86 && h >= 62;
                const tickerClean = item.symbol.replace('-USD', '').replace('=F', '');

                return (
                  <button
                    key={`${item.sector}-${item.symbol}`}
                    type="button"
                    title={`${item.name} (${tickerClean}) · ${fmtPct(item.change)}`}
                    onClick={() => openItemDetail(item)}
                    onMouseMove={(e) => {
                      const rect = containerRef.current?.getBoundingClientRect();
                      if (!rect) return;
                      setHovered({
                        item,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      });
                    }}
                    style={{
                      left: leaf.x0,
                      top: leaf.y0,
                      width: w,
                      height: h,
                      backgroundColor: style.backgroundColor,
                      color: style.textColor,
                      borderColor: style.borderColor,
                    }}
                    className="absolute border rounded-[3px] flex flex-col items-center justify-center p-0.5 sm:p-1 transition-opacity hover:opacity-90 hover:ring-1 hover:ring-white/60 cursor-pointer overflow-hidden"
                  >
                    {showTicker && (
                      <span
                        className={`font-mono font-bold leading-tight truncate max-w-full ${
                          w >= 110 && h >= 80
                            ? 'text-[14px]'
                            : w >= 52 && h >= 34
                              ? 'text-[11px]'
                              : 'text-[9px]'
                        }`}
                      >
                        {tickerClean}
                      </span>
                    )}
                    {showChange && (
                      <span
                        className={`font-mono opacity-95 leading-tight tabular-nums ${
                          w >= 58 ? 'text-[10.5px]' : 'text-[9px]'
                        }`}
                      >
                        {fmtPct(item.change)}
                      </span>
                    )}
                    {showPrice && item.price != null && (
                      <span className="font-mono text-[9.5px] opacity-80 leading-tight tabular-nums">
                        {fmtPrice(item.price)}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Tooltip Enriquecido */}
              {hovered && (
                <div
                  style={{
                    left: Math.min(hovered.x + 14, Math.max(0, dims.w - 230)),
                    top: Math.min(hovered.y + 14, Math.max(0, dims.h - 135)),
                  }}
                  className="absolute z-30 w-56 bg-card/95 backdrop-blur border border-line rounded-lg p-3 shadow-2xl pointer-events-none text-[11.5px] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-gold">{hovered.item.symbol}</span>
                    <span className="text-[10px] font-mono text-dim">{hovered.item.sector}</span>
                  </div>
                  <div className="text-text font-medium truncate">{hovered.item.name}</div>
                  <div className="flex items-center justify-between pt-1 border-t border-line/60 font-mono">
                    <span className="text-text">{fmtPrice(hovered.item.price)}</span>
                    <ChangeCell change={hovered.item.change} />
                  </div>
                  <div className="flex items-center justify-between text-[10.5px] font-mono text-dim">
                    <span>Cap. ref.:</span>
                    <span>{fmtCompact(hovered.item.marketCap)}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Vista Matrix: Grilla por Sector */
            <div className="space-y-4 max-h-[640px] overflow-y-auto pr-1">
              {Array.from(sectorMap.entries()).map(([sectorName, items]) => (
                <div key={sectorName} className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11.5px] font-mono uppercase tracking-wider text-gold border-b border-line pb-1">
                    <Layers size={12} />
                    <span>{sectorName}</span>
                    <span className="text-dim text-[10px]">({items.length})</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {[...items]
                      .sort((a, b) => (b.change ?? -999) - (a.change ?? -999))
                      .map((item) => (
                        <button
                          key={item.symbol}
                          type="button"
                          onClick={() => openItemDetail(item)}
                          className="p-2.5 rounded-lg bg-bg2 border border-line hover:border-gold/50 transition-colors text-left flex flex-col gap-1 cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <AssetLogo
                                symbol={item.symbol.replace('-USD', '')}
                                name={item.name}
                                type={item.type}
                                size="xs"
                              />
                              <span className="font-mono font-bold text-[12px] text-text truncate">
                                {item.symbol.replace('-USD', '')}
                              </span>
                            </div>
                            <ChangeCell change={item.change} withArrow={false} className="text-[11px]" />
                          </div>
                          <div className="text-[10.5px] text-dim truncate">{item.name}</div>
                          <div className="text-[11px] font-mono text-text">
                            <PriceCell price={item.price} />
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <DetailPanel
        asset={selectedAsset}
        isOpen={!!selectedAsset}
        onClose={() => setSelectedAsset(null)}
      />
    </section>
  );
};
