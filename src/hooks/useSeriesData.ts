import { useEffect, useState } from 'react';
import { AssetType, SeriesPoint } from '@/types';
import { CATALOG } from '@/lib/catalog';

export interface CandlePoint {
  time: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
}

type Interval = '1d' | '5m';

interface SeriesState {
  points: SeriesPoint[];
  candles: CandlePoint[];
  loading: boolean;
  error: string | null;
}

interface HistoryApiResponse {
  candles?: CandlePoint[];
  points?: SeriesPoint[];
}

interface ResolvedSeries {
  key: string;
  points: SeriesPoint[];
  candles: CandlePoint[];
  error: string | null;
}

const EMPTY: SeriesState = { points: [], candles: [], loading: false, error: null };
const INITIAL_RESOLVED: ResolvedSeries = { key: '', points: [], candles: [], error: null };

function resolveType(symbol: string, type?: AssetType): AssetType {
  if (type) return type;
  return CATALOG.find((c) => c.symbol.toUpperCase() === symbol.toUpperCase())?.type ?? 'stock';
}

export function useSeriesData(
  symbol?: string,
  type?: AssetType,
  interval: Interval = '1d',
  hours = 24
): SeriesState {
  const requestKey = symbol ? `${symbol}|${type ?? ''}|${interval}|${hours}` : '';
  const [resolved, setResolved] = useState<ResolvedSeries>(INITIAL_RESOLVED);

  useEffect(() => {
    if (!symbol || !requestKey) return;

    const controller = new AbortController();
    const resolvedType = resolveType(symbol, type);
    const upper = symbol.toUpperCase();
    const pair = resolvedType === 'crypto' && !upper.endsWith('USDT') ? `${upper}USDT` : upper;
    const query =
      interval === '5m'
        ? `interval=5m&hours=${hours}`
        : `interval=1d&years=10`;

    fetch(`/api/history?symbol=${encodeURIComponent(pair)}&type=${resolvedType}&${query}`, {
      signal: controller.signal,
    })
      .then((res) => res.json() as Promise<HistoryApiResponse>)
      .then((json) => {
        if (controller.signal.aborted) return;
        const candles: CandlePoint[] = Array.isArray(json?.candles) ? json.candles : [];
        const points: SeriesPoint[] = Array.isArray(json?.points) ? json.points : [];
        setResolved({
          key: requestKey,
          candles,
          points,
          error: candles.length === 0 ? 'Sin datos para este activo.' : null,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResolved({
            key: requestKey,
            points: [],
            candles: [],
            error: 'No se pudo cargar el historial.',
          });
        }
      });

    return () => {
      controller.abort();
    };
  }, [symbol, type, interval, hours, requestKey]);

  if (!requestKey) return EMPTY;
  if (resolved.key !== requestKey) {
    return { points: [], candles: [], loading: true, error: null };
  }
  return {
    points: resolved.points,
    candles: resolved.candles,
    loading: false,
    error: resolved.error,
  };
}
