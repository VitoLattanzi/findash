'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Clock, RefreshCw } from 'lucide-react';
import { SentimentChip } from '@/components/common/SentimentChip';

interface NewsItem {
  title: string;
  link: string;
  pubDate: string;
  source: string;
  category: string;
  sentiment?: 'positivo' | 'negativo' | 'neutral';
}

export const NewsFeed = () => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState('todas');
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadNews = useCallback(async (cat: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/news?category=${encodeURIComponent(cat)}`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (controller.signal.aborted) return;

      if (Array.isArray(data)) {
        setNews(data);
        const headerTs = Date.parse(res.headers.get('X-News-Updated-At') ?? '');
        const ts = Number.isFinite(headerTs) ? headerTs : Date.now();
        setLastFetchedAt(ts);
        setNowMs(Date.now());
      } else {
        setNews([]);
        setError('No se pudieron cargar las noticias.');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (controller.signal.aborted) return;
      setNews([]);
      setError('No se pudieron cargar las noticias.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void loadNews(category);
    });
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      cancelled = true;
      abortRef.current?.abort();
      clearInterval(timer);
    };
  }, [category, loadNews]);

  const minsAgo =
    nowMs != null && lastFetchedAt != null ? Math.max(0, Math.floor((nowMs - lastFetchedAt) / 60_000)) : 0;
  const updatedLabel = minsAgo < 1 ? 'Actualizado recién' : `Actualizado hace ${minsAgo} min`;

  return (
    <section>
      <div className="flex justify-between items-center mb-[18px] flex-wrap gap-2">
        <h2 className="text-[22px]">Noticias &amp; Calendario</h2>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded bg-bg2 border border-line text-dim">
            <Clock size={11} className="text-gold" />
            {updatedLabel}
          </span>
          <button
            type="button"
            onClick={() => void loadNews(category)}
            disabled={loading}
            aria-label="Actualizar noticias"
            className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center p-1.5 rounded bg-bg2 hover:bg-card border border-line text-dim hover:text-text transition-colors disabled:opacity-50 cursor-pointer"
            title="Actualizar noticias"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin text-gold' : ''} />
          </button>
        </div>
      </div>
      <div className="bg-card border border-line rounded-[6px] p-4">
        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              { key: 'todas', label: 'TODAS' },
              { key: 'macro', label: 'MACRO' },
              { key: 'politica', label: 'POLÍTICA' },
              { key: 'fintech', label: 'FINTECH' },
              { key: 'ia', label: 'IA' },
              { key: 'cripto', label: 'CRIPTO' },
            ] as const
          ).map((cat) => (
            <button
              type="button"
              key={cat.key}
              onClick={() => setCategory(cat.key)}
              className={`min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center bg-bg2 border text-[11.5px] px-3 sm:px-2 py-1 rounded-[4px] cursor-pointer transition-colors ${
                category === cat.key ? 'text-gold border-gold font-semibold' : 'text-dim border-line hover:text-text'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
        {loading ? (
          <div className="space-y-2 py-1">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 rounded bg-line/40 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="py-6 text-center space-y-2.5">
            <p className="text-red text-[12.5px]">{error}</p>
            <button
              type="button"
              onClick={() => void loadNews(category)}
              className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg bg-bg2 hover:bg-line border border-line text-[12px] font-mono text-gold hover:text-text transition-colors cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : news.length === 0 ? (
          <div className="py-6 text-center space-y-2.5">
            <p className="text-dim text-[12.5px]">Sin noticias recientes en esta categoría.</p>
            <button
              type="button"
              onClick={() => void loadNews(category)}
              className="min-h-[40px] sm:min-h-0 px-3.5 py-1.5 rounded-lg bg-bg2 hover:bg-line border border-line text-[12px] font-mono text-gold hover:text-text transition-colors cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <div className="flex flex-col">
            {news.slice(0, 15).map((n, i) => (
              <div key={`${n.link}-${i}`} className="py-[9px] border-b border-line text-[12.5px] last:border-none">
                <div className="flex items-start justify-between gap-2">
                  <a href={n.link} target="_blank" rel="noopener noreferrer" className="hover:text-gold block font-medium">
                    {n.title}
                  </a>
                  <SentimentChip sentiment={n.sentiment} title={n.title} />
                </div>
                <span className="text-gold text-[11px] block mt-[2px]">
                  {n.source}
                  {n.pubDate ? ` · ${new Date(n.pubDate).toLocaleDateString('es-AR')}` : ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
