'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SentimentChip } from '@/components/common/SentimentChip';
import { BigMovesStrip } from '@/components/dashboard/news/BigMovesStrip';
import { FrontPageGrid } from '@/components/dashboard/news/FrontPageGrid';
import { NewsMasthead } from '@/components/dashboard/news/NewsMasthead';
import { NewsPhoto } from '@/components/dashboard/news/NewsPhoto';
import {
  EditorialNewsItem,
  EditorialSectionKey,
  formatCategoryLabel,
  formatClockTime,
  formatRelativeTime,
} from '@/components/dashboard/news/types';

function compareImportanceDesc(a: EditorialNewsItem, b: EditorialNewsItem): number {
  const diff = (b.importanceScore ?? 0) - (a.importanceScore ?? 0);
  if (diff !== 0) return diff;
  return Date.parse(b.pubDate || '') - Date.parse(a.pubDate || '');
}

function compareDateDesc(a: EditorialNewsItem, b: EditorialNewsItem): number {
  const ta = Date.parse(a.pubDate || '');
  const tb = Date.parse(b.pubDate || '');
  return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
}

export const NewsFeed = () => {
  const [section, setSection] = useState<EditorialSectionKey>('todas');
  const [news, setNews] = useState<EditorialNewsItem[]>([]);
  const [movesBatch, setMovesBatch] = useState<EditorialNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [chronicleLimit, setChronicleLimit] = useState(16);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadEdition = useCallback(async (sec: EditorialSectionKey) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const mainReq = fetch(`/api/news?category=${encodeURIComponent(sec)}&limit=90`, {
        cache: 'no-store',
        signal: controller.signal,
      });

      const movesReq =
        sec === 'todas'
          ? fetch('/api/news?category=movimientos&limit=16', {
              cache: 'no-store',
              signal: controller.signal,
            })
          : Promise.resolve(null);

      const [mainRes, movesRes] = await Promise.all([mainReq, movesReq]);
      if (!mainRes.ok) throw new Error(`HTTP ${mainRes.status}`);

      const mainJson: unknown = await mainRes.json();
      if (controller.signal.aborted) return;

      if (!Array.isArray(mainJson)) {
        setNews([]);
        setError('No se pudo cargar la edición de hoy.');
        return;
      }

      setNews(mainJson as EditorialNewsItem[]);

      if (movesRes && movesRes.ok) {
        const movesJson: unknown = await movesRes.json();
        if (!controller.signal.aborted && Array.isArray(movesJson)) {
          setMovesBatch(movesJson as EditorialNewsItem[]);
        }
      } else if (sec === 'movimientos') {
        setMovesBatch(mainJson as EditorialNewsItem[]);
      }

      const headerTs = Date.parse(mainRes.headers.get('X-News-Updated-At') ?? '');
      const now = Date.now();
      setLastUpdatedAt(Number.isFinite(headerTs) ? headerTs : now);
      setNowMs(now);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (controller.signal.aborted) return;
      setNews([]);
      setError('No se pudo cargar la edición de hoy.');
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setNowMs(Date.now());
        void loadEdition(section);
      }
    });
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      cancelled = true;
      abortRef.current?.abort();
      clearInterval(timer);
    };
  }, [section, loadEdition]);

  const handleSelectSection = (nextSection: EditorialSectionKey) => {
    setSection(nextSection);
    setChronicleLimit(16);
  };

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return news;
    return news.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        (item.summary?.toLowerCase().includes(q) ?? false)
    );
  }, [news, searchQuery]);

  const pulse = useMemo(() => {
    let bull = 0;
    let bear = 0;
    for (const item of filteredNews) {
      if (item.sentiment === 'positivo') bull++;
      else if (item.sentiment === 'negativo') bear++;
    }
    const total = bull + bear;
    if (total < 3) {
      return { bullPct: 50, bearPct: 50, label: '— NEUTRAL', tone: 'neutral' as const };
    }
    const bullPct = Math.round((bull / total) * 100);
    const bearPct = 100 - bullPct;
    if (bullPct >= 55) {
      return { bullPct, bearPct, label: `▲ ${bullPct}% ALCISTA`, tone: 'bull' as const };
    }
    if (bearPct >= 55) {
      return { bullPct, bearPct, label: `▼ ${bearPct}% BAJISTA`, tone: 'bear' as const };
    }
    return { bullPct, bearPct, label: `— ${bullPct}% / ${bearPct}%`, tone: 'neutral' as const };
  }, [filteredNews]);

  const edition = useMemo(() => {
    if (filteredNews.length === 0) {
      return {
        lead: null,
        breaking: [] as EditorialNewsItem[],
        secondLine: [] as EditorialNewsItem[],
        bigMoves: [] as EditorialNewsItem[],
        featuredThree: [] as EditorialNewsItem[],
        chronicle: [] as EditorialNewsItem[],
      };
    }

    const usedLinks = new Set<string>();
    const byImportance = [...filteredNews].sort(compareImportanceDesc);
    const byRecency = [...filteredNews].sort(compareDateDesc);

    const lead = byImportance[0] ?? null;
    if (lead) usedLinks.add(lead.link);

    const breaking: EditorialNewsItem[] = [];
    for (const item of byRecency) {
      if (breaking.length >= 5) break;
      if (!usedLinks.has(item.link)) {
        breaking.push(item);
        usedLinks.add(item.link);
      }
    }

    const secondLine: EditorialNewsItem[] = [];
    for (const item of byImportance) {
      if (secondLine.length >= 2) break;
      if (!usedLinks.has(item.link)) {
        secondLine.push(item);
        usedLinks.add(item.link);
      }
    }

    const movesSource = section === 'todas' ? movesBatch : filteredNews.filter((i) => i.dealTag || section === 'movimientos');
    const bigMoves = movesSource.filter((item) => !lead || item.link !== lead.link);

    const remainingByImportance = byImportance.filter((item) => !usedLinks.has(item.link));
    const withPhotos = remainingByImportance.filter((item) => Boolean(item.imageUrl));
    const withoutPhotos = remainingByImportance.filter((item) => !item.imageUrl);
    const featuredThree = [...withPhotos, ...withoutPhotos].slice(0, 3);
    for (const item of featuredThree) {
      usedLinks.add(item.link);
    }

    const chronicle = byRecency.filter((item) => !usedLinks.has(item.link));

    return { lead, breaking, secondLine, bigMoves, featuredThree, chronicle };
  }, [filteredNews, movesBatch, section]);

  const visibleChronicle = edition.chronicle.slice(0, chronicleLimit);
  const hasMoreChronicle = edition.chronicle.length > chronicleLimit;

  const isMovesTab = section === 'movimientos';

  return (
    <section className="news-edition min-w-0 max-w-full overflow-x-hidden">
      <NewsMasthead
        activeSection={section}
        onSelectSection={handleSelectSection}
        nowMs={nowMs}
        lastUpdatedAt={lastUpdatedAt}
        loading={loading}
        onRefresh={() => void loadEdition(section)}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          setChronicleLimit(16);
        }}
        pulse={pulse}
      />

      {loading ? (
        <div className="space-y-6 py-2">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-3 space-y-3 order-2 lg:order-1">
              {[0, 1, 2, 3].map((k) => (
                <div key={k} className="h-16 bg-line/35 animate-pulse" />
              ))}
            </div>
            <div className="lg:col-span-6 space-y-3 order-1 lg:order-2">
              <div className="aspect-video bg-line/40 animate-pulse" />
              <div className="h-9 bg-line/40 animate-pulse" />
              <div className="h-16 bg-line/30 animate-pulse" />
            </div>
            <div className="lg:col-span-3 space-y-4 order-3">
              <div className="h-44 bg-line/35 animate-pulse" />
              <div className="h-44 bg-line/35 animate-pulse" />
            </div>
          </div>
          <div className="h-32 bg-line/30 animate-pulse" />
        </div>
      ) : error ? (
        <div className="py-12 px-4 border border-line bg-card/50 text-center space-y-3">
          <p className="text-red text-[13px] font-mono">{error}</p>
          <button
            type="button"
            onClick={() => void loadEdition(section)}
            className="min-h-[40px] sm:min-h-[34px] px-4 py-1.5 border border-line bg-bg2 hover:border-gold text-[12px] font-mono text-gold hover:text-text transition-colors cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      ) : filteredNews.length === 0 ? (
        <div className="py-12 px-4 border border-line bg-card/50 text-center space-y-3">
          <p className="text-dim text-[13px] font-mono">
            {searchQuery
              ? `No encontramos titulares para "${searchQuery}".`
              : 'Sin noticias disponibles en esta sección en este momento.'}
          </p>
          <div className="flex items-center justify-center gap-2">
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="min-h-[40px] sm:min-h-[34px] px-4 py-1.5 border border-gold bg-gold/10 text-[12px] font-mono text-gold hover:bg-gold hover:text-on-accent transition-colors cursor-pointer"
              >
                Limpiar búsqueda
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadEdition(section)}
              className="min-h-[40px] sm:min-h-[34px] px-4 py-1.5 border border-line bg-bg2 hover:border-gold text-[12px] font-mono text-text transition-colors cursor-pointer"
            >
              Actualizar edición
            </button>
          </div>
        </div>
      ) : (
        <>
          {isMovesTab ? (
            <>
              <BigMovesStrip items={filteredNews} nowMs={nowMs} fullMode />
              <FrontPageGrid
                lead={edition.lead}
                breaking={edition.breaking}
                secondLine={edition.secondLine}
                nowMs={nowMs}
              />
            </>
          ) : (
            <>
              <FrontPageGrid
                lead={edition.lead}
                breaking={edition.breaking}
                secondLine={edition.secondLine}
                nowMs={nowMs}
                mobileAfterLeadSlot={
                  section === 'todas' && edition.bigMoves.length > 0 ? (
                    <BigMovesStrip
                      items={edition.bigMoves}
                      nowMs={nowMs}
                      onOpenSupplement={() => handleSelectSection('movimientos')}
                    />
                  ) : null
                }
              />

              {section === 'todas' && edition.bigMoves.length > 0 && (
                <div className="hidden lg:block">
                  <BigMovesStrip
                    items={edition.bigMoves}
                    nowMs={nowMs}
                    onOpenSupplement={() => handleSelectSection('movimientos')}
                  />
                </div>
              )}
            </>
          )}

          {/* DESTACADAS DE LA JORNADA (3 columnas) */}
          {edition.featuredThree.length > 0 && (
            <section
              aria-label="Destacadas de la jornada"
              className="py-6 border-b border-line"
            >
              <div className="pb-2 mb-4 border-b border-line flex items-center justify-between">
                <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-text">
                  DESTACADAS DE LA JORNADA
                </h3>
                <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-dim">
                  SELECCIÓN EDITORIAL
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-line">
                {edition.featuredThree.map((item, idx) => (
                  <a
                    key={`feat-${item.link}`}
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group block min-w-0 ${
                      idx === 0
                        ? 'md:pr-5'
                        : idx === 1
                          ? 'md:px-5'
                          : 'md:pl-5'
                    }`}
                  >
                    <NewsPhoto
                      src={item.imageUrl}
                      alt={item.title}
                      aspectClass="aspect-[16/10]"
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="mb-3"
                    />
                    <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.08em] text-dim mb-1.5">
                      <span className="text-gold font-semibold">
                        {formatCategoryLabel(item.category)}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums">
                        {formatRelativeTime(item.pubDate, nowMs)}
                      </span>
                    </div>
                    <h4 className="font-editorial text-[19px] leading-[1.22] font-semibold text-text group-hover:underline decoration-1 underline-offset-4">
                      {item.title}
                    </h4>
                    {item.summary && (
                      <p className="mt-1.5 text-[13px] leading-[1.48] text-dim line-clamp-2 font-editorial">
                        {item.summary}
                      </p>
                    )}
                    <div className="mt-2.5 flex items-center justify-between gap-2 text-[10.5px] font-mono text-dim">
                      <span className="truncate">{item.source}</span>
                      <SentimentChip sentiment={item.sentiment} title={item.title} />
                    </div>
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* CRÓNICA DEL DÍA (archivo 2 columnas) */}
          {visibleChronicle.length > 0 && (
            <section aria-label="Crónica del día" className="pt-6 pb-2">
              <div className="pb-2 mb-3 border-b border-line flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-text">
                  CRÓNICA DEL DÍA
                </h3>
                <span className="text-[10.5px] font-mono text-dim tabular-nums">
                  {edition.chronicle.length} notas en archivo
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                {visibleChronicle.map((item) => (
                  <a
                    key={`chron-${item.link}`}
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start justify-between gap-3 py-3 border-b border-line/80 min-w-0"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.08em] text-dim mb-1 flex-wrap">
                        <span className="text-gold font-semibold tabular-nums">
                          {formatClockTime(item.pubDate)}
                        </span>
                        <span>·</span>
                        <span>{formatCategoryLabel(item.category)}</span>
                        {item.dealTag && (
                          <>
                            <span>·</span>
                            <span className="text-text font-semibold">{item.dealTag}</span>
                          </>
                        )}
                      </div>
                      <h4 className="font-editorial text-[15.5px] leading-[1.3] font-medium text-text group-hover:underline decoration-1 underline-offset-4">
                        {item.title}
                      </h4>
                      <div className="mt-1.5 flex items-center gap-2 flex-wrap text-[10.5px] font-mono text-dim">
                        <span>{item.source}</span>
                        <span>·</span>
                        <span className="tabular-nums">
                          {formatRelativeTime(item.pubDate, nowMs)}
                        </span>
                        <SentimentChip sentiment={item.sentiment} title={item.title} />
                      </div>
                    </div>

                    {item.imageUrl && (
                      <div className="w-20 h-14 flex-shrink-0">
                        <NewsPhoto
                          src={item.imageUrl}
                          alt={item.title}
                          aspectClass="w-20 h-14"
                          sizes="80px"
                        />
                      </div>
                    )}
                  </a>
                ))}
              </div>

              {hasMoreChronicle && (
                <div className="mt-5 text-center">
                  <button
                    type="button"
                    onClick={() => setChronicleLimit((prev) => prev + 16)}
                    className="min-h-[42px] sm:min-h-[36px] px-5 py-2 border border-line bg-bg2 hover:border-gold text-[11.5px] font-mono uppercase tracking-[0.1em] text-text hover:text-gold transition-colors cursor-pointer"
                  >
                    Cargar más noticias ({edition.chronicle.length - visibleChronicle.length} restantes)
                  </button>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </section>
  );
};
