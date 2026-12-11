import type { DealTag } from '@/lib/newsEdition';
import type { SentimentValue } from '@/components/common/SentimentChip';

export type EditorialSectionKey =
  | 'todas'
  | 'macro'
  | 'bolsa'
  | 'argentina'
  | 'cripto'
  | 'politica'
  | 'ia'
  | 'movimientos';

export interface EditorialNewsItem {
  title: string;
  link: string;
  pubDate: string;
  source: string;
  category: string;
  sentiment?: SentimentValue;
  isBinance?: boolean;
  summary?: string;
  imageUrl?: string;
  importanceScore?: number;
  clusterCount?: number;
  dealTag?: DealTag;
  dealAmount?: string;
}

export interface EditorialSectionDef {
  key: EditorialSectionKey;
  label: string;
}

export const EDITORIAL_SECTIONS: EditorialSectionDef[] = [
  { key: 'todas', label: 'PORTADA' },
  { key: 'macro', label: 'MACRO' },
  { key: 'bolsa', label: 'BOLSA' },
  { key: 'argentina', label: 'ARGENTINA' },
  { key: 'cripto', label: 'CRIPTO' },
  { key: 'politica', label: 'POLÍTICA' },
  { key: 'ia', label: 'IA' },
  { key: 'movimientos', label: 'BANCOS & FONDOS' },
];

export const CATEGORY_LABELS: Record<string, string> = {
  todas: 'PORTADA',
  macro: 'MACRO',
  bolsa: 'WALL STREET & BOLSA',
  argentina: 'ARGENTINA',
  cripto: 'CRIPTO',
  politica: 'POLÍTICA',
  ia: 'IA & TECH',
  fintech: 'FINTECH',
  movimientos: 'BANCOS & FONDOS',
  commodities: 'COMMODITIES',
};

export function formatCategoryLabel(category: string): string {
  const key = (category || '').toLowerCase();
  return CATEGORY_LABELS[key] || key.toUpperCase() || 'MERCADOS';
}

export function formatEditionDate(ms: number | null): string {
  if (ms === null) return 'BUENOS AIRES · EDICIÓN DIARIA';
  try {
    const formatted = new Intl.DateTimeFormat('es-AR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(ms));
    return `BUENOS AIRES · ${formatted.toUpperCase()}`;
  } catch {
    return 'BUENOS AIRES · EDICIÓN DIARIA';
  }
}

export function formatClockTime(isoOrMs: string | number | null): string {
  if (!isoOrMs) return '--:--';
  const ts = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  if (!Number.isFinite(ts)) return '--:--';
  try {
    return new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ts));
  } catch {
    return '--:--';
  }
}

export function formatRelativeTime(iso: string, nowMs: number | null): string {
  if (!iso || nowMs === null) return 'Recién';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Recién';
  const diffMin = Math.max(0, Math.floor((nowMs - ts) / 60_000));
  if (diffMin < 1) return 'Hace instantes';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: 'short',
    })
      .format(new Date(ts))
      .replace('.', '');
  } catch {
    return `Hace ${Math.floor(diffHours / 24)} d`;
  }
}

export function getDealBadgeClasses(tag?: DealTag): string {
  switch (tag) {
    case 'COMPRA':
    case 'FLUJO ETF':
      return 'bg-teal/15 text-teal border-teal/35';
    case 'VENTA':
      return 'bg-red/15 text-red border-red/35';
    case 'BANCO CENTRAL':
    case 'M&A':
    case 'RECOMPRA':
      return 'bg-gold/15 text-gold border-gold/35';
    default:
      return 'bg-bg2 text-dim border-line';
  }
}
