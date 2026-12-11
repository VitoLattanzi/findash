import { NextRequest, NextResponse } from 'next/server';
import YahooFinance from 'yahoo-finance2';

const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

export interface FundamentalData {
  symbol: string;
  name: string | null;
  profile: {
    description: string | null;
    ceo: string | null;
    sector: string | null;
    industry: string | null;
    website: string | null;
    country: string | null;
    city: string | null;
    employees: number | null;
  } | null;
  metrics: {
    eps: number | null; // Trailing EPS
    forwardEps: number | null;
    pe: number | null; // Trailing P/E
    forwardPe: number | null;
    marketCap: number | null;
    dividendYield: number | null; // en porcentaje (ej 0.015 -> 1.5%)
    dividendRate: number | null; // monto anual en USD por acción
    dividendFrequency: string | null; // 'Trimestral' | 'Mensual' | 'Semestral' | 'Anual' | 'No distribuye'
    dividendDate: string | null;
    targetPrice: number | null;
    targetHigh: number | null;
    targetLow: number | null;
    recommendation: string | null;
    freeCashFlow: number | null;
    operatingCashFlow: number | null;
    totalCash: number | null;
    totalDebt: number | null;
    debtToEquity: number | null;
    earningsDate: string | null;
    fiftyTwoWeekHigh: number | null;
    fiftyTwoWeekLow: number | null;
  };
}

interface YahooOfficer {
  name?: string;
  title?: string;
}

