import YahooFinance from 'yahoo-finance2';
import { fetchRssFeed } from '@/lib/rss';

export type CalendarEventType = 'earnings' | 'macro' | 'launch';
export type CalendarImportance = 'high' | 'medium';

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  timeLabel: string;
  type: CalendarEventType;
  symbol?: string;
  title: string;
  subtitle?: string;
  epsEstimate?: string;
  fiscalQuarter?: string;
  marketCap?: number;
  importance: CalendarImportance;
  source: string;
  daysUntil: number;
}

export interface CalendarResponse {
  events: CalendarEvent[];
  updatedAt: string;
  rangeDays: number;
  sources: string[];
}

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const ARG_ADRS = new Set([
  'YPF',
  'GGAL',
  'MELI',
  'BMA',
  'PAM',
  'VIST',
  'GLOB',
  'DESP',
  'SUPV',
  'BBAR',
  'LOMA',
  'CEPU',
  'TGS',
  'CRESY',
  'IRS',
  'EDN',
  'BIOX',
]);

const MEGA_CAPS = new Set([
  'AAPL',
  'MSFT',
  'NVDA',
  'AMZN',
  'GOOGL',
  'GOOG',
  'META',
  'TSLA',
  'AVGO',
  'ORCL',
  'COST',
  'ADBE',
  'CRM',
  'NKE',
  'NFLX',
  'AMD',
  'INTC',
  'JPM',
  'BAC',
  'GS',
  'MS',
  'WMT',
  'KO',
  'PEP',
  'V',
  'MA',
  'DIS',
  'UBER',
  'PLTR',
  'COIN',
  'MU',
  'FDX',
  'ACN',
  'LEN',
  'GIS',
  'CCL',
  'KMX',
  'STZ',
  'CAG',
  'DRI',
  'PAYX',
  'CTAS',
]);

const YAHOO_FALLBACK_TICKERS = [
  'AAPL',
  'MSFT',
  'NVDA',
  'AMZN',
  'GOOGL',
  'META',
  'TSLA',
  'AVGO',
  'ORCL',
  'COST',
  'ADBE',
  'CRM',
  'NKE',
  'MELI',
  'YPF',
  'GGAL',
];

// Fechas oficiales programadas de decisión FOMC (2026–2027)
const FOMC_DECISION_DATES = [
  '2026-01-28',
  '2026-03-18',
  '2026-04-29',
  '2026-06-17',
  '2026-07-29',
  '2026-09-16',
  '2026-10-28',
  '2026-12-09',
  '2027-01-27',
  '2027-03-17',
  '2027-04-28',
  '2027-06-09',
  '2027-07-28',
  '2027-09-22',
  '2027-11-03',
  '2027-12-15',
];

const MS_PER_DAY = 86_400_000;
const yahooFinance = new YahooFinance({ suppressNotices: ['yahooSurvey'] });

interface NasdaqEarningsRow {
  symbol?: string;
  name?: string;
  time?: string;
  marketCap?: string;
  fiscalQuarterEnding?: string;
  epsForecast?: string;
}

interface NasdaqEarningsApiResponse {
  data?: {
    rows?: NasdaqEarningsRow[] | null;
  } | null;
}

interface YahooCalendarSummary {
  price?: {
    shortName?: string;
    longName?: string;
    marketCap?: number;
  };
  calendarEvents?: {
    earnings?: {
      earningsDate?: Array<Date | string | number>;
      earningsAverage?: number;
    };
  };
}

