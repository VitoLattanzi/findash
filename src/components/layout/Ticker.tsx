'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { useBinanceWebSocket } from '@/hooks/useBinanceWebSocket';
import { AssetLogo } from '@/components/common/AssetLogo';
import { usePersonalization } from '@/context/PersonalizationContext';
import { fmtPct, fmtPrice } from '@/lib/format';
import {
  Bell,
  Eye,
  EyeOff,
  Plus,
  Search,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';

interface FxRates {
  ARS: number;
  BRL: number;
  EUR: number;
  GBP: number;
  JPY: number;
  CNY: number;
}

interface TickerItem {
  label: string;
  value: string;
  change?: string;
  up?: boolean;
}

interface StockQuoteMini {
  symbol: string;
  price: number | null;
  changePct: number | null;
}

const KNOWN_CRYPTO_TICKERS = new Set([
  'BTC',
  'ETH',
  'SOL',
  'BNB',
  'XRP',
  'ADA',
  'DOGE',
  'AVAX',
  'LINK',
  'DOT',
  'NEAR',
  'PEPE',
  'WIF',
  'SUI',
  'ARB',
  'OP',
]);

const FX_META: Array<{ key: keyof FxRates; label: string; prefix: string }> = [
  { key: 'ARS', label: 'USD/ARS', prefix: '$' },
  { key: 'BRL', label: 'USD/BRL', prefix: 'R$' },
  { key: 'EUR', label: 'USD/EUR', prefix: '€' },
  { key: 'GBP', label: 'USD/LIB', prefix: '£' },
  { key: 'JPY', label: 'USD/JPY', prefix: '¥' },
  { key: 'CNY', label: 'USD/CNY', prefix: '¥' },
];

export const Ticker = ({ onOpenSearch }: { onOpenSearch?: () => void }) => {
  const {
    privacyMode,
    togglePrivacyMode,
    tickerSymbols,
    setTickerSymbols,
    alerts,
    addAlert,
    toggleAlert,
    removeAlert,
    evaluatePriceMap,
  } = usePersonalization();

  const { cryptoStreamSymbols, stockTickerSymbols } = useMemo(() => {
    const cryptos: string[] = [];
    const stocks: string[] = [];
    for (const sym of tickerSymbols) {
      const clean = sym.trim().toUpperCase();
      if (!clean) continue;
      if (KNOWN_CRYPTO_TICKERS.has(clean)) {
        cryptos.push(`${clean.toLowerCase()}usdt`);
      } else {
        stocks.push(clean);
      }
    }
    return { cryptoStreamSymbols: cryptos, stockTickerSymbols: stocks };
  }, [tickerSymbols]);

  const cryptoPrices = useBinanceWebSocket(cryptoStreamSymbols);
  const [stockQuotes, setStockQuotes] = useState<StockQuoteMini[]>([]);
  const [fx, setFx] = useState<FxRates | null>(null);
  const [lastTickAt, setLastTickAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Modales de Personalización: Editar Ticker y Alertas
  const [tickerModalOpen, setTickerModalOpen] = useState(false);
  const [newTickerInput, setNewTickerInput] = useState('');
  const [alertsModalOpen, setAlertsModalOpen] = useState(false);
  const [alertSymbol, setAlertSymbol] = useState('BTC');
  const [alertCondition, setAlertCondition] = useState<'above' | 'below'>('above');
  const [alertTarget, setAlertTarget] = useState('');

  useEffect(() => {
    if (!tickerModalOpen && !alertsModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTickerModalOpen(false);
        setAlertsModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tickerModalOpen, alertsModalOpen]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const initialNow = Date.now();
      setLastTickAt(initialNow);
      setNowMs(initialNow);
      if (typeof navigator !== 'undefined') setIsOnline(navigator.onLine);
    });
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const clock = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => {
      cancelled = true;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      clearInterval(clock);
    };
  }, []);

  // Actualizar timestamp y evaluar alertas cada vez que entra un tick de Binance
  useEffect(() => {
    const values = Object.values(cryptoPrices);
    if (values.length === 0) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setLastTickAt(Date.now());
      const map: Record<string, number> = {};
      for (const p of values) {
        const price = parseFloat(p.c);
        if (Number.isFinite(price) && price > 0) {
          map[p.s.replace('USDT', '')] = price;
        }
      }
      if (Object.keys(map).length > 0) evaluatePriceMap(map);
    });
    return () => {
      cancelled = true;
    };
  }, [cryptoPrices, evaluatePriceMap]);

  // Carga cotizaciones de acciones/índices incluidos en el ticker configurable
  useEffect(() => {
    if (stockTickerSymbols.length === 0) {
      queueMicrotask(() => setStockQuotes([]));
      return;
    }
    let cancelled = false;
    const loadStocks = () => {
      fetch(`/api/quotes?s=${encodeURIComponent(stockTickerSymbols.join(','))}`)
        .then((res) => res.json())
        .then((data) => {
          if (cancelled || !Array.isArray(data)) return;
          setStockQuotes(data);
          setLastTickAt(Date.now());
        })
        .catch(() => {});
    };
    loadStocks();
    const timer = setInterval(loadStocks, 90_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [stockTickerSymbols]);

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      fetch('/api/fx')
        .then((res) => res.json())
        .then((data) => {
          if (cancelled || !data?.rates) return;
          setFx(data.rates);
          setLastTickAt(Date.now());
        })
        .catch(() => {});
    };

    load();
    const interval = setInterval(load, 10 * 60 * 1000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const cryptoItems: TickerItem[] = Object.values(cryptoPrices)
    .map((p) => {
      const price = parseFloat(p.c);
      const open = parseFloat(p.o);
      if (!Number.isFinite(price) || price <= 0) return null;
      const changePercent = open > 0 ? ((price - open) / open) * 100 : null;
      return {
        label: p.s.replace('USDT', ''),
        value: fmtPrice(price, '$'),
        change: changePercent != null ? fmtPct(changePercent) : undefined,
        up: price >= open,
      };
    })
    .filter(Boolean) as TickerItem[];

  const stockItems: TickerItem[] = stockQuotes
    .filter((q) => typeof q.price === 'number' && q.price > 0)
    .map((q) => ({
      label: q.symbol,
      value: fmtPrice(q.price, '$'),
      change: q.changePct != null ? fmtPct(q.changePct) : undefined,
      up: (q.changePct ?? 0) >= 0,
    }));

  const fxItems: TickerItem[] =
    fx && Object.values(fx).some((v) => v > 0)
      ? FX_META.filter((m) => fx[m.key] > 0).map((m) => ({
          label: m.label,
          value: fmtPrice(fx[m.key], m.prefix),
        }))
      : [];

  const items = [...cryptoItems, ...stockItems, ...fxItems];

  const minsAgo =
    nowMs != null && lastTickAt != null
      ? Math.max(0, Math.floor((nowMs - lastTickAt) / 60_000))
      : 0;
  const statusKind: 'live' | 'delayed' | 'offline' = !isOnline
    ? 'offline'
    : minsAgo >= 10
      ? 'delayed'
      : 'live';

  const statusBadge = {
    live: {
      dot: 'bg-teal animate-pulse',
      text: 'text-teal',
      label: minsAgo < 1 ? 'En vivo' : `En vivo · act. hace ${minsAgo}m`,
    },
    delayed: {
      dot: 'bg-gold',
      text: 'text-gold',
      label: `Demorado · hace ${minsAgo}m`,
    },
    offline: {
      dot: 'bg-red',
      text: 'text-red',
      label: 'Sin conexión',
    },
  }[statusKind];

  const activeAlertsCount = alerts.filter((a) => a.is_active).length;

  const handleAddTickerSymbol = (e: React.FormEvent) => {
    e.preventDefault();
    const sym = newTickerInput.trim().toUpperCase();
    if (!sym) return;
    setTickerSymbols([...tickerSymbols, sym]);
    setNewTickerInput('');
  };

  const handleAddAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(alertTarget);
    if (!alertSymbol.trim() || !Number.isFinite(target)) return;
    await addAlert(alertSymbol, alertCondition, target);
    setAlertTarget('');
  };

  return (
    <>
      <div className="sticky top-0 z-40 [transform:translateZ(0)] bg-bg2 border-b border-line overflow-hidden whitespace-nowrap min-h-[40px] md:min-h-0 md:h-9 flex items-center justify-between">
        <div className="overflow-hidden flex-1 relative [mask-image:linear-gradient(to_right,black_0,black_calc(100%-24px),transparent_100%)]">
          {items.length === 0 ? (
            <div className="inline-flex items-center gap-4 px-4 py-2">
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="inline-block h-4 w-28 animate-pulse rounded bg-line/60"
                />
              ))}
            </div>
          ) : (
            <div className="inline-flex animate-scroll py-2 hover:[animation-play-state:paused]">
              {[...items, ...items].map((d, i) => (
                <span
                  key={`${d.label}-${i}`}
                  className="inline-flex items-center gap-1.5 px-4 text-[12.5px] text-dim border-r border-line font-mono tabular-nums"
                >
                  <AssetLogo symbol={d.label} size="xs" />
                  <span>{d.label}</span>
                  <b className="text-text font-semibold">{d.value}</b>
                  {d.change && (
                    <i className={`not-italic ${d.up ? 'text-teal' : 'text-red'}`}> {d.change}</i>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Controles rápidos: Editar Ticker + Modo Privacidad + Alertas + Semáforo + Buscar */}
        <div className="flex items-center h-full flex-shrink-0 z-10 bg-bg2 border-l border-line">
          <button
            type="button"
            onClick={() => setTickerModalOpen(true)}
            className="min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 px-2.5 md:px-2 h-full border-r border-line text-dim hover:text-gold transition-colors cursor-pointer flex items-center justify-center"
            title="Configurar símbolos del ticker superior"
            aria-label="Editar ticker"
          >
            <Settings2 size={14} />
          </button>

          <button
            type="button"
            onClick={togglePrivacyMode}
            className={`min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 px-2.5 md:px-2 h-full border-r border-line transition-colors cursor-pointer flex items-center justify-center ${
              privacyMode ? 'text-gold bg-gold/10' : 'text-dim hover:text-text'
            }`}
            title={privacyMode ? 'Modo Privacidad activo (click para mostrar montos)' : 'Modo Privacidad: ocultar montos'}
            aria-label="Modo Privacidad"
          >
            {privacyMode ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>

          <button
            type="button"
            onClick={() => setAlertsModalOpen(true)}
            className="relative min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 px-2.5 h-full border-r border-line text-dim hover:text-gold transition-colors cursor-pointer flex items-center justify-center gap-1"
            title="Alertas de precio y brecha"
            aria-label="Alertas"
          >
            <Bell size={14} className={activeAlertsCount > 0 ? 'text-gold' : ''} />
            {activeAlertsCount > 0 && (
              <span className="text-[9.5px] font-mono font-bold text-gold">
                {activeAlertsCount}
              </span>
            )}
          </button>

          <div
            className="flex items-center gap-1.5 px-2 sm:px-2.5 h-full text-[10.5px] font-mono border-r border-line"
            title={`Estado de conexión: ${statusBadge.label}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
            <span className={`hidden sm:inline ${statusBadge.text}`}>{statusBadge.label}</span>
          </div>

          {onOpenSearch && (
            <button
              onClick={onOpenSearch}
              className="flex-shrink-0 flex items-center justify-center gap-2 min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 px-3 h-full bg-card hover:bg-bg text-[11.5px] text-dim hover:text-text transition-colors shadow-sm cursor-pointer"
              title="Buscar cualquier activo (Ctrl + K)"
              aria-label="Buscar activo"
            >
              <Search size={14} className="text-gold" />
              <span className="hidden sm:inline">Buscar</span>
              <kbd className="hidden md:inline text-[9.5px] font-mono px-1.5 py-0.2 rounded bg-bg2 border border-line text-dim/80">
                Ctrl+K
              </kbd>
            </button>
          )}
        </div>
      </div>

      {/* Modal de Configuración del Ticker Superior */}
      {tickerModalOpen && (
        <>
          <div className="fixed inset-0 bg-black/70 z-[85]" onClick={() => setTickerModalOpen(false)} />
          <div className="fixed inset-0 z-[86] flex items-center justify-center p-4 pointer-events-none">
            <div className="pointer-events-auto bg-card border border-line rounded-xl w-full max-w-md p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between border-b border-line pb-2.5">
                <h3 className="text-[14px] font-semibold text-text">Ticker Superior Personalizable</h3>
                <button
                  type="button"
                  onClick={() => setTickerModalOpen(false)}
                  className="text-dim hover:text-text min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-lg hover:bg-bg2 flex items-center justify-center cursor-pointer"
                  aria-label="Cerrar modal"
                >
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleAddTickerSymbol} className="flex gap-2">
                <input
                  type="text"
                  value={newTickerInput}
                  onChange={(e) => setNewTickerInput(e.target.value)}
                  placeholder="Ej: TSLA, GGAL..."
                  className="flex-1 min-w-0 bg-bg2 border border-line rounded px-2.5 py-1.5 text-[16px] sm:text-[12.5px] font-mono text-text focus:outline-none focus:border-gold"
                />
                <button
                  type="submit"
                  className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded bg-gold text-bg font-semibold text-[12px] inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
                >
                  <Plus size={13} />
                  <span>Agregar</span>
                </button>
              </form>
              <div className="flex flex-wrap gap-1.5">
                {tickerSymbols.map((sym) => (
                  <span
                    key={sym}
                    className="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded bg-bg2 border border-line text-[11.5px] font-mono text-text min-h-[40px] sm:min-h-0"
                  >
                    <span>{sym}</span>
                    {tickerSymbols.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setTickerSymbols(tickerSymbols.filter((s) => s !== sym))}
                        className="text-dim hover:text-red min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-1.5 sm:p-1 flex items-center justify-center cursor-pointer"
                        aria-label={`Quitar ${sym}`}
                      >
                        <X size={12} />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Modal de Alertas de Precio y Brecha */}
      {alertsModalOpen && (
        <>
          <div className="fixed inset-0 bg-black/70 z-[85]" onClick={() => setAlertsModalOpen(false)} />
          <div className="fixed inset-0 z-[86] flex items-center justify-center p-4 pointer-events-none">
            <div className="pointer-events-auto bg-card border border-line rounded-xl w-full max-w-md p-4 space-y-3 shadow-2xl max-h-[85vh] flex flex-col">
              <div className="flex items-center justify-between border-b border-line pb-2.5">
                <div className="flex items-center gap-1.5">
                  <Bell size={15} className="text-gold" />
                  <h3 className="text-[14px] font-semibold text-text">Alertas en Vivo</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAlertsModalOpen(false)}
                  className="text-dim hover:text-text min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-lg hover:bg-bg2 flex items-center justify-center cursor-pointer"
                  aria-label="Cerrar modal"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleAddAlert} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={alertSymbol}
                  onChange={(e) => setAlertSymbol(e.target.value)}
                  placeholder="BTC, NVDA, BRECHA_MEP..."
                  className="bg-bg2 border border-line rounded px-2.5 py-1.5 text-[16px] sm:text-[12px] font-mono text-text focus:outline-none focus:border-gold"
                />
                <select
                  value={alertCondition}
                  onChange={(e) => setAlertCondition(e.target.value as 'above' | 'below')}
                  className="bg-bg2 border border-line rounded px-2 py-1.5 text-[16px] sm:text-[12px] font-mono text-text focus:outline-none focus:border-gold"
                >
                  <option value="above">Sube de (&ge;)</option>
                  <option value="below">Baja de (&le;)</option>
                </select>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    step="any"
                    required
                    value={alertTarget}
                    onChange={(e) => setAlertTarget(e.target.value)}
                    placeholder="Objetivo..."
                    className="flex-1 min-w-0 bg-bg2 border border-line rounded px-2 py-1.5 text-[16px] sm:text-[12px] font-mono text-text focus:outline-none focus:border-gold"
                  />
                  <button
                    type="submit"
                    aria-label="Agregar alerta"
                    className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 px-3 sm:px-2.5 py-1.5 rounded bg-gold text-bg font-semibold text-[14px] sm:text-[12px] flex items-center justify-center cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </form>

              <p className="text-[10.5px] text-dim font-mono">
                Soporta cripto (<code>BTC</code>, <code>ETH</code>), acciones (<code>NVDA</code>) o macro AR (<code>BRECHA_MEP</code>, <code>DOLAR_MEP</code>, <code>RIESGO_PAIS</code>).
              </p>

              <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-line">
                {alerts.length === 0 ? (
                  <div className="py-6 text-center text-[12px] text-dim">
                    No tenés alertas configuradas todavía.
                  </div>
                ) : (
                  alerts.map((a) => (
                    <div key={a.id} className="py-2 flex items-center justify-between gap-2 text-[12px]">
                      <div className="font-mono">
                        <b className="text-gold">{a.symbol}</b>{' '}
                        <span className="text-dim">{a.condition === 'above' ? '≥' : '≤'}</span>{' '}
                        <span className="text-text font-semibold">{a.target_value}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void toggleAlert(a.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono border cursor-pointer ${
                            a.is_active
                              ? 'bg-teal/15 text-teal border-teal/30'
                              : 'bg-bg2 text-dim border-line'
                          }`}
                        >
                          {a.is_active ? 'Activa' : 'Pausada'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeAlert(a.id)}
                          className="p-1 text-dim hover:text-red cursor-pointer"
                          aria-label="Eliminar alerta"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
};
