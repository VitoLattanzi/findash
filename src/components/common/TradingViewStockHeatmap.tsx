'use client';
import React, { useEffect, useRef, useState, memo } from 'react';
import { Maximize2, Minimize2, X, Grid } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useIsOverlayOpen } from '@/hooks/useOverlayLock';

const TradingViewStockHeatmapComponent = () => {
  const { config } = useTheme();
  const isOverlayOpen = useIsOverlayOpen();
  const tvTheme = config.theme === 'light' ? 'light' : 'dark';
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMonoSize, setIsMonoSize] = useState(false);

  // Cerrar con tecla Escape en modo pantalla completa
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    el.innerHTML = '';

    // Diferir la inyección un tick evita que React Strict Mode desmonte el nodo antes que TradingView haga querySelector
    const timer = window.setTimeout(() => {
      if (cancelled || !el.isConnected) return;

      const widgetContainer = document.createElement('div');
      widgetContainer.className = 'tradingview-widget-container__widget';
      widgetContainer.style.width = '100%';
      widgetContainer.style.height = '100%';

      const script = document.createElement('script');
      script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-stock-heatmap.js';
      script.type = 'text/javascript';
      script.async = true;
      script.innerHTML = JSON.stringify({
        exchanges: [],
        dataSource: 'SPX500',
        grouping: 'sector',
        blockSize: isMonoSize ? 'mono' : 'market_cap_basic',
        blockColor: 'change',
        locale: 'es',
        symbolUrl: '',
        colorTheme: tvTheme,
        hasTopBar: true,
        isDataSetEnabled: true,
        isZoomEnabled: true,
        hasSymbolTooltip: true,
        isMonoSize,
        width: '100%',
        height: '100%',
      });

      el.appendChild(widgetContainer);
      el.appendChild(script);
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      el.innerHTML = '';
    };
  }, [isMonoSize, tvTheme]);

  return (
    <>
      {/* Backdrop oscuro cuando está en modo Pop-up / Pantalla Completa */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-[89] bg-black/80 backdrop-blur-sm animate-fadeIn"
          onClick={() => setIsFullscreen(false)}
        />
      )}

      {/* Placeholder para mantener la grilla intacta cuando pasa a pantalla completa */}
      {isFullscreen && (
        <div className="bg-card/40 border border-line/50 rounded-[6px] h-full w-full flex items-center justify-center text-dim text-[12.5px] font-mono">
          Mapa de Calor Bursátil abierto en pantalla completa...
        </div>
      )}

      <div
        className={
          isFullscreen
            ? 'fixed inset-2 sm:inset-5 z-[90] bg-card border border-line rounded-[8px] shadow-2xl overflow-hidden flex flex-col'
            : 'relative z-0 bg-card border border-line rounded-[6px] h-full min-h-[360px] overflow-hidden w-full flex flex-col'
        }
      >
        {/* Barra superior de control del Heatmap con toggle Tamaño Igual (Mono) y Pantalla completa */}
        <div className="draggable-handle flex items-center justify-between flex-wrap px-3 py-1.5 bg-bg2 border-b border-line flex-shrink-0 gap-2">
          <div className="flex items-center gap-2 text-[11.5px] font-mono text-dim min-w-0">
            <span className="text-gold font-semibold whitespace-nowrap">S&amp;P 500 Heatmap</span>
            <span className="hidden sm:inline text-[10.5px] truncate">
              · {isMonoSize ? 'Celdas de igual tamaño (Mono)' : 'Ponderado por Market Cap'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setIsMonoSize((prev) => !prev)}
              title="Alternar entre tamaño proporcional a capitalización o tamaño igualitario para ver sectores chicos"
              className={`inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-2.5 py-1 rounded-[4px] text-[11px] font-mono border transition-colors cursor-pointer whitespace-nowrap ${
                isMonoSize
                  ? 'bg-gold text-bg border-gold font-semibold'
                  : 'bg-card text-dim border-line hover:text-text hover:border-gold/50'
              }`}
            >
              <Grid size={12} />
              <span className="sm:hidden">Mono</span>
              <span className="hidden sm:inline">Tamaño igual (Mono)</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ver en pantalla completa'}
              title={isFullscreen ? 'Salir de pantalla completa (Esc)' : 'Ver en pantalla completa'}
              className="inline-flex items-center gap-1.5 min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 justify-center px-2.5 py-1 rounded-[4px] bg-card text-dim border border-line hover:text-text hover:border-gold/50 text-[11px] font-mono transition-colors cursor-pointer whitespace-nowrap"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 size={12} />
                  <span className="hidden sm:inline">Reducir</span>
                </>
              ) : (
                <>
                  <Maximize2 size={12} />
                  <span className="hidden sm:inline">Pantalla completa</span>
                </>
              )}
            </button>

            {isFullscreen && (
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                aria-label="Cerrar pantalla completa"
                title="Cerrar pantalla completa (Esc)"
                className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 sm:h-[26px] sm:w-[26px] rounded-[5px] bg-card hover:bg-red hover:text-white text-dim border border-line flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={14} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>

        {/* Contenedor del Widget de TradingView */}
        <div className="relative flex-1 min-h-0 w-full overflow-hidden bg-bg2/40">
          <div
            ref={containerRef}
            className={`tradingview-widget-container w-full h-full ${isOverlayOpen ? 'hidden' : ''}`}
            style={isOverlayOpen ? { display: 'none' } : { width: '100%', height: '100%' }}
          />
        </div>
      </div>
    </>
  );
};

export const TradingViewStockHeatmap = memo(TradingViewStockHeatmapComponent);
export const StockHeatmap = TradingViewStockHeatmap;
