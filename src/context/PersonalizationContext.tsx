'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Bell, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { fmtPrice } from '@/lib/format';

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: 'above' | 'below';
  target_value: number;
  is_active: boolean;
}

export interface AlertToast {
  id: string;
  symbol: string;
  message: string;
}

export const DEFAULT_TICKER_SYMBOLS = ['BTC', 'ETH', 'SOL', 'AAPL', 'NVDA', 'MELI'];

const PRIVACY_KEY = 'findash:privacy:v1';
const TICKER_KEY = 'findash:ticker_symbols:v1';
const ALERTS_KEY = 'findash:alerts:v1';

interface PersonalizationContextValue {
  privacyMode: boolean;
  togglePrivacyMode: () => void;
  maskMoney: (formattedValue: string) => string;
  tickerSymbols: string[];
  setTickerSymbols: (symbols: string[]) => void;
  alerts: PriceAlert[];
  addAlert: (symbol: string, condition: 'above' | 'below', targetValue: number) => Promise<void>;
  toggleAlert: (id: string) => Promise<void>;
  removeAlert: (id: string) => Promise<void>;
  toasts: AlertToast[];
  dismissToast: (id: string) => void;
  evaluatePriceMap: (prices: Record<string, number>) => void;
}

const PersonalizationContext = createContext<PersonalizationContextValue | null>(null);

