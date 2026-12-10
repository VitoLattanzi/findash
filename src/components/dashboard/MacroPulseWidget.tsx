'use client';

import React, { useMemo } from 'react';
import { Activity, GripHorizontal } from 'lucide-react';
import { useQuotes } from '@/hooks/useQuotes';
import { PriceCell, ChangeCell } from '@/components/common/PriceCell';
import { Asset } from '@/types';

const MACRO_GROUPS: Array<{
  title: string;
  items: Array<{ symbol: string; label: string; prefix?: string; suffix?: string }>;
}> = [
  {
    title: 'Índices Referencia',
    items: [
      { symbol: '^GSPC', label: 'S&P 500', prefix: '' },
      { symbol: '^IXIC', label: 'Nasdaq', prefix: '' },
      { symbol: '^DJI', label: 'Dow Jones', prefix: '' },
      { symbol: '^MERV', label: 'S&P Merval', prefix: '' },
    ],
  },
  {
    title: 'Tasas & Volatilidad',
    items: [
      { symbol: '^TNX', label: 'US 10Y Yield', prefix: '', suffix: '%' },
      { symbol: '^VIX', label: 'CBOE VIX', prefix: '' },
    ],
  },
  {
    title: 'Materias Primas',
    items: [
      { symbol: 'GC=F', label: 'Oro', prefix: '$' },
      { symbol: 'CL=F', label: 'Petróleo WTI', prefix: '$' },
      { symbol: 'NG=F', label: 'Gas Natural', prefix: '$' },
    ],
  },
];

const ALL_MACRO_SYMBOLS = MACRO_GROUPS.flatMap((g) => g.items.map((i) => i.symbol));

interface MacroPulseWidgetProps {
  onSelectAsset?: (asset: Asset) => void;
}

export const MacroPulseWidget: React.FC<MacroPulseWidgetProps> = ({ onSelectAsset }) => {
  const { quotesMap, loading } = useQuotes(ALL_MACRO_SYMBOLS, {
    timeframe: '24h',
    withSpark: false,
  });

  const vixVal = quotesMap['^VIX']?.price ?? null;
  const vixBadge = useMemo(() => {
    if (vixVal == null) return null;
    if (vixVal < 16) return { label: 'Calma', cls: 'text-teal border-teal/30 bg-teal/10' };
    if (vixVal < 25) return { label: 'Normal', cls: 'text-gold border-gold/30 bg-gold/10' };
    return { label: 'Miedo', cls: 'text-red border-red/30 bg-red/10' };
  }, [vixVal]);

  return (
    <div className="bg-card border border-line rounded-[6px] p-4 w-full h-full flex flex-col">
      <div className="draggable-handle flex items-center justify-between pb-2 mb-2 border-b border-line/60 flex-shrink-0">
        <div className="flex items-center gap-1.5">
          <GripHorizontal size={13} className="text-dim/60" />
          <Activity size={13} className="text-gold" />
          <h3 className="text-[13.5px] text-dim font-medium">PANEL MACRO KOYFIN</h3>
        </div>
        {vixBadge && (
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${vixBadge.cls}`}>
            VIX {vixBadge.label}
          </span>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
        {MACRO_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="text-[10px] font-mono uppercase tracking-wider text-gold/90 mb-1">
              {group.title}
            </div>
            <div className="divide-y divide-line/50">
              {group.items.map((item) => {
                const q = quotesMap[item.symbol];
                return (
                  <button
                    key={item.symbol}
                    type="button"
                    onClick={() =>
                      onSelectAsset?.({
                        symbol: item.symbol,
                        name: q?.name || item.label,
                        type: 'stock',
                        price: q?.price ?? null,
                        change: q?.change ?? null,
                        bars: q?.bars ?? [],
                      })
                    }
                    className="w-full py-1.5 flex items-center justify-between text-[12px] hover:bg-bg2/60 px-1 rounded transition-colors cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-semibold text-text">{item.label}</span>
                      <span className="text-[10px] font-mono text-dim">{item.symbol}</span>
                    </div>
                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <PriceCell
                        price={q?.price}
                        currency={item.prefix ?? '$'}
                        suffix={item.suffix ?? ''}
                        loading={loading && q == null}
                        className="text-[12px]"
                      />
                      <ChangeCell
                        change={q?.change}
                        loading={loading && q == null}
                        className="text-[11px] min-w-[66px] text-right"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
