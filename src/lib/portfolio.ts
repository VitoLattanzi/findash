import { createClient } from '@/lib/supabase/client';
import { CEDEARS_LIST } from '@/lib/argentina';

export type PortfolioAssetType = 'stock' | 'crypto' | 'cedear' | 'bond' | 'etf';
export type PortfolioCurrency = 'USD' | 'ARS_MEP' | 'ARS_CCL';

export interface Portfolio {
  id: string;
  name: string;
  base_currency: PortfolioCurrency;
  is_default: boolean;
}

export interface PortfolioHolding {
  id: string;
  portfolio_id: string;
  symbol: string;
  asset_type: PortfolioAssetType;
  quantity: number;
  avg_buy_price: number;
  buy_currency: string;
  notes?: string | null;
}

export interface PortfolioTransaction {
  id: string;
  portfolio_id: string;
  symbol: string;
  side: 'buy' | 'sell';
  quantity: number;
  price: number;
  fee: number;
  executed_at: string;
}

export interface PortfolioStoreState {
  portfolio: Portfolio;
  holdings: PortfolioHolding[];
  transactions: PortfolioTransaction[];
}

export interface LiveQuoteSnapshot {
  price: number | null;
  changePct: number | null;
  bars?: number[] | null;
  name?: string | null;
}

export interface LivePortfolioRates {
  quotes: Record<string, LiveQuoteSnapshot>;
  mepRate: number | null;
  cclRate: number | null;
}

export interface EnrichedHolding {
  holding: PortfolioHolding;
  displayName: string;
  unitPriceUsd: number | null;
  unitPriceDisplay: number | null;
  marketValueUsd: number | null;
  marketValueDisplay: number | null;
  costBasisUsd: number;
  costBasisDisplay: number | null;
  pnlDisplay: number | null;
  pnlPct: number | null;
  dayChangePct: number | null;
  dayPnlDisplay: number | null;
  weightPct: number;
  bars: number[];
}

export interface AllocationSlice {
  assetType: PortfolioAssetType;
  label: string;
  valueDisplay: number;
  pct: number;
}

export interface PortfolioSummary {
  holdings: EnrichedHolding[];
  totalValueUsd: number;
  totalValueDisplay: number | null;
  totalCostUsd: number;
  totalCostDisplay: number | null;
  totalPnlDisplay: number | null;
  totalPnlPct: number | null;
  dayPnlDisplay: number | null;
  dayPnlPct: number | null;
  allocation: AllocationSlice[];
}

export const PORTFOLIO_STORAGE_KEY = 'findash:portfolio:v1';
const LEGACY_PORTFOLIO_KEY = 'findash_cartera';

const DEFAULT_PORTFOLIO_STATE: PortfolioStoreState = {
  portfolio: {
    id: 'local-default',
    name: 'Mi Cartera Principal',
    base_currency: 'USD',
    is_default: true,
  },
  holdings: [],
  transactions: [],
};

const ASSET_TYPE_LABELS: Record<PortfolioAssetType, string> = {
  stock: 'Acciones',
  crypto: 'Cripto',
  cedear: 'CEDEARs',
  bond: 'Bonos',
  etf: 'ETFs',
};

function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function readLocalPortfolio(): PortfolioStoreState {
  if (typeof window === 'undefined') return DEFAULT_PORTFOLIO_STATE;
  try {
    const raw = window.localStorage.getItem(PORTFOLIO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PortfolioStoreState>;
      return {
        portfolio: parsed.portfolio ?? DEFAULT_PORTFOLIO_STATE.portfolio,
        holdings: Array.isArray(parsed.holdings) ? parsed.holdings : [],
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      };
    }

    // Migración automática desde findash_cartera v1 legacy si existe
    const legacyRaw = window.localStorage.getItem(LEGACY_PORTFOLIO_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Array<{ activo?: string; cantidad?: number; precio?: number }>;
      if (Array.isArray(legacy) && legacy.length > 0) {
        const migrated: PortfolioHolding[] = legacy
          .filter((item) => item?.activo && Number(item.cantidad) > 0)
          .map((item) => {
            const sym = String(item.activo).trim().toUpperCase();
            const isCrypto = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE'].includes(sym);
            return {
              id: makeId(),
              portfolio_id: 'local-default',
              symbol: sym,
              asset_type: isCrypto ? 'crypto' : 'stock',
              quantity: Number(item.cantidad),
              avg_buy_price: Number(item.precio) || 0,
              buy_currency: 'USD',
              notes: 'Migrado de cartera local',
            };
          });
        const state: PortfolioStoreState = {
          ...DEFAULT_PORTFOLIO_STATE,
          holdings: migrated,
        };
        writeLocalPortfolio(state);
        return state;
      }
    }
  } catch {
    // ignore corrupted localStorage
  }
  return DEFAULT_PORTFOLIO_STATE;
}

