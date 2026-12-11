'use client';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Newspaper, RefreshCw, ExternalLink, Clock, Sparkles } from 'lucide-react';
import { SentimentChip } from '@/components/common/SentimentChip';

interface NewsArticle {
  title: string;
  link: string;
  pubDate: string;
  source: string;
  sentiment?: 'positivo' | 'negativo' | 'neutral';
  isBinance?: boolean;
}

export const CryptoNewsCard = () => {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [filterSource, setFilterSource] = useState<'todas' | 'binance' | 'medios'>('todas');
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchNews = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      setRefreshing(true);
      setError(null);
      const res = await fetch('/api/news?category=cripto', { signal: controller.signal });
      if (!res.ok) throw new Error('Error al cargar noticias');
      const data = await res.json();
      if (controller.signal.aborted) return;

      if (Array.isArray(data)) {
        setNews(data);
        const headerTs = Date.parse(res.headers.get('X-News-Updated-At') ?? '');
        const ts = Number.isFinite(headerTs) ? headerTs : Date.now();
        setLastFetchedAt(ts);
        setNowMs(Date.now());
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (!controller.signal.aborted) {
        setError('No se pudieron cargar las noticias cripto.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const ts = Date.now();
      setNowMs(ts);
      setLastFetchedAt(ts);
      void fetchNews();
    });
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      cancelled = true;
      abortRef.current?.abort();
      clearInterval(timer);
    };
  }, [fetchNews]);

  const updatedMins =
    nowMs != null && lastFetchedAt != null ? Math.max(0, Math.floor((nowMs - lastFetchedAt) / 60_000)) : 0;
  const updatedLabel = updatedMins < 1 ? 'Actualizado recién' : `Actualizado hace ${updatedMins} min`;

  const formatTimeAgo = (dateStr: string) => {
    if (!dateStr || nowMs == null) return 'Reciente';
    try {
      const d = new Date(dateStr);
      const diffMs = nowMs - d.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      if (diffMins < 1) return 'Ahora mismo';
      if (diffMins < 60) return `hace ${diffMins}m`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `hace ${diffHours}h`;
      return `hace ${Math.floor(diffHours / 24)}d`;
    } catch {
      return 'Reciente';
    }
  };

  // Filtrado por fuente
  const filteredNews = useMemo(() => {
    if (filterSource === 'binance') {
      return news.filter(
        (n) => n.isBinance || n.source.toLowerCase().includes('binance')
      );
    }
    if (filterSource === 'medios') {
      return news.filter(
        (n) => !n.isBinance && !n.source.toLowerCase().includes('binance')
      );
    }
    return news;
  }, [news, filterSource]);

  const binanceCount = useMemo(
    () => news.filter((n) => n.isBinance || n.source.toLowerCase().includes('binance')).length,
    [news]
  );

  return (
    <div className="bg-card border border-line rounded-xl p-4 flex flex-col w-full h-full shadow-sm overflow-hidden min-w-0">
      {/* Header */}
      <div className="draggable-handle flex items-center justify-between pb-3 border-b border-line gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal/15 border border-teal/30 flex items-center justify-center text-teal">
            <Newspaper size={17} />
          </div>
          <div>
            <h3 className="text-[14px] font-semibold text-text flex items-center gap-2 flex-wrap">
              <span>Portal de Noticias Cripto</span>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-bg2 border border-line text-dim">
                <Clock size={10} className="text-teal" />
                {updatedLabel}
              </span>
            </h3>
            <p className="text-[11px] text-dim">
              Portal oficial de Binance, Cointelegraph y cobertura en vivo
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void fetchNews()}
          disabled={refreshing}
          aria-label="Actualizar noticias cripto"
          className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 rounded-lg bg-bg2 hover:bg-line border border-line text-dim hover:text-text transition-colors disabled:opacity-50 cursor-pointer"
          title="Actualizar titulares"
        >
          <RefreshCw size={13} className={refreshing ? 'animate-spin text-gold' : ''} />
        </button>
      </div>

      {/* Filtro de Pestañas: Todas / Binance Portal / Medios */}
      <div className="flex items-center flex-wrap gap-1.5 py-2.5 border-b border-line/60">
        <button
          type="button"
          onClick={() => setFilterSource('todas')}
          className={`min-h-[40px] sm:min-h-0 px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap transition-colors cursor-pointer ${
            filterSource === 'todas'
              ? 'bg-gold text-bg font-semibold'
              : 'bg-bg2 text-dim hover:text-text border border-line'
          }`}
        >
          Todas ({news.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterSource('binance')}
          className={`min-h-[40px] sm:min-h-0 flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap transition-colors cursor-pointer ${
            filterSource === 'binance'
              ? 'bg-gold text-bg font-semibold'
              : 'bg-bg2 text-gold hover:text-text border border-gold/35'
          }`}
        >
          <span>◆</span>
          <span>Binance Portal ({binanceCount})</span>
        </button>
        <button
          type="button"
          onClick={() => setFilterSource('medios')}
          className={`min-h-[40px] sm:min-h-0 px-2.5 py-1 rounded-lg text-[11px] font-mono whitespace-nowrap transition-colors cursor-pointer ${
            filterSource === 'medios'
              ? 'bg-gold text-bg font-semibold'
              : 'bg-bg2 text-dim hover:text-text border border-line'
          }`}
        >
          Cointelegraph & Otros
        </button>
      </div>

      {/* Lista de Noticias */}
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-line/40 pr-1 mt-1 space-y-2">
        {loading ? (
          <div className="py-16 text-center text-dim space-y-2.5">
            <div className="w-6 h-6 border-2 border-teal border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-[12.5px]">Sincronizando portal de Binance y feeds en tiempo real...</p>
          </div>
        ) : error && filteredNews.length === 0 ? (
          <div className="py-10 text-center space-y-2.5">
            <p className="text-red text-[12.5px]">{error}</p>
            <button
              type="button"
              onClick={() => void fetchNews()}
              className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg bg-bg2 hover:bg-line border border-line text-[12px] font-mono text-gold hover:text-text transition-colors cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : filteredNews.length === 0 ? (
          <div className="py-10 text-center space-y-2.5">
            <p className="text-dim text-[12.5px]">
              No hay noticias disponibles para el filtro seleccionado.
            </p>
            <button
              type="button"
              onClick={() => void fetchNews()}
              className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg bg-bg2 hover:bg-line border border-line text-[12px] font-mono text-gold hover:text-text transition-colors cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : (
          filteredNews.slice(0, 10).map((item, idx) => {
            const isBinanceArticle =
              item.isBinance || item.source.toLowerCase().includes('binance');

            return (
              <div
                key={idx}
                className="py-2.5 px-2 hover:bg-bg2/50 rounded-lg transition-colors group flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between text-[11px] text-dim">
                  <div className="flex items-center gap-1.5">
                    {isBinanceArticle ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-gold/15 text-gold border border-gold/30 font-semibold text-[10.5px]">
                        <span>◆</span> Binance Portal
                      </span>
                    ) : (
                      <span className="font-medium text-gold truncate max-w-[180px]">
                        {item.source}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px]">
                    {formatTimeAgo(item.pubDate)}
                  </span>
                </div>

                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12.5px] text-text group-hover:text-gold transition-colors font-medium leading-snug line-clamp-2"
                >
                  {item.title}
                </a>

                <div className="flex items-center justify-between text-[11px] mt-0.5">
                  <SentimentChip sentiment={item.sentiment} title={item.title} />

                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[10.5px] text-dim group-hover:text-gold hover:underline"
                  >
                    <span>Leer artículo</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="pt-2.5 mt-auto border-t border-line text-[10.5px] text-dim flex items-center justify-between">
        <span className="flex items-center gap-1 text-gold">
          <Sparkles size={11} />
          <span>Binance News &amp; Announcements</span>
        </span>
        <span className="font-mono tabular-nums">{filteredNews.length} artículos</span>
      </div>
    </div>
  );
};