function makeLocalId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const PersonalizationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [privacyMode, setPrivacyMode] = useState(false);
  const [tickerSymbols, setTickerSymbolsState] = useState<string[]>(DEFAULT_TICKER_SYMBOLS);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [toasts, setToasts] = useState<AlertToast[]>([]);
  const triggeredIdsRef = useRef<Set<string>>(new Set());

  // Hidrata configuración local y desde Supabase si hay sesión
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(async () => {
      if (cancelled) return;
      try {
        setPrivacyMode(window.localStorage.getItem(PRIVACY_KEY) === '1');
        const rawTicker = window.localStorage.getItem(TICKER_KEY);
        if (rawTicker) {
          const parsed = JSON.parse(rawTicker);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTickerSymbolsState(parsed);
          }
        }
        const rawAlerts = window.localStorage.getItem(ALERTS_KEY);
        if (rawAlerts) {
          const parsedAlerts = JSON.parse(rawAlerts);
          if (Array.isArray(parsedAlerts)) {
            setAlerts(parsedAlerts);
          }
        }
      } catch {
        // ignore storage errors
      }

      const supabase = createClient();
      if (!supabase || !user) return;

      try {
        const [wlRes, alertsRes] = await Promise.all([
          supabase
            .from('watchlists')
            .select('symbols')
            .eq('user_id', user.id)
            .eq('pinned_to_ticker', true)
            .maybeSingle(),
          supabase
            .from('price_alerts')
            .select('id, symbol, condition, target_value, is_active')
            .eq('user_id', user.id),
        ]);

        if (cancelled) return;
        if (wlRes.data?.symbols && Array.isArray(wlRes.data.symbols) && wlRes.data.symbols.length > 0) {
          setTickerSymbolsState(wlRes.data.symbols);
          try {
            window.localStorage.setItem(TICKER_KEY, JSON.stringify(wlRes.data.symbols));
          } catch {
            // ignore
          }
        }
        if (Array.isArray(alertsRes.data)) {
          const mapped: PriceAlert[] = alertsRes.data.map((r) => ({
            id: r.id,
            symbol: r.symbol,
            condition: r.condition === 'below' ? 'below' : 'above',
            target_value: Number(r.target_value),
            is_active: Boolean(r.is_active),
          }));
          setAlerts(mapped);
          try {
            window.localStorage.setItem(ALERTS_KEY, JSON.stringify(mapped));
          } catch {
            // ignore
          }
        }
      } catch {
        // ignore remote load errors
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const togglePrivacyMode = useCallback(() => {
    setPrivacyMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(PRIVACY_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const maskMoney = useCallback(
    (formattedValue: string) => (privacyMode ? '$ •••••' : formattedValue),
    [privacyMode]
  );

  const setTickerSymbols = useCallback(
    (symbols: string[]) => {
      const clean = Array.from(
        new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean))
      ).slice(0, 15);
      const next = clean.length > 0 ? clean : DEFAULT_TICKER_SYMBOLS;
      setTickerSymbolsState(next);
      try {
        window.localStorage.setItem(TICKER_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }

      const supabase = createClient();
      if (supabase && user) {
        void (async () => {
          const { data: existing } = await supabase
            .from('watchlists')
            .select('id')
            .eq('user_id', user.id)
            .eq('pinned_to_ticker', true)
            .maybeSingle();

          if (existing?.id) {
            await supabase.from('watchlists').update({ symbols: next }).eq('id', existing.id);
          } else {
            await supabase.from('watchlists').insert({
              user_id: user.id,
              name: 'Ticker Superior',
              symbols: next,
              pinned_to_ticker: true,
            });
          }
        })();
      }
    },
    [user]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const evaluatePriceMap = useCallback(
    (prices: Record<string, number>) => {
      if (alerts.length === 0) return;

      const fired: Array<{ alert: PriceAlert; current: number }> = [];
      for (const a of alerts) {
        if (!a.is_active || triggeredIdsRef.current.has(a.id)) continue;
        const val = prices[a.symbol.toUpperCase()];
        if (typeof val !== 'number' || !Number.isFinite(val)) continue;
        const hit =
          a.condition === 'above' ? val >= a.target_value : val <= a.target_value;
        if (hit) {
          triggeredIdsRef.current.add(a.id);
          fired.push({ alert: a, current: val });
        }
      }

      if (fired.length === 0) return;

      setToasts((prev) => [
        ...prev,
        ...fired.map(({ alert, current }) => ({
          id: `${alert.id}-${Date.now()}`,
          symbol: alert.symbol,
          message:
            alert.symbol === 'BRECHA_MEP'
              ? `Brecha MEP ${alert.condition === 'above' ? 'superó' : 'cayó bajo'} ${alert.target_value}% (actual: ${current.toFixed(1)}%)`
              : `${alert.symbol} ${alert.condition === 'above' ? 'alcanzó' : 'bajó de'} ${fmtPrice(alert.target_value)} (actual: ${fmtPrice(current)})`,
        })),
      ]);

      // Desactiva alertas disparadas para no repetir notificaciones
      const firedIds = new Set(fired.map((f) => f.alert.id));
      setAlerts((prev) => {
        const next = prev.map((a) => (firedIds.has(a.id) ? { ...a, is_active: false } : a));
        try {
          window.localStorage.setItem(ALERTS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      const supabase = createClient();
      if (supabase && user) {
        for (const f of fired) {
          void supabase
            .from('price_alerts')
            .update({ is_active: false })
            .eq('id', f.alert.id)
            .eq('user_id', user.id);
        }
      }
    },
    [alerts, user]
  );

  // Evaluación periódica de alertas contra /api/quotes y /api/ar-indicators cada 45s
  useEffect(() => {
    const activeAlerts = alerts.filter((a) => a.is_active);
    if (activeAlerts.length === 0) return;

    const macroKeys = new Set(['BRECHA_MEP', 'DOLAR_MEP', 'DOLAR_BLUE', 'DOLAR_CCL', 'RIESGO_PAIS']);
    const stockSymbols = activeAlerts
      .map((a) => a.symbol.toUpperCase())
      .filter((s) => !macroKeys.has(s));
    const needsMacro = activeAlerts.some((a) => macroKeys.has(a.symbol.toUpperCase()));

    const check = async () => {
      const priceMap: Record<string, number> = {};
      if (stockSymbols.length > 0) {
        try {
          const res = await fetch(`/api/quotes?s=${encodeURIComponent(stockSymbols.join(','))}`);
          if (res.ok) {
            const list = await res.json();
            if (Array.isArray(list)) {
              for (const q of list) {
                if (q?.symbol && typeof q.price === 'number') {
                  priceMap[q.symbol.toUpperCase()] = q.price;
                }
              }
            }
          }
        } catch {
          // ignore
        }
      }
      if (needsMacro) {
        try {
          const res = await fetch('/api/ar-indicators');
          if (res.ok) {
            const ar = await res.json();
            if (typeof ar?.brechaMep === 'number') priceMap['BRECHA_MEP'] = ar.brechaMep;
            if (typeof ar?.mep === 'number') priceMap['DOLAR_MEP'] = ar.mep;
            if (typeof ar?.blue === 'number') priceMap['DOLAR_BLUE'] = ar.blue;
            if (typeof ar?.ccl === 'number') priceMap['DOLAR_CCL'] = ar.ccl;
            if (typeof ar?.riesgoPais === 'number') priceMap['RIESGO_PAIS'] = ar.riesgoPais;
          }
        } catch {
          // ignore
        }
      }
      if (Object.keys(priceMap).length > 0) {
        evaluatePriceMap(priceMap);
      }
    };

    const timer = setInterval(() => void check(), 45_000);
    return () => clearInterval(timer);
  }, [alerts, evaluatePriceMap]);

  const addAlert = useCallback(
    async (symbol: string, condition: 'above' | 'below', targetValue: number) => {
      const cleanSymbol = symbol.trim().toUpperCase();
      if (!cleanSymbol || !Number.isFinite(targetValue)) return;

      let createdId = makeLocalId();
      const supabase = createClient();
      if (supabase && user) {
        const { data } = await supabase
          .from('price_alerts')
          .insert({
            user_id: user.id,
            symbol: cleanSymbol,
            condition,
            target_value: targetValue,
            is_active: true,
          })
          .select('id')
          .single();
        if (data?.id) createdId = data.id;
      }

      const item: PriceAlert = {
        id: createdId,
        symbol: cleanSymbol,
        condition,
        target_value: targetValue,
        is_active: true,
      };

      setAlerts((prev) => {
        const next = [item, ...prev];
        try {
          window.localStorage.setItem(ALERTS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [user]
  );

  const toggleAlert = useCallback(
    async (id: string) => {
      let nextState = true;
      setAlerts((prev) => {
        const next = prev.map((a) => {
          if (a.id !== id) return a;
          nextState = !a.is_active;
          if (nextState) triggeredIdsRef.current.delete(id);
          return { ...a, is_active: nextState };
        });
        try {
          window.localStorage.setItem(ALERTS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      const supabase = createClient();
      if (supabase && user) {
        await supabase
          .from('price_alerts')
          .update({ is_active: nextState })
          .eq('id', id)
          .eq('user_id', user.id);
      }
    },
    [user]
  );

  const removeAlert = useCallback(
    async (id: string) => {
      triggeredIdsRef.current.delete(id);
      setAlerts((prev) => {
        const next = prev.filter((a) => a.id !== id);
        try {
          window.localStorage.setItem(ALERTS_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      const supabase = createClient();
      if (supabase && user) {
        await supabase
          .from('price_alerts')
          .delete()
          .eq('id', id)
          .eq('user_id', user.id);
      }
    },
    [user]
  );

  const value = useMemo<PersonalizationContextValue>(
    () => ({
      privacyMode,
      togglePrivacyMode,
      maskMoney,
      tickerSymbols,
      setTickerSymbols,
      alerts,
      addAlert,
      toggleAlert,
      removeAlert,
      toasts,
      dismissToast,
      evaluatePriceMap,
    }),
    [
      privacyMode,
      togglePrivacyMode,
      maskMoney,
      tickerSymbols,
      setTickerSymbols,
      alerts,
      addAlert,
      toggleAlert,
      removeAlert,
      toasts,
      dismissToast,
      evaluatePriceMap,
    ]
  );

  return (
    <PersonalizationContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="fixed bottom-16 md:bottom-5 right-4 z-[95] flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="bg-card border border-gold/50 rounded-lg p-3 shadow-2xl flex items-start gap-2.5 text-[12px]"
            >
              <Bell size={15} className="text-gold flex-shrink-0 mt-0.5 animate-pulse" />
              <div className="flex-1 min-w-0">
                <div className="font-mono font-bold text-gold text-[11px]">
                  Alerta FinDash · {t.symbol}
                </div>
                <div className="text-text leading-snug">{t.message}</div>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-dim hover:text-text cursor-pointer"
                aria-label="Descartar alerta"
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </PersonalizationContext.Provider>
  );
};

export function usePersonalization(): PersonalizationContextValue {
  const ctx = useContext(PersonalizationContext);
  if (!ctx) {
    throw new Error('usePersonalization debe utilizarse dentro de <PersonalizationProvider>');
  }
  return ctx;
}
