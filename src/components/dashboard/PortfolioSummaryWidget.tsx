'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, GripHorizontal, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { usePersonalization } from '@/context/PersonalizationContext';
import { AssetLogo } from '@/components/common/AssetLogo';
import { ChangeCell } from '@/components/common/PriceCell';
import { useQuotes } from '@/hooks/useQuotes';
import { fmtPrice } from '@/lib/format';
import {
  PortfolioCurrency,
  PortfolioStoreState,
  computePortfolioSummary,
  loadPortfolioState,
  resolveQuoteTickerForHolding,
} from '@/lib/portfolio';

const INITIAL_PORTFOLIO_STATE: PortfolioStoreState = {
  portfolio: {
    id: 'local-default',
    name: 'Mi Cartera Principal',
    base_currency: 'USD',
    is_default: true,
  },
  holdings: [],
  transactions: [],
};

interface PortfolioSummaryWidgetProps {
  onOpenPortfolio?: () => void;
}

export const PortfolioSummaryWidget: React.FC<PortfolioSummaryWidgetProps> = ({
  onOpenPortfolio,
}) => {
  const { user, profile } = useAuth();
  const { maskMoney } = usePersonalization();
  const [store, setStore] = useState<PortfolioStoreState>(INITIAL_PORTFOLIO_STATE);
  const [mepRate, setMepRate] = useState<number | null>(null);
  const [cclRate, setCclRate] = useState<number | null>(null);

  const displayCurrency: PortfolioCurrency =
    profile.preferences.base_currency === 'ARS_MEP' ||
    profile.preferences.base_currency === 'ARS_CCL'
      ? profile.preferences.base_currency
      : 'USD';

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(async () => {
      const next = await loadPortfolioState(user?.id ?? null);
      if (!cancelled) setStore(next);
    });
    fetch('/api/ar-indicators')
      .then((r) => r.json())
      .then((ar) => {
        if (cancelled || !ar) return;
        setMepRate(ar.mep ?? ar.dolares?.mep ?? null);
        setCclRate(ar.ccl ?? ar.dolares?.ccl ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const quoteSymbols = useMemo(
    () => Array.from(new Set(store.holdings.map((h) => resolveQuoteTickerForHolding(h)))),
    [store.holdings]
  );

  const { quotesMap } = useQuotes(quoteSymbols, { timeframe: '24h', withSpark: false });

  const summary = useMemo(
    () =>
      computePortfolioSummary(
        store.holdings,
        { quotes: quotesMap, mepRate, cclRate },
        displayCurrency
      ),
    [store.holdings, quotesMap, mepRate, cclRate, displayCurrency]
  );

  const prefix = displayCurrency === 'USD' ? 'US$ ' : '$ ';

  return (
    <div className="bg-card border border-line rounded-[6px] p-4 w-full h-full flex flex-col justify-between">
      <div className="draggable-handle flex items-center justify-between pb-2 mb-2 border-b border-line/60 flex-shrink-0">
        <div className="flex items-center gap-1.5">
          <GripHorizontal size={13} className="text-dim/60" />
          <Briefcase size={13} className="text-gold" />
          <h3 className="text-[13.5px] text-dim font-medium">MI CARTERA</h3>
        </div>
        {onOpenPortfolio && (
          <button
            type="button"
            onClick={onOpenPortfolio}
            className="inline-flex items-center gap-1 text-[11px] font-mono text-gold hover:underline cursor-pointer"
          >
            <span>Abrir</span>
            <ArrowRight size={11} />
          </button>
        )}
      </div>

      {store.holdings.length === 0 ? (
        <div className="my-auto py-3 text-center space-y-2">
          <p className="text-[12px] text-dim">
            Aún no registraste activos en tu cartera.
          </p>
          {onOpenPortfolio && (
            <button
              type="button"
              onClick={onOpenPortfolio}
              className="px-3 py-1.5 rounded bg-gold/15 hover:bg-gold text-gold hover:text-bg border border-gold/30 text-[11px] font-mono transition-colors cursor-pointer"
            >
              + Cargar tenencias
            </button>
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-y-auto">
          <div>
            <div className="text-[22px] font-display font-semibold text-text tabular-nums">
              {maskMoney(fmtPrice(summary.totalValueDisplay, prefix))}
            </div>
            <div className="flex items-center gap-2 text-[11.5px] font-mono mt-0.5">
              <span className="text-dim">P&amp;L:</span>
              <ChangeCell change={summary.totalPnlPct} />
              <span className="text-dim tabular-nums">
                ({maskMoney(fmtPrice(summary.totalPnlDisplay, prefix))})
              </span>
            </div>
          </div>

          <div className="divide-y divide-line/60">
            {summary.holdings.slice(0, 3).map((row) => (
              <div
                key={row.holding.id}
                className="py-1.5 flex items-center justify-between text-[12px] font-mono"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <AssetLogo
                    symbol={row.holding.symbol}
                    type={row.holding.asset_type === 'crypto' ? 'crypto' : 'stock'}
                    size="xs"
                  />
                  <span className="font-semibold text-text truncate">{row.holding.symbol}</span>
                  <span className="text-[10px] text-dim">{row.weightPct.toFixed(0)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-text tabular-nums">
                    {maskMoney(fmtPrice(row.marketValueDisplay, prefix))}
                  </span>
                  <ChangeCell change={row.pnlPct} withArrow={false} className="text-[11px]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
