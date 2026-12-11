'use client';

import React, { useState } from 'react';
import { SentimentChip } from '@/components/common/SentimentChip';
import { NewsPhoto } from '@/components/dashboard/news/NewsPhoto';
import {
  EditorialNewsItem,
  formatCategoryLabel,
  formatClockTime,
  formatRelativeTime,
} from '@/components/dashboard/news/types';

interface FrontPageGridProps {
  lead: EditorialNewsItem | null;
  breaking: EditorialNewsItem[];
  secondLine: EditorialNewsItem[];
  nowMs: number | null;
  mobileAfterLeadSlot?: React.ReactNode;
}

export const FrontPageGrid = ({
  lead,
  breaking,
  secondLine,
  nowMs,
  mobileAfterLeadSlot,
}: FrontPageGridProps) => {
  const [failedHeroSrc, setFailedHeroSrc] = useState<string | null>(null);

  if (!lead) return null;

  const hasHeroPhoto = Boolean(lead.imageUrl && failedHeroSrc !== lead.imageUrl);
  const clusterBadge =
    (lead.clusterCount ?? 1) >= 2
      ? `CUBIERTO POR ${lead.clusterCount} MEDIOS`
      : null;

  return (
    <section aria-label="Primera Plana" className="pb-6 border-b border-line">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-0 lg:divide-x lg:divide-line">
        {/* CENTRO (6 cols): NOTICIA CENTRAL DE TAPA */}
        <div className="lg:col-span-6 lg:px-6 order-1 lg:order-2 min-w-0">
          <a
            href={lead.link}
            target="_blank"
            rel="noopener noreferrer"
            className="group block"
          >
            {hasHeroPhoto ? (
              <div>
                <NewsPhoto
                  src={lead.imageUrl}
                  alt={lead.title}
                  aspectClass="aspect-video"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                  className="mb-2"
                  onFail={() => setFailedHeroSrc(lead.imageUrl ?? null)}
                />
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-dim mb-2.5">
                  <span>Foto: {lead.source}</span>
                  <span>{formatRelativeTime(lead.pubDate, nowMs)}</span>
                </div>

                <div className="flex items-center gap-2 flex-wrap mb-2 text-[10.5px] font-mono uppercase tracking-[0.1em]">
                  <span className="text-gold font-semibold">
                    PORTADA · {formatCategoryLabel(lead.category)}
                  </span>
                  {clusterBadge && (
                    <span className="px-1.5 py-0.5 bg-bg2 border border-line text-text/90">
                      {clusterBadge}
                    </span>
                  )}
                </div>

                <h2 className="font-editorial text-[24px] sm:text-[31px] lg:text-[34px] leading-[1.12] font-semibold text-text group-hover:underline decoration-1 underline-offset-4">
                  {lead.title}
                </h2>

                {lead.summary && (
                  <p className="mt-2.5 text-[14px] sm:text-[15px] leading-[1.52] text-dim line-clamp-3 font-editorial break-words">
                    {lead.summary}
                  </p>
                )}

                <div className="mt-3 flex items-center gap-2.5 flex-wrap text-[11px] font-mono text-dim">
                  <span className="font-semibold text-text/90">{lead.source}</span>
                  <span>·</span>
                  <span className="tabular-nums">
                    {formatRelativeTime(lead.pubDate, nowMs)}
                  </span>
                  <SentimentChip sentiment={lead.sentiment} title={lead.title} />
                </div>
              </div>
            ) : (
              /* Formato EDICIÓN ESPECIAL cuando la #1 por importancia no trae foto */
              <div className="border-t-2 border-gold border-x border-b border-line bg-bg2/50 p-4 sm:p-6">
                <div className="flex items-center gap-2 flex-wrap mb-3 text-[10.5px] font-mono uppercase tracking-[0.12em]">
                  <span className="px-2 py-0.5 bg-gold text-on-accent font-bold">
                    EDICIÓN ESPECIAL · COBERTURA CENTRAL
                  </span>
                  <span className="text-gold font-semibold">
                    {formatCategoryLabel(lead.category)}
                  </span>
                  {clusterBadge && (
                    <span className="px-1.5 py-0.5 bg-card border border-line text-text">
                      {clusterBadge}
                    </span>
                  )}
                </div>

                <h2 className="font-editorial text-[26px] sm:text-[34px] lg:text-[38px] leading-[1.08] font-bold text-text group-hover:underline decoration-1 underline-offset-4">
                  {lead.title}
                </h2>

                {lead.summary && (
                  <p className="mt-3 text-[15px] sm:text-[16px] leading-[1.55] text-text/85 font-editorial break-words">
                    {lead.summary}
                  </p>
                )}

                <div className="mt-4 pt-3 border-t border-line/80 flex items-center justify-between gap-2 flex-wrap text-[11px] font-mono text-dim">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-text">{lead.source}</span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {formatRelativeTime(lead.pubDate, nowMs)}
                    </span>
                  </div>
                  <SentimentChip sentiment={lead.sentiment} title={lead.title} />
                </div>
              </div>
            )}
          </a>
        </div>

        {/* En mobile: Grandes Movimientos inmediatamente después de Tapa Central */}
        {mobileAfterLeadSlot && (
          <div className="lg:hidden order-2 min-w-0">{mobileAfterLeadSlot}</div>
        )}

        {/* IZQUIERDA (3 cols): ÚLTIMO MOMENTO */}
        <div className="lg:col-span-3 lg:pr-5 order-3 lg:order-1 min-w-0">
          <div className="flex items-center justify-between pb-2 mb-3 border-b-2 border-text/70">
            <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-text">
              ÚLTIMO MOMENTO
            </h3>
            <span className="w-2 h-2 rounded-full bg-red animate-pulse" aria-hidden="true" />
          </div>

          <div className="divide-y divide-line">
            {breaking.map((item) => (
              <a
                key={`breaking-${item.link}`}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group block py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.08em] text-dim mb-1">
                  <span className="text-gold font-semibold tabular-nums">
                    {formatClockTime(item.pubDate)}
                  </span>
                  <span>·</span>
                  <span className="truncate">{formatCategoryLabel(item.category)}</span>
                </div>
                <h4 className="font-editorial text-[15px] leading-[1.3] font-medium text-text group-hover:underline decoration-1 underline-offset-4">
                  {item.title}
                </h4>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[10.5px] font-mono text-dim">
                  <span className="truncate">{item.source}</span>
                  <SentimentChip sentiment={item.sentiment} title={item.title} />
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* DERECHA (3 cols): EN SEGUNDA LÍNEA */}
        <div className="lg:col-span-3 lg:pl-5 order-4 lg:order-3 min-w-0">
          <div className="pb-2 mb-3 border-b-2 border-line">
            <h3 className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-text">
              EN SEGUNDA LÍNEA
            </h3>
          </div>

          <div className="divide-y divide-line">
            {secondLine.map((item) => (
              <a
                key={`second-${item.link}`}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group block py-4 first:pt-0 last:pb-0"
              >
                <NewsPhoto
                  src={item.imageUrl}
                  alt={item.title}
                  aspectClass="aspect-video"
                  sizes="(max-width: 1024px) 100vw, 25vw"
                  className="mb-2.5"
                />
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.08em] text-dim mb-1">
                  <span className="text-gold font-semibold">
                    {formatCategoryLabel(item.category)}
                  </span>
                  <span>·</span>
                  <span className="tabular-nums">
                    {formatRelativeTime(item.pubDate, nowMs)}
                  </span>
                </div>
                <h4 className="font-editorial text-[17px] leading-[1.26] font-semibold text-text group-hover:underline decoration-1 underline-offset-4">
                  {item.title}
                </h4>
                {item.summary && (
                  <p className="mt-1.5 text-[12.5px] leading-[1.45] text-dim line-clamp-2 font-editorial break-words">
                    {item.summary}
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between gap-2 text-[10.5px] font-mono text-dim">
                  <span className="truncate">{item.source}</span>
                  <SentimentChip sentiment={item.sentiment} title={item.title} />
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