export function writeLocalPortfolio(state: PortfolioStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export async function loadPortfolioState(userId: string | null): Promise<PortfolioStoreState> {
  const local = readLocalPortfolio();
  const supabase = createClient();
  if (!supabase || !userId) return local;

  try {
    let { data: portfolios } = await supabase
      .from('portfolios')
      .select('id, name, base_currency, is_default')
      .eq('user_id', userId)
      .order('is_default', { ascending: false });

    if (!portfolios || portfolios.length === 0) {
      const { data: created } = await supabase
        .from('portfolios')
        .insert({
          user_id: userId,
          name: 'Mi Cartera Principal',
          base_currency: 'USD',
          is_default: true,
        })
        .select('id, name, base_currency, is_default')
        .single();
      portfolios = created ? [created] : [];
    }

    const activePortfolio = portfolios[0];
    if (!activePortfolio) return local;

    const [holdingsRes, txRes] = await Promise.all([
      supabase
        .from('portfolio_holdings')
        .select('id, portfolio_id, symbol, asset_type, quantity, avg_buy_price, buy_currency, notes')
        .eq('portfolio_id', activePortfolio.id)
        .eq('user_id', userId),
      supabase
        .from('portfolio_transactions')
        .select('id, portfolio_id, symbol, side, quantity, price, fee, executed_at')
        .eq('portfolio_id', activePortfolio.id)
        .eq('user_id', userId)
        .order('executed_at', { ascending: false })
        .limit(50),
    ]);

    const nextState: PortfolioStoreState = {
      portfolio: {
        id: activePortfolio.id,
        name: activePortfolio.name,
        base_currency: (activePortfolio.base_currency as PortfolioCurrency) || 'USD',
        is_default: Boolean(activePortfolio.is_default),
      },
      holdings: (holdingsRes.data ?? []).map((h) => ({
        id: h.id,
        portfolio_id: h.portfolio_id,
        symbol: h.symbol,
        asset_type: (h.asset_type as PortfolioAssetType) || 'stock',
        quantity: Number(h.quantity),
        avg_buy_price: Number(h.avg_buy_price),
        buy_currency: h.buy_currency || 'USD',
        notes: h.notes ?? null,
      })),
      transactions: (txRes.data ?? []).map((t) => ({
        id: t.id,
        portfolio_id: t.portfolio_id,
        symbol: t.symbol,
        side: t.side === 'sell' ? 'sell' : 'buy',
        quantity: Number(t.quantity),
        price: Number(t.price),
        fee: Number(t.fee) || 0,
        executed_at: t.executed_at,
      })),
    };

    writeLocalPortfolio(nextState);
    return nextState;
  } catch {
    return local;
  }
}

export interface TransactionInput {
  symbol: string;
  asset_type: PortfolioAssetType;
  side: 'buy' | 'sell';
  quantity: number;
  price: number;
  fee?: number;
  notes?: string;
}

export async function recordPortfolioTransaction(
  userId: string | null,
  current: PortfolioStoreState,
  input: TransactionInput
): Promise<PortfolioStoreState> {
  const cleanSymbol = input.symbol.trim().toUpperCase();
  const qty = Math.max(0, Number(input.quantity));
  const price = Math.max(0, Number(input.price));
  const fee = Math.max(0, Number(input.fee ?? 0));

  if (!cleanSymbol || qty <= 0) return current;

  const existing = current.holdings.find(
    (h) => h.symbol.toUpperCase() === cleanSymbol && h.asset_type === input.asset_type
  );

  let nextHoldings = [...current.holdings];
  let updatedHolding: PortfolioHolding | null = null;
  let removedHoldingId: string | null = null;

  if (input.side === 'buy') {
    if (existing) {
      const totalQty = existing.quantity + qty;
      const newAvg =
        totalQty > 0 ? (existing.quantity * existing.avg_buy_price + qty * price + fee) / totalQty : price;
      updatedHolding = {
        ...existing,
        quantity: totalQty,
        avg_buy_price: newAvg,
        notes: input.notes ?? existing.notes,
      };
      nextHoldings = nextHoldings.map((h) => (h.id === existing.id ? updatedHolding! : h));
    } else {
      const effectiveCost = qty > 0 ? (qty * price + fee) / qty : price;
      updatedHolding = {
        id: makeId(),
        portfolio_id: current.portfolio.id,
        symbol: cleanSymbol,
        asset_type: input.asset_type,
        quantity: qty,
        avg_buy_price: effectiveCost,
        buy_currency: 'USD',
        notes: input.notes ?? null,
      };
      nextHoldings = [updatedHolding, ...nextHoldings];
    }
  } else if (existing) {
    const remainingQty = Math.max(0, existing.quantity - qty);
    if (remainingQty <= 1e-8) {
      removedHoldingId = existing.id;
      nextHoldings = nextHoldings.filter((h) => h.id !== existing.id);
    } else {
      updatedHolding = {
        ...existing,
        quantity: remainingQty,
      };
      nextHoldings = nextHoldings.map((h) => (h.id === existing.id ? updatedHolding! : h));
    }
  }

  const tx: PortfolioTransaction = {
    id: makeId(),
    portfolio_id: current.portfolio.id,
    symbol: cleanSymbol,
    side: input.side,
    quantity: qty,
    price,
    fee,
    executed_at: new Date().toISOString(),
  };

  const nextState: PortfolioStoreState = {
    ...current,
    holdings: nextHoldings,
    transactions: [tx, ...current.transactions].slice(0, 50),
  };

  writeLocalPortfolio(nextState);

  const supabase = createClient();
  if (supabase && userId) {
    try {
      await supabase.from('portfolio_transactions').insert({
        id: tx.id,
        portfolio_id: current.portfolio.id,
        user_id: userId,
        symbol: tx.symbol,
        side: tx.side,
        quantity: tx.quantity,
        price: tx.price,
        fee: tx.fee,
        executed_at: tx.executed_at,
      });

      if (removedHoldingId) {
        await supabase
          .from('portfolio_holdings')
          .delete()
          .eq('id', removedHoldingId)
          .eq('user_id', userId);
      } else if (updatedHolding) {
        await supabase.from('portfolio_holdings').upsert(
          {
            id: updatedHolding.id,
            portfolio_id: current.portfolio.id,
            user_id: userId,
            symbol: updatedHolding.symbol,
            asset_type: updatedHolding.asset_type,
            quantity: updatedHolding.quantity,
            avg_buy_price: updatedHolding.avg_buy_price,
            buy_currency: updatedHolding.buy_currency,
            notes: updatedHolding.notes ?? null,
          },
          { onConflict: 'portfolio_id,symbol,asset_type' }
        );
      }
    } catch {
      // Mantiene consistencia local
    }
  }

  return nextState;
}

export async function removePortfolioHolding(
  userId: string | null,
  current: PortfolioStoreState,
  holdingId: string
): Promise<PortfolioStoreState> {
  const nextState: PortfolioStoreState = {
    ...current,
    holdings: current.holdings.filter((h) => h.id !== holdingId),
  };
  writeLocalPortfolio(nextState);

  const supabase = createClient();
  if (supabase && userId) {
    try {
      await supabase
        .from('portfolio_holdings')
        .delete()
        .eq('id', holdingId)
        .eq('user_id', userId);
    } catch {
      // ignore
    }
  }

  return nextState;
}

export function resolveQuoteTickerForHolding(h: PortfolioHolding): string {
  const sym = h.symbol.trim().toUpperCase();
  if (h.asset_type === 'crypto') {
    return sym.endsWith('-USD') ? sym : `${sym}-USD`;
  }
  if (h.asset_type === 'cedear') {
    const match = CEDEARS_LIST.find((c) => c.ticker === sym);
    return match ? match.underlying : sym;
  }
  return sym;
}

export function convertUsdAmount(
  amountUsd: number,
  currency: PortfolioCurrency,
  mepRate: number | null,
  cclRate: number | null
): number | null {
  if (!Number.isFinite(amountUsd)) return null;
  if (currency === 'USD') return amountUsd;
  if (currency === 'ARS_MEP') return mepRate && mepRate > 0 ? amountUsd * mepRate : null;
  if (currency === 'ARS_CCL') return cclRate && cclRate > 0 ? amountUsd * cclRate : null;
  return amountUsd;
}

export function computePortfolioSummary(
  holdings: PortfolioHolding[],
  rates: LivePortfolioRates,
  displayCurrency: PortfolioCurrency
): PortfolioSummary {
  const { quotes, mepRate, cclRate } = rates;

  const partial = holdings.map((h) => {
    const quoteSym = resolveQuoteTickerForHolding(h);
    const snap = quotes[quoteSym] ?? quotes[h.symbol.toUpperCase()];

    let unitPriceUsd = snap?.price ?? null;
    // Si es CEDEAR y encontramos su ratio oficial, ajustamos cada CEDEAR a su fracción equivalente en USD
    if (h.asset_type === 'cedear' && unitPriceUsd != null) {
      const cedear = CEDEARS_LIST.find((c) => c.ticker === h.symbol.toUpperCase());
      if (cedear && cedear.ratio > 0) {
        unitPriceUsd = unitPriceUsd / cedear.ratio;
      }
    }

    const marketValueUsd = unitPriceUsd != null ? unitPriceUsd * h.quantity : null;
    const costBasisUsd = h.avg_buy_price * h.quantity;

    const unitPriceDisplay =
      unitPriceUsd != null ? convertUsdAmount(unitPriceUsd, displayCurrency, mepRate, cclRate) : null;
    const marketValueDisplay =
      marketValueUsd != null ? convertUsdAmount(marketValueUsd, displayCurrency, mepRate, cclRate) : null;
    const costBasisDisplay = convertUsdAmount(costBasisUsd, displayCurrency, mepRate, cclRate);

    const pnlDisplay =
      marketValueDisplay != null && costBasisDisplay != null
        ? marketValueDisplay - costBasisDisplay
        : null;
    const pnlPct =
      marketValueUsd != null && costBasisUsd > 0
        ? ((marketValueUsd - costBasisUsd) / costBasisUsd) * 100
        : null;

    const dayChangePct = snap?.changePct ?? null;
    const dayPnlDisplay =
      marketValueDisplay != null && dayChangePct != null
        ? marketValueDisplay * (dayChangePct / 100)
        : null;

    return {
      holding: h,
      displayName: snap?.name || h.symbol,
      unitPriceUsd,
      unitPriceDisplay,
      marketValueUsd,
      marketValueDisplay,
      costBasisUsd,
      costBasisDisplay,
      pnlDisplay,
      pnlPct,
      dayChangePct,
      dayPnlDisplay,
      bars: snap?.bars ?? [],
    };
  });

  const totalValueUsd = partial.reduce((acc, item) => acc + (item.marketValueUsd ?? item.costBasisUsd), 0);
  const totalCostUsd = partial.reduce((acc, item) => acc + item.costBasisUsd, 0);

  const enriched: EnrichedHolding[] = partial.map((item) => {
    const numerator = item.marketValueUsd ?? item.costBasisUsd;
    return {
      ...item,
      weightPct: totalValueUsd > 0 ? (numerator / totalValueUsd) * 100 : 0,
    };
  });

  const totalValueDisplay = convertUsdAmount(totalValueUsd, displayCurrency, mepRate, cclRate);
  const totalCostDisplay = convertUsdAmount(totalCostUsd, displayCurrency, mepRate, cclRate);
  const totalPnlDisplay =
    totalValueDisplay != null && totalCostDisplay != null ? totalValueDisplay - totalCostDisplay : null;
  const totalPnlPct = totalCostUsd > 0 ? ((totalValueUsd - totalCostUsd) / totalCostUsd) * 100 : null;

  const hasAnyDayPnl = enriched.some((e) => e.dayPnlDisplay != null);
  const dayPnlDisplay = hasAnyDayPnl
    ? enriched.reduce((acc, e) => acc + (e.dayPnlDisplay ?? 0), 0)
    : null;
  const dayPnlPct =
    dayPnlDisplay != null && totalValueDisplay != null && totalValueDisplay > 0
      ? (dayPnlDisplay / totalValueDisplay) * 100
      : null;

  // Distribución por clase de activo
  const byType = new Map<PortfolioAssetType, number>();
  for (const item of enriched) {
    const val = item.marketValueDisplay ?? item.costBasisDisplay ?? 0;
    byType.set(item.holding.asset_type, (byType.get(item.holding.asset_type) ?? 0) + val);
  }
  const totalAlloc = Array.from(byType.values()).reduce((a, b) => a + b, 0);
  const allocation: AllocationSlice[] = Array.from(byType.entries())
    .map(([assetType, valueDisplay]) => ({
      assetType,
      label: ASSET_TYPE_LABELS[assetType],
      valueDisplay,
      pct: totalAlloc > 0 ? (valueDisplay / totalAlloc) * 100 : 0,
    }))
    .sort((a, b) => b.valueDisplay - a.valueDisplay);

  return {
    holdings: enriched.sort(
      (a, b) => (b.marketValueUsd ?? b.costBasisUsd) - (a.marketValueUsd ?? a.costBasisUsd)
    ),
    totalValueUsd,
    totalValueDisplay,
    totalCostUsd,
    totalCostDisplay,
    totalPnlDisplay,
    totalPnlPct,
    dayPnlDisplay,
    dayPnlPct,
    allocation,
  };
}