function getMarketTodayUtc(): Date {
  try {
    const nyIso = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const parsed = Date.parse(`${nyIso}T00:00:00Z`);
    if (Number.isFinite(parsed)) {
      return new Date(parsed);
    }
  } catch {
    // Fallback abajo
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function formatUtcIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function diffDaysUtc(targetIso: string, todayUtc: Date): number {
  const targetMs = Date.parse(`${targetIso}T00:00:00Z`);
  if (!Number.isFinite(targetMs)) return -1;
  return Math.round((targetMs - todayUtc.getTime()) / MS_PER_DAY);
}

function parseNasdaqMarketCap(raw?: string): number | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return undefined;
  const parsed = Number(digits);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function mapNasdaqTimeLabel(rawTime?: string): string {
  const t = (rawTime || '').toLowerCase();
  if (t.includes('pre')) return 'Pre-market';
  if (t.includes('after')) return 'After-hours';
  return 'Horario a confirmar';
}

function cleanCompanyName(rawName?: string, fallbackSymbol = ''): string {
  const s = (rawName || '').trim();
  return s || fallbackSymbol;
}

async function fetchNasdaqEarningsForDate(
  dateIso: string,
  todayUtc: Date
): Promise<CalendarEvent[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(
      `https://api.nasdaq.com/api/calendar/earnings?date=${encodeURIComponent(dateIso)}`,
      {
        cache: 'no-store',
        headers: {
          'User-Agent': BROWSER_UA,
          Accept: 'application/json, text/plain, */*',
          Origin: 'https://www.nasdaq.com',
          Referer: 'https://www.nasdaq.com/market-activity/earnings',
        },
        signal: controller.signal,
      }
    );
    if (!res.ok) return [];

    const json = (await res.json()) as NasdaqEarningsApiResponse;
    const rows = json?.data?.rows;
    if (!Array.isArray(rows) || rows.length === 0) return [];

    const daysUntil = diffDaysUtc(dateIso, todayUtc);
    const ranked = rows
      .filter((row): row is NasdaqEarningsRow & { symbol: string } => Boolean(row?.symbol?.trim()))
      .map((row) => {
        const symbol = row.symbol.trim().toUpperCase();
        const marketCap = parseNasdaqMarketCap(row.marketCap);
        const isAdr = ARG_ADRS.has(symbol);
        const isMega = MEGA_CAPS.has(symbol);
        return { row, symbol, marketCap, isAdr, isMega };
      })
      .filter(
        (entry) =>
          entry.isAdr ||
          entry.isMega ||
          (entry.marketCap !== undefined && entry.marketCap >= 5_000_000_000)
      )
      .sort((a, b) => {
        const prioA = (a.isAdr ? 2 : 0) + (a.isMega ? 1 : 0);
        const prioB = (b.isAdr ? 2 : 0) + (b.isMega ? 1 : 0);
        if (prioB !== prioA) return prioB - prioA;
        return (b.marketCap ?? 0) - (a.marketCap ?? 0);
      })
      .slice(0, 6);

    return ranked.map(({ row, symbol, marketCap, isAdr, isMega }) => {
      const eps = (row.epsForecast || '').trim();
      const fiscalQuarter = (row.fiscalQuarterEnding || '').trim();
      const title = cleanCompanyName(row.name, symbol);
      const importance: CalendarImportance =
        isAdr || isMega || (marketCap ?? 0) >= 40_000_000_000 ? 'high' : 'medium';

      return {
        id: `earnings:${symbol}:${dateIso}`,
        date: dateIso,
        timeLabel: mapNasdaqTimeLabel(row.time),
        type: 'earnings',
        symbol,
        title,
        subtitle: isAdr ? 'ADR Argentino · Balance trimestral' : 'Balance trimestral Wall St',
        ...(eps ? { epsEstimate: eps } : {}),
        ...(fiscalQuarter ? { fiscalQuarter } : {}),
        ...(marketCap ? { marketCap } : {}),
        importance,
        source: 'Nasdaq',
        daysUntil,
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchNasdaqEarnings(
  todayUtc: Date,
  rangeDays: number
): Promise<CalendarEvent[]> {
  const businessDates: string[] = [];
  for (let offset = 0; offset <= rangeDays && businessDates.length < 10; offset++) {
    const d = new Date(todayUtc.getTime() + offset * MS_PER_DAY);
    const day = d.getUTCDay();
    if (day === 0 || day === 6) continue;
    businessDates.push(formatUtcIsoDate(d));
  }

  const settled = await Promise.allSettled(
    businessDates.map((dateIso) => fetchNasdaqEarningsForDate(dateIso, todayUtc))
  );

  return settled
    .filter((r): r is PromiseFulfilledResult<CalendarEvent[]> => r.status === 'fulfilled')
    .flatMap((r) => r.value);
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export async function fetchYahooEarningsFallback(
  todayUtc: Date,
  rangeDays: number
): Promise<CalendarEvent[]> {
  const jobs = YAHOO_FALLBACK_TICKERS.map(async (symbol): Promise<CalendarEvent | null> => {
    try {
      const summary = (await withTimeout(
        yahooFinance.quoteSummary(symbol, { modules: ['calendarEvents', 'price'] }),
        4500
      )) as unknown as YahooCalendarSummary;

      const rawDate = summary?.calendarEvents?.earnings?.earningsDate?.[0];
      if (!rawDate) return null;

      const parsedDate =
        rawDate instanceof Date
          ? rawDate
          : typeof rawDate === 'number'
            ? new Date(rawDate > 1e11 ? rawDate : rawDate * 1000)
            : new Date(rawDate);
      if (Number.isNaN(parsedDate.getTime())) return null;

      const dateIso = formatUtcIsoDate(parsedDate);
      const daysUntil = diffDaysUtc(dateIso, todayUtc);
      if (daysUntil < 0 || daysUntil > rangeDays) return null;

      const epsAvg = summary?.calendarEvents?.earnings?.earningsAverage;
      const epsEstimate =
        typeof epsAvg === 'number' && Number.isFinite(epsAvg) ? `$${epsAvg.toFixed(2)}` : undefined;
      const marketCap = summary?.price?.marketCap;
      const isAdr = ARG_ADRS.has(symbol);
      const title = cleanCompanyName(summary?.price?.shortName || summary?.price?.longName, symbol);

      return {
        id: `earnings:${symbol}:${dateIso}`,
        date: dateIso,
        timeLabel: 'Horario a confirmar',
        type: 'earnings',
        symbol,
        title,
        subtitle: isAdr ? 'ADR Argentino · Balance trimestral' : 'Balance trimestral Wall St',
        ...(epsEstimate ? { epsEstimate } : {}),
        ...(typeof marketCap === 'number' && Number.isFinite(marketCap) ? { marketCap } : {}),
        importance: 'high',
        source: 'Yahoo Finance',
        daysUntil,
      };
    } catch {
      return null;
    }
  });

  const settled = await Promise.allSettled(jobs);
  return settled
    .filter((r): r is PromiseFulfilledResult<CalendarEvent | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((v): v is CalendarEvent => v !== null);
}

function getNthWeekdayOfMonth(year: number, monthIdx: number, weekday: number, nth: number): Date {
  const first = new Date(Date.UTC(year, monthIdx, 1));
  const diff = (weekday - first.getUTCDay() + 7) % 7;
  const day = 1 + diff + (nth - 1) * 7;
  return new Date(Date.UTC(year, monthIdx, day));
}

function getLastWeekdayOfMonth(year: number, monthIdx: number, weekday: number): Date {
  const last = new Date(Date.UTC(year, monthIdx + 1, 0));
  const diff = (last.getUTCDay() - weekday + 7) % 7;
  return new Date(Date.UTC(year, monthIdx, last.getUTCDate() - diff));
}

export function generateDynamicMacroEvents(todayUtc: Date, rangeDays: number): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  for (const dateIso of FOMC_DECISION_DATES) {
    const daysUntil = diffDaysUtc(dateIso, todayUtc);
    if (daysUntil >= 0 && daysUntil <= rangeDays) {
      events.push({
        id: `macro:fomc:${dateIso}`,
        date: dateIso,
        timeLabel: '16:00 AR',
        type: 'macro',
        title: 'Decisión de Tasas Fed (FOMC) & Conferencia Powell',
        subtitle: 'Reserva Federal EE.UU. · Impacto global en bonos, dólar y Nasdaq',
        importance: 'high',
        source: 'Calendario Fed',
        daysUntil,
      });
    }
  }

  // Cubrir el mes actual y los próximos 2 meses para cualquier rango <= 30d
  for (let mOffset = 0; mOffset <= 2; mOffset++) {
    const base = new Date(Date.UTC(todayUtc.getUTCFullYear(), todayUtc.getUTCMonth() + mOffset, 1));
    const y = base.getUTCFullYear();
    const m = base.getUTCMonth();

    // 1er viernes: Non-Farm Payrolls
    const nfpDate = formatUtcIsoDate(getNthWeekdayOfMonth(y, m, 5, 1));
    const nfpDays = diffDaysUtc(nfpDate, todayUtc);
    if (nfpDays >= 0 && nfpDays <= rangeDays) {
      events.push({
        id: `macro:nfp:${nfpDate}`,
        date: nfpDate,
        timeLabel: '10:30 AR',
        type: 'macro',
        title: 'Nóminas No Agrícolas EE.UU. (NFP & Desempleo)',
        subtitle: 'Dato clave de empleo para expectativas de tasas de la Fed',
        importance: 'high',
        source: 'BLS EE.UU.',
        daysUntil: nfpDays,
      });
    }

    // 2do miércoles: IPC EE.UU. (US CPI)
    const cpiDate = formatUtcIsoDate(getNthWeekdayOfMonth(y, m, 3, 2));
    const cpiDays = diffDaysUtc(cpiDate, todayUtc);
    if (cpiDays >= 0 && cpiDays <= rangeDays) {
      events.push({
        id: `macro:uscpi:${cpiDate}`,
        date: cpiDate,
        timeLabel: '10:30 AR',
        type: 'macro',
        title: 'Inflación EE.UU. (IPC / CPI Mensual)',
        subtitle: 'Referencia directa de inflación minorista y rendimientos US10Y',
        importance: 'high',
        source: 'BLS EE.UU.',
        daysUntil: cpiDays,
      });
    }

    // 2do jueves: IPC Argentina INDEC
    const ipcArDate = formatUtcIsoDate(getNthWeekdayOfMonth(y, m, 4, 2));
    const ipcArDays = diffDaysUtc(ipcArDate, todayUtc);
    if (ipcArDays >= 0 && ipcArDays <= rangeDays) {
      events.push({
        id: `macro:ipcar:${ipcArDate}`,
        date: ipcArDate,
        timeLabel: '16:00 AR',
        type: 'macro',
        title: 'Inflación Argentina (IPC INDEC Mensual)',
        subtitle: 'Dato oficial de precios · Impacto en tasa real, CER, MEP y bonos',
        importance: 'high',
        source: 'INDEC',
        daysUntil: ipcArDays,
      });
    }

    // 3er viernes: OpEx o Triple Witching (Mar/Jun/Sep/Dec)
    const opexDate = formatUtcIsoDate(getNthWeekdayOfMonth(y, m, 5, 3));
    const opexDays = diffDaysUtc(opexDate, todayUtc);
    if (opexDays >= 0 && opexDays <= rangeDays) {
      const isTriple = m === 2 || m === 5 || m === 8 || m === 11;
      events.push({
        id: `macro:opex:${opexDate}`,
        date: opexDate,
        timeLabel: 'Cierre NYSE',
        type: 'macro',
        title: isTriple
          ? 'Triple Witching (Vencimiento Opciones & Futuros)'
          : 'Vencimiento Mensual de Opciones EE.UU. (OpEx)',
        subtitle: isTriple
          ? 'Vencimiento simultáneo trimestral · Mayor volumen e intradía en S&P 500'
          : 'Expiración mensual de derivados · Posible volatilidad en cierre NYSE',
        importance: isTriple ? 'high' : 'medium',
        source: 'Calendario Derivados',
        daysUntil: opexDays,
      });
    }

    // Último viernes: US PCE Inflation
    const pceDate = formatUtcIsoDate(getLastWeekdayOfMonth(y, m, 5));
    const pceDays = diffDaysUtc(pceDate, todayUtc);
    if (pceDays >= 0 && pceDays <= rangeDays && pceDate !== opexDate) {
      events.push({
        id: `macro:pce:${pceDate}`,
        date: pceDate,
        timeLabel: '10:30 AR',
        type: 'macro',
        title: 'Inflación Core PCE EE.UU.',
        subtitle: 'Indicador preferido de precios de la Reserva Federal',
        importance: 'medium',
        source: 'BEA EE.UU.',
        daysUntil: pceDays,
      });
    }
  }

  return events;
}

const LAUNCH_SYMBOL_MAP: Array<{ match: string; symbol: string }> = [
  { match: 'nvidia', symbol: 'NVDA' },
  { match: 'apple', symbol: 'AAPL' },
  { match: 'tesla', symbol: 'TSLA' },
];

export async function fetchLaunchSignals(todayUtc: Date): Promise<CalendarEvent[]> {
  try {
    const query = '(Apple OR Nvidia OR OpenAI OR Tesla) (keynote OR launch OR event OR unveils) -sports';
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
    const feed = await fetchRssFeed(url, 3000);
    const todayIso = formatUtcIsoDate(todayUtc);
    const cutoffMs = Date.now() - 36 * 3600_000;

    const picked: CalendarEvent[] = [];
    for (const item of feed.items) {
      if (picked.length >= 2) break;
      const pubMs = item.pubDate ? Date.parse(item.pubDate) : NaN;
      if (Number.isFinite(pubMs) && pubMs < cutoffMs) continue;

      const lower = item.title.toLowerCase();
      const matched = LAUNCH_SYMBOL_MAP.find((m) => lower.includes(m.match));
      picked.push({
        id: `launch:${item.link}`,
        date: todayIso,
        timeLabel: 'En radar',
        type: 'launch',
        ...(matched ? { symbol: matched.symbol } : {}),
        title: item.title,
        subtitle: `Evento / Lanzamiento Tech · ${item.source}`,
        importance: 'medium',
        source: item.source || 'Google News',
        daysUntil: 0,
      });
    }
    return picked;
  } catch {
    return [];
  }
}

const TYPE_SORT_WEIGHT: Record<CalendarEventType, number> = {
  macro: 0,
  earnings: 1,
  launch: 2,
};

export async function buildDynamicCalendar(rangeDays = 21): Promise<CalendarResponse> {
  const clampedRange = Math.max(7, Math.min(Math.floor(rangeDays), 30));
  const todayUtc = getMarketTodayUtc();

  const [nasdaqRes, launchRes] = await Promise.allSettled([
    fetchNasdaqEarnings(todayUtc, clampedRange),
    fetchLaunchSignals(todayUtc),
  ]);

  let earningsEvents = nasdaqRes.status === 'fulfilled' ? nasdaqRes.value : [];
  const sources = new Set<string>(['Calendario Macro FinDash']);

  if (earningsEvents.length > 0) {
    sources.add('Nasdaq Earnings');
  }

  if (earningsEvents.length < 4) {
    const yahooEvents = await fetchYahooEarningsFallback(todayUtc, clampedRange);
    if (yahooEvents.length > 0) {
      sources.add('Yahoo Finance');
      earningsEvents = [...earningsEvents, ...yahooEvents];
    }
  }

  const macroEvents = generateDynamicMacroEvents(todayUtc, clampedRange);
  const launchEvents = launchRes.status === 'fulfilled' ? launchRes.value : [];
  if (launchEvents.length > 0) {
    sources.add('Tech Radar RSS');
  }

  const combined = [...earningsEvents, ...macroEvents, ...launchEvents].filter(
    (ev) => ev.daysUntil >= 0 && ev.daysUntil <= clampedRange
  );

  const seen = new Set<string>();
  const deduped: CalendarEvent[] = [];
  for (const ev of combined) {
    const key = `${ev.type}:${ev.symbol ? ev.symbol.toUpperCase() : ev.title.toLowerCase()}:${ev.date}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(ev);
  }

  deduped.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.importance !== b.importance) return a.importance === 'high' ? -1 : 1;
    return TYPE_SORT_WEIGHT[a.type] - TYPE_SORT_WEIGHT[b.type];
  });

  return {
    events: deduped,
    updatedAt: new Date().toISOString(),
    rangeDays: clampedRange,
    sources: Array.from(sources),
  };
}
