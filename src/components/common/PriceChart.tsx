'use client';
import React, { useEffect, useRef } from 'react';
import { createChart, ColorType, AreaSeries, CandlestickSeries, IChartApi, Time } from 'lightweight-charts';
import { useSeriesData, CandlePoint } from '@/hooks/useSeriesData';
import { AssetType, SeriesPoint } from '@/types';
import { getTradingViewUrl } from '@/lib/tradingview';
import { formatPrice } from '@/lib/format';
import { useTheme } from '@/context/ThemeContext';

interface PriceChartProps {
  symbol?: string;
  type?: AssetType;
  chartType: 'area' | 'velas';
  height?: number;
  className?: string;
  points?: SeriesPoint[];
  candles?: CandlePoint[];
  loading?: boolean;
  error?: string | null;
  compact?: boolean;
  days?: number;
}

export const PriceChart = ({
  symbol,
  type,
  chartType,
  height = 280,
  className,
  points: pointsProp,
  candles: candlesProp,
  loading: loadingProp,
  error: errorProp,
  compact,
  days = 90, // Por defecto todos los gráficos parten desde 3 meses (90 días)
}: PriceChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { config: themeConfig, isLight, semanticColors } = useTheme();

  const useExternal = Array.isArray(pointsProp) && Array.isArray(candlesProp);
  const fetched = useSeriesData(useExternal ? undefined : symbol, type);

  const points = useExternal ? (pointsProp as SeriesPoint[]) : fetched.points.slice(-days);
  const candles = useExternal ? (candlesProp as CandlePoint[]) : fetched.candles.slice(-days);
  const loading = useExternal ? !!loadingProp : fetched.loading;
  const error = useExternal ? (errorProp ?? null) : fetched.error;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const css = getComputedStyle(document.documentElement);
    const cardBg = css.getPropertyValue('--card').trim() || (isLight ? '#ffffff' : '#161b25');
    const dimColor = css.getPropertyValue('--dim').trim() || (isLight ? '#4b5563' : '#8d97a8');
    const lineColor = css.getPropertyValue('--line').trim() || (isLight ? '#d6dce6' : '#262d3b');
    const gridColor = isLight ? '#e5e7eb' : '#202632';
    const upHex = semanticColors.up;
    const downHex = semanticColors.down;

    const chart: IChartApi = createChart(el, {
      layout: {
        background: { type: ColorType.Solid, color: cardBg },
        textColor: dimColor,
        attributionLogo: false,
      },
      localization: {
        priceFormatter: (p: number) => formatPrice(p),
      },
      width: el.clientWidth || 360,
      height,
      grid: { vertLines: { color: gridColor }, horzLines: { color: gridColor } },
      rightPriceScale: { borderColor: lineColor },
      timeScale: { borderColor: lineColor, rightOffset: 0 },
      crosshair: { mode: 0 },
    });

    const dataLength = chartType === 'area' ? points.length : candles.length;

    const series =
      chartType === 'area'
        ? chart.addSeries(AreaSeries, {
            lineColor: upHex,
            topColor: isLight ? 'rgba(15,118,110,0.22)' : 'rgba(79,199,189,0.35)',
            bottomColor: 'rgba(79,199,189,0)',
            lineWidth: 2,
          })
        : chart.addSeries(CandlestickSeries, {
            upColor: upHex,
            downColor: downHex,
            borderVisible: false,
            wickUpColor: upHex,
            wickDownColor: downHex,
          });

    if (chartType === 'area') {
      if (points.length > 0) {
        series.setData(points.map((p) => ({ time: p.time as Time, value: p.value })) as never);
      }
    } else if (candles.length > 0) {
      series.setData(
        candles.map((c) => ({
          time: c.time as Time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        })) as never
      );
    }

    const priceFmt = (v: number) => formatPrice(v);
    const legend = document.createElement('div');
    legend.className =
      'absolute top-1.5 left-2 z-[4] text-[10.5px] px-1.5 py-0.5 rounded-[4px] bg-bg2/90 border border-line text-dim pointer-events-none hidden';
    el.appendChild(legend);

    const fmtTime = (t: Time): string => {
      if (typeof t === 'number') {
        return new Date(t * 1000).toLocaleString('es-AR', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
      }
      if (typeof t === 'string') return t;
      if (t && typeof t === 'object' && 'year' in t) {
        return `${t.year}-${String(t.month).padStart(2, '0')}-${String(t.day).padStart(2, '0')}`;
      }
      return '';
    };

    chart.subscribeCrosshairMove((param) => {
      if (!param.time) {
        legend.classList.add('hidden');
        return;
      }
      const raw: unknown = param.seriesData?.get(series);
      if (!raw || typeof raw !== 'object') {
        legend.classList.add('hidden');
        return;
      }
      const d = raw as {
        value?: unknown;
        open?: unknown;
        high?: unknown;
        low?: unknown;
        close?: unknown;
      };
      if (typeof d.value === 'number') {
        legend.textContent = `${fmtTime(param.time)} · $${priceFmt(d.value)}`;
      } else if (
        typeof d.close === 'number' &&
        typeof d.open === 'number' &&
        typeof d.high === 'number' &&
        typeof d.low === 'number'
      ) {
        const up = d.close >= d.open;
        legend.innerHTML = `<span class="${up ? 'text-teal' : 'text-red'}">${fmtTime(param.time)} · A $${priceFmt(
          d.open
        )} · M $${priceFmt(d.high)} · m $${priceFmt(d.low)} · C $${priceFmt(d.close)}</span>`;
      } else {
        legend.classList.add('hidden');
        return;
      }
      legend.classList.remove('hidden');
    });

    if (dataLength > 0) chart.timeScale().fitContent();

    // Never let the newest data go past the middle of the visible chart
    let clamping = false;
    const lastIndex = Math.max(dataLength - 1, 0);
    const onRangeChange = (range: { from: number; to: number } | null) => {
      if (clamping || !range || dataLength === 0) return;
      const span = range.to - range.from;
      const maxTo = lastIndex + span / 2;
      if (range.to > maxTo) {
        clamping = true;
        chart.timeScale().setVisibleLogicalRange({ from: maxTo - span, to: maxTo });
        clamping = false;
      }
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(onRangeChange);

    // Drag-to-zoom: drag a selection box to zoom into that area
    let startX: number | null = null;
    let selecting = false;
    const overlay = document.createElement('div');
    overlay.style.position = 'absolute';
    overlay.style.top = '0';
    overlay.style.bottom = '26px';
    overlay.style.background = 'rgba(79,199,189,0.15)';
    overlay.style.borderLeft = '1px solid #4fc7bd';
    overlay.style.borderRight = '1px solid #4fc7bd';
    overlay.style.pointerEvents = 'none';
    overlay.style.display = 'none';
    overlay.style.zIndex = '5';
    el.appendChild(overlay);

    const plotWidth = () => el.clientWidth - chart.priceScale('right').width();

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      if (x > plotWidth()) return;
      startX = x;
      selecting = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (startX == null) return;
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(plotWidth(), e.clientX - rect.left));

      if (!selecting && Math.abs(x - startX) > 6) {
        selecting = true;
        chart.applyOptions({ handleScroll: false, handleScale: false });
      }
      if (selecting) {
        const left = Math.min(startX, x);
        const width = Math.abs(x - startX);
        overlay.style.left = `${left}px`;
        overlay.style.width = `${width}px`;
        overlay.style.display = 'block';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (startX == null) return;
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(plotWidth(), e.clientX - rect.left));

      if (selecting) {
        chart.applyOptions({ handleScroll: true, handleScale: true });
        const ts = chart.timeScale();
        const a = ts.coordinateToLogical(Math.min(startX, x));
        const b = ts.coordinateToLogical(Math.max(startX, x));
        if (a != null && b != null && b - a >= 2) {
          ts.setVisibleLogicalRange({ from: a, to: b });
        }
      }

      overlay.style.display = 'none';
      startX = null;
      selecting = false;
    };

    const onDoubleClick = () => chart.timeScale().fitContent();

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    el.addEventListener('dblclick', onDoubleClick);

    const observer = new ResizeObserver(() => {
      if (el.clientWidth) chart.applyOptions({ width: el.clientWidth });
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(onRangeChange);
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('dblclick', onDoubleClick);
      overlay.remove();
      legend.remove();
      chart.remove();
    };
  }, [chartType, points, candles, height, isLight, semanticColors.up, semanticColors.down, themeConfig.theme]);

  return (
    <div className={`relative ${className ?? ''}`}>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center text-dim text-[12px] z-10">
          Cargando gráfico...
        </div>
      )}
      {!loading && error && (
        <div className="absolute inset-0 flex items-center justify-center text-dim text-[12px] z-10">
          {error}
        </div>
      )}
      <div ref={containerRef} style={{ height }} className="w-full cursor-crosshair select-none" />
      {symbol && (
        <div
          aria-hidden
          className={`absolute inset-x-0 top-0 flex items-center justify-center pointer-events-none select-none font-display font-semibold tracking-wide text-text/[0.06] ${
            compact ? 'text-[26px]' : 'text-[42px]'
          }`}
          style={{ height }}
        >
          {symbol.toUpperCase()}
        </div>
      )}
      {!compact && (
        <div className="flex items-center justify-between gap-2 text-[10px] text-dim mt-1 px-0.5">
          <span>Arrastrá sobre el gráfico para ampliar · doble click para resetear</span>
          {symbol && (
            <a
              href={getTradingViewUrl(symbol, type)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] sm:min-h-0 px-1.5 sm:px-0 inline-flex items-center gap-1 text-dim/80 hover:text-gold transition-colors font-mono hover:underline flex-shrink-0"
              title={`Abrir ${symbol} en TradingView`}
            >
              <span>TradingView ↗</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
};