interface YahooQuoteSummary {
  assetProfile?: {
    shortName?: string;
    longName?: string;
    longBusinessSummary?: string;
    sector?: string;
    industry?: string;
    website?: string;
    country?: string;
    city?: string;
    fullTimeEmployees?: number;
    companyOfficers?: YahooOfficer[];
  };
  defaultKeyStatistics?: {
    trailingEps?: number;
    forwardEps?: number;
  };
  financialData?: {
    targetMeanPrice?: number;
    targetHighPrice?: number;
    targetLowPrice?: number;
    recommendationKey?: string;
    freeCashflow?: number;
    operatingCashflow?: number;
    totalCash?: number;
    totalDebt?: number;
    debtToEquity?: number;
  };
  summaryDetail?: {
    dividendYield?: number;
    trailingAnnualDividendYield?: number;
    dividendRate?: number;
    trailingAnnualDividendRate?: number;
    trailingPE?: number;
    forwardPE?: number;
    marketCap?: number;
    fiftyTwoWeekHigh?: number;
    fiftyTwoWeekLow?: number;
  };
  calendarEvents?: {
    earnings?: {
      earningsDate?: Array<Date | string | number>;
    };
    dividendDate?: Date | string | number;
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get('symbol')?.trim();

  if (!symbol) {
    return NextResponse.json({ error: 'Falta el parámetro "symbol"' }, { status: 400 });
  }

  try {
    const summary = (await yahooFinance.quoteSummary(symbol, {
      modules: [
        'assetProfile',
        'defaultKeyStatistics',
        'financialData',
        'summaryDetail',
        'calendarEvents',
      ],
    })) as unknown as YahooQuoteSummary | null;

    if (!summary) {
      return NextResponse.json({ error: `Sin datos para ${symbol}` }, { status: 404 });
    }

    const ap = summary.assetProfile;
    const ks = summary.defaultKeyStatistics;
    const fd = summary.financialData;
    const sd = summary.summaryDetail;
    const ce = summary.calendarEvents;

    // Obtener nombre del CEO
    let ceoName: string | null = null;
    if (Array.isArray(ap?.companyOfficers) && ap.companyOfficers.length > 0) {
      const ceoOfficer = ap.companyOfficers.find(
        (o: YahooOfficer) =>
          typeof o?.title === 'string' &&
          (o.title.toLowerCase().includes('ceo') ||
            o.title.toLowerCase().includes('chief executive') ||
            o.title.toLowerCase().includes('director general'))
      );
      ceoName = (ceoOfficer?.name || ap.companyOfficers[0]?.name) ?? null;
    }

    // Próxima fecha de balance
    let earningsDateStr: string | null = null;
    if (ce?.earnings?.earningsDate && Array.isArray(ce.earnings.earningsDate) && ce.earnings.earningsDate.length > 0) {
      const rawDate = ce.earnings.earningsDate[0];
      try {
        earningsDateStr = new Date(rawDate).toLocaleDateString('es-AR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
      } catch {
        earningsDateStr = null;
      }
    }

    const dividendYieldPercent =
      typeof sd?.dividendYield === 'number'
        ? sd.dividendYield * 100
        : typeof sd?.trailingAnnualDividendYield === 'number'
        ? sd.trailingAnnualDividendYield * 100
        : null;

    const dividendRateVal =
      typeof sd?.dividendRate === 'number'
        ? sd.dividendRate
        : typeof sd?.trailingAnnualDividendRate === 'number'
        ? sd.trailingAnnualDividendRate
        : null;

    // Determinación de la frecuencia de pago de dividendos
    const MONTHLY_SYMBOLS = new Set(['O', 'MAIN', 'STAG', 'JEPI', 'JEPQ', 'AGNC', 'PSEC', 'HRZN', 'LTC', 'EPR', 'GOOD', 'GAIN']);
    const cleanSym = symbol.toUpperCase().split('.')[0];
    let dividendFreq: string = 'No distribuye';

    if (dividendYieldPercent && dividendYieldPercent > 0) {
      if (MONTHLY_SYMBOLS.has(cleanSym)) {
        dividendFreq = 'Mensual';
      } else if (ap?.country === 'Argentina' || cleanSym.endsWith('.BA')) {
        dividendFreq = 'Anual';
      } else if (ap?.country === 'United Kingdom' || ap?.country === 'Spain' || ap?.country === 'France' || ap?.country === 'Germany') {
        dividendFreq = 'Semestral';
      } else {
        dividendFreq = 'Trimestral';
      }
    }

    let dividendDateStr: string | null = null;
    if (ce?.dividendDate) {
      try {
        dividendDateStr = new Date(ce.dividendDate).toLocaleDateString('es-AR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
      } catch {
        dividendDateStr = null;
      }
    }

    const result: FundamentalData = {
      symbol,
      name: ap?.shortName || ap?.longName || null,
      profile: ap
        ? {
            description: ap.longBusinessSummary || null,
            ceo: ceoName,
            sector: ap.sector || null,
            industry: ap.industry || null,
            website: ap.website || null,
            country: ap.country || null,
            city: ap.city || null,
            employees: typeof ap.fullTimeEmployees === 'number' ? ap.fullTimeEmployees : null,
          }
        : null,
      metrics: {
        eps: typeof ks?.trailingEps === 'number' ? ks.trailingEps : null,
        forwardEps: typeof ks?.forwardEps === 'number' ? ks.forwardEps : null,
        pe: typeof sd?.trailingPE === 'number' ? sd.trailingPE : null,
        forwardPe: typeof sd?.forwardPE === 'number' ? sd.forwardPE : null,
        marketCap: typeof sd?.marketCap === 'number' ? sd.marketCap : null,
        dividendYield: dividendYieldPercent,
        dividendRate: dividendRateVal,
        dividendFrequency: dividendFreq,
        dividendDate: dividendDateStr,
        targetPrice: typeof fd?.targetMeanPrice === 'number' ? fd.targetMeanPrice : null,
        targetHigh: typeof fd?.targetHighPrice === 'number' ? fd.targetHighPrice : null,
        targetLow: typeof fd?.targetLowPrice === 'number' ? fd.targetLowPrice : null,
        recommendation: fd?.recommendationKey || null,
        freeCashFlow: typeof fd?.freeCashflow === 'number' ? fd.freeCashflow : null,
        operatingCashFlow: typeof fd?.operatingCashflow === 'number' ? fd.operatingCashflow : null,
        totalCash: typeof fd?.totalCash === 'number' ? fd.totalCash : null,
        totalDebt: typeof fd?.totalDebt === 'number' ? fd.totalDebt : null,
        debtToEquity: typeof fd?.debtToEquity === 'number' ? fd.debtToEquity : null,
        earningsDate: earningsDateStr,
        fiftyTwoWeekHigh: typeof sd?.fiftyTwoWeekHigh === 'number' ? sd.fiftyTwoWeekHigh : null,
        fiftyTwoWeekLow: typeof sd?.fiftyTwoWeekLow === 'number' ? sd.fiftyTwoWeekLow : null,
      },
    };

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Error al obtener fundamentales de Yahoo Finance' },
      { status: 500 }
    );
  }
}
