import { NextRequest, NextResponse, connection } from 'next/server';
import { classifyFinancialSentiment } from '@/lib/sentiment';
import {
  canonicalizeUrl,
  fetchRssFeed,
  normalizeTitleFingerprint,
} from '@/lib/rss';
import {
  DealTag,
  enrichTopOgImages,
  scoreAndClusterNews,
} from '@/lib/newsEdition';

const DEFAULT_LIMIT = 80;
const MAX_LIMIT = 120;

const SPORTS_EXCLUDE_ES = '-fútbol -selección -medalla -deportes -tenis -básquet';
const SPORTS_EXCLUDE_EN = '-sports -football -soccer -olympics -medal';

const gnewsEs = (q: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=es-419&gl=AR&ceid=AR:es-419`;

const gnewsEn = (q: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`;

const FEEDS: Record<string, string[]> = {
  macro: [
    gnewsEs(
      `(Reserva Federal OR BCE OR FMI OR inflación global OR tasas de interés OR bonos) (economía OR mercados) ${SPORTS_EXCLUDE_ES}`
    ),
    gnewsEn(
      `(Federal Reserve OR ECB OR IMF OR inflation OR interest rates OR treasury yields) (economy OR markets) ${SPORTS_EXCLUDE_EN}`
    ),
    'https://www.ambito.com/rss/economia.xml',
  ],
  argentina: [
    gnewsEs(
      `(economía OR inflación OR dólar OR BCRA OR Merval OR CEDEARs) Argentina (cotización OR precio OR mercados) ${SPORTS_EXCLUDE_ES}`
    ),
    'https://www.ambito.com/rss/economia.xml',
    'https://www.infobae.com/arc/outboundfeeds/rss/category/economia/',
    'https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/economia/',
  ],
  politica: [
    gnewsEs(`(política OR congreso OR gobierno) Argentina ${SPORTS_EXCLUDE_ES}`),
    'https://www.ambito.com/rss/politica.xml',
  ],
  fintech: [
    gnewsEs(`(fintech OR billeteras digitales OR pagos digitales) Argentina ${SPORTS_EXCLUDE_ES}`),
    'https://www.iproup.com/rss/home',
  ],
  ia: [
    gnewsEs(`inteligencia artificial OR OpenAI OR Nvidia ${SPORTS_EXCLUDE_ES}`),
    gnewsEn(`artificial intelligence OR OpenAI OR Nvidia AI ${SPORTS_EXCLUDE_EN}`),
  ],
  cripto: [
    gnewsEs(`Bitcoin OR Ethereum OR Binance criptomonedas ${SPORTS_EXCLUDE_ES}`),
    gnewsEn(`Bitcoin OR Ethereum OR Binance crypto market ${SPORTS_EXCLUDE_EN}`),
    'https://cointelegraph.com/rss/tag/binance',
    'https://cointelegraph.com/rss/tag/bitcoin',
  ],
  bolsa: [
    gnewsEs(`(Wall Street OR S&P 500 OR Nasdaq) (cotización OR precio OR mercados) ${SPORTS_EXCLUDE_ES}`),
    gnewsEs(`(Jerome Powell OR Reserva Federal OR Fed OR BCE OR Lagarde OR BCRA) (tasas OR inflación OR declaraciones OR discurso OR política monetaria) ${SPORTS_EXCLUDE_ES}`),
    gnewsEn(`(Jerome Powell OR Federal Reserve OR ECB OR Lagarde) (rates OR inflation OR speech OR policy) ${SPORTS_EXCLUDE_EN}`),
    gnewsEs(`(balance OR resultados OR ganancias) (Apple OR Nvidia OR Microsoft OR Tesla OR Wall Street) ${SPORTS_EXCLUDE_ES}`),
    gnewsEs(`(oro OR petróleo OR commodities OR ADRs OR YPF OR MercadoLibre) (cotización OR precio OR mercados) ${SPORTS_EXCLUDE_ES}`),
    gnewsEn(`(S&P 500 OR Nasdaq OR Wall Street OR Federal Reserve) stocks ${SPORTS_EXCLUDE_EN}`),
    'https://www.ambito.com/rss/finanzas.xml',
  ],
  movimientos: [
    gnewsEs(`(BCRA compra reservas OR BCRA vende OR banco central oro OR MULC) ${SPORTS_EXCLUDE_ES}`),
    gnewsEs(
      `(BlackRock OR Berkshire Hathaway OR JPMorgan OR Goldman Sachs OR fusión OR adquisición OR recompra) (acciones OR fondo OR ETF OR banco) ${SPORTS_EXCLUDE_ES}`
    ),
    gnewsEn(
      `(BlackRock OR Berkshire Hathaway OR Vanguard OR JPMorgan OR Goldman Sachs) (buys OR sells OR stake OR ETF inflow OR acquisition OR merger OR buyback) ${SPORTS_EXCLUDE_EN}`
    ),
    gnewsEn(
      `(central bank buys gold OR ETF inflow record OR corporate share buyback OR billion acquisition) ${SPORTS_EXCLUDE_EN}`
    ),
  ],
  commodities: [
    gnewsEs(`(oro OR petróleo OR soja OR cobre OR gas natural) (cotización OR precio OR mercados) ${SPORTS_EXCLUDE_ES}`),
    gnewsEn(`(gold OR crude oil OR copper OR soybeans) (cotización OR precio OR price OR futures market) ${SPORTS_EXCLUDE_EN}`),
  ],
};

const CORE_CATEGORIES = [
  'macro',
  'argentina',
  'bolsa',
  'politica',
  'cripto',
  'ia',
  'fintech',
  'movimientos',
] as const;

const CATEGORY_ALIASES: Record<string, string> = {
  todas: 'todas',
  portada: 'todas',
  general: 'todas',
  global: 'todas',
  economia: 'macro',
  macro: 'macro',
  argentina: 'argentina',
  politica: 'politica',
  fintech: 'fintech',
  ia: 'ia',
  cripto: 'cripto',
  bolsa: 'bolsa',
  wallst: 'bolsa',
  movimientos: 'movimientos',
  bancos: 'movimientos',
  fondos: 'movimientos',
  ma: 'movimientos',
  institucional: 'movimientos',
  commodities: 'commodities',
};

const FILLER_PATTERNS = [
  'minuto a minuto',
  'finanzas al día',
  'novedades de bancos',
  'a cuánto cotiza este',
  'a cuánto opera este',
  'quiniela',
  'horóscopo',
  'feriado',
  'pronóstico del tiempo',
  'selección argentina',
  'mundial femenino',
  'medalla de oro',
  'copa del mundo',
  'copa américa',
  'copa libertadores',
  'champions league',
  'liga profesional',
  'fútbol',
  'tenis',
  'básquet',
  'juegos olímpicos',
];

const SPEAKER_MATCHERS = [
  'powell',
  'reserva federal',
  'fed ',
  'fomc',
  'bce',
  'lagarde',
  'bcra',
  'trump',
  'aranceles',
  'musk',
  'huang',
  'buffett',
  'caputo',
  'milei',
  'ceo',
  'declaró',
  'advirtió',
  'discurso',
];

const BALANCE_MATCHERS = [
  'balance',
  'trimestral',
  'resultados',
  'ganancias',
  'ingresos',
  'guidance',
  'eps',
  'bpa',
  'ipo',
  'dividendo',
  'earnings',
];

function compareByDateDesc(a: NewsItem, b: NewsItem): number {
  const ta = a.pubDate ? new Date(a.pubDate).getTime() : 0;
  const tb = b.pubDate ? new Date(b.pubDate).getTime() : 0;
  return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
}

function curateBolsaItems(sorted: NewsItem[]): NewsItem[] {
  const speakers: NewsItem[] = [];
  const balances: NewsItem[] = [];
  const markets: NewsItem[] = [];

  for (const item of sorted) {
    const t = item.title.toLowerCase();
    if (SPEAKER_MATCHERS.some((kw) => t.includes(kw))) {
      speakers.push(item);
    } else if (BALANCE_MATCHERS.some((kw) => t.includes(kw))) {
      balances.push(item);
    } else {
      markets.push(item);
    }
  }

  const head: NewsItem[] = [
    ...speakers.slice(0, 6),
    ...balances.slice(0, 6),
  ];
  const headSet = new Set(head);
  for (const item of [...markets, ...speakers.slice(6), ...balances.slice(6)]) {
    if (head.length >= 24) break;
    if (!headSet.has(item)) {
      head.push(item);
      headSet.add(item);
    }
  }
  head.sort(compareByDateDesc);

  const rest = sorted.filter((item) => !headSet.has(item));
  return [...head, ...rest].slice(0, MAX_LIMIT);
}

function balanceAllCategories(sorted: NewsItem[]): NewsItem[] {
  const picked: NewsItem[] = [];
  const pickedSet = new Set<NewsItem>();
  const minPerCategory = 8;

  for (const cat of CORE_CATEGORIES) {
    let taken = 0;
    for (const item of sorted) {
      if (item.category === cat && !pickedSet.has(item)) {
        picked.push(item);
        pickedSet.add(item);
        taken++;
        if (taken >= minPerCategory) break;
      }
    }
  }

  for (const item of sorted) {
    if (picked.length >= MAX_LIMIT) break;
    if (!pickedSet.has(item)) {
      picked.push(item);
      pickedSet.add(item);
    }
  }

  return picked.sort(compareByDateDesc);
}

function isFillerHeadline(title: string): boolean {
  const t = title.toLowerCase();
  return FILLER_PATTERNS.some((p) => t.includes(p));
}

function normalizeSourceName(rawSource: string, feedUrl: string): string {
  const s = (rawSource || '').trim();
  const lower = s.toLowerCase();

  if (
    feedUrl.includes('ambito.com') ||
    lower === 'finanzas' ||
    lower === 'economía' ||
    lower === 'economia' ||
    lower === 'política'
  ) {
    return 'Ámbito';
  }
  if (feedUrl.includes('infobae.com') || lower.includes('infobae')) {
    return 'Infobae';
  }
  if (feedUrl.includes('lanacion.com.ar') || lower.includes('la nación') || lower.includes('la nacion')) {
    return 'La Nación';
  }
  if (feedUrl.includes('iproup.com') || lower.includes('iproup')) {
    return 'iProUP';
  }
  if (feedUrl.includes('cointelegraph.com') || lower.includes('cointelegraph')) {
    return 'Cointelegraph';
  }
  const parts = s
    .split(/[·•|-]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2 && parts[0].toLowerCase() === parts[1].toLowerCase()) {
    return parts[0];
  }
  return s || 'Mercados';
}

export interface NewsItem {
  title: string;
  link: string;
  pubDate: string;
  source: string;
  category: string;
  sentiment: ReturnType<typeof classifyFinancialSentiment>;
  isBinance: boolean;
  summary?: string;
  imageUrl?: string;
  importanceScore?: number;
  clusterCount?: number;
  dealTag?: DealTag;
  dealAmount?: string;
}

interface BinanceCmsArticle {
  title?: string;
  code?: string;
  releaseDate?: string | number;
}

interface BinanceCmsResponse {
  data?: {
    articles?: BinanceCmsArticle[];
    catalogs?: Array<{ articles?: BinanceCmsArticle[] }>;
  };
}

interface CachedNewsBatch {
  items: NewsItem[];
  updatedAt: string;
}

const lastGoodCache = new Map<string, CachedNewsBatch>();

function setLastGoodBatch(key: string, items: NewsItem[], updatedAt: string) {
  if (items.length === 0) return;
  if (lastGoodCache.size >= 50 && !lastGoodCache.has(key)) {
    const oldest = lastGoodCache.keys().next().value;
    if (oldest) lastGoodCache.delete(oldest);
  }
  lastGoodCache.set(key, { items, updatedAt });
}

async function fetchBinanceOfficialAnnouncements(): Promise<NewsItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(
      'https://www.binance.com/bapi/composite/v1/public/cms/article/catalog/list/query?catalogId=48&pageNo=1&pageSize=12',
      {
        cache: 'no-store',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'application/json, text/plain, */*',
          'Accept-Language': 'es-419,es;q=0.9,en;q=0.8',
        },
        signal: controller.signal,
      }
    );
    if (!res.ok) return [];

    const json = (await res.json()) as BinanceCmsResponse;
    const articles = json?.data?.articles || json?.data?.catalogs?.[0]?.articles || [];
    if (!Array.isArray(articles)) return [];

    return articles
      .filter((a): a is BinanceCmsArticle & { title: string; code: string } => Boolean(a?.title && a?.code))
      .map((a) => ({
        title: a.title.trim(),
        link: `https://www.binance.com/es/support/announcement/${a.code}`,
        pubDate: a.releaseDate ? new Date(a.releaseDate).toISOString() : new Date().toISOString(),
        source: 'Binance Portal',
        category: 'cripto',
        sentiment: classifyFinancialSentiment(a.title),
        isBinance: true,
      }));
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchFeedCategory(url: string, category: string): Promise<NewsItem[]> {
  try {
    const feed = await fetchRssFeed(url, 6000);
    return feed.items
      .filter((item) => item.title && item.link)
      .map((item) => {
        const cleanSource = normalizeSourceName(item.source || feed.feedTitle, url);
        const isBinance =
          cleanSource.toLowerCase().includes('binance') ||
          item.title.toLowerCase().includes('binance') ||
          item.link.includes('binance.com');

        return {
          title: item.title,
          link: item.link,
          pubDate: item.pubDate,
          source: isBinance ? 'Binance News' : cleanSource,
          category,
          sentiment: classifyFinancialSentiment(item.title),
          isBinance,
          ...(item.summary ? { summary: item.summary } : {}),
          ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
        };
      })
      .filter((item) => !isFillerHeadline(item.title));
  } catch {
    return [];
  }
}

export async function GET(request: NextRequest) {
  await connection();

  const { searchParams } = new URL(request.url);
  const rawCategory = (searchParams.get('category') || 'todas').trim().toLowerCase();
  const countryParam = (searchParams.get('country') || '').trim();
  const queryParam = (searchParams.get('q') || '').trim();
  const rawLimit = Number(searchParams.get('limit') ?? DEFAULT_LIMIT);
  const limit = Number.isFinite(rawLimit)
    ? Math.max(1, Math.min(Math.floor(rawLimit), MAX_LIMIT))
    : DEFAULT_LIMIT;

  const normalizedCat = CATEGORY_ALIASES[rawCategory] ?? 'todas';
  const cacheKey = countryParam
    ? `country:${countryParam.toLowerCase()}`
    : queryParam
      ? `q:${queryParam.toLowerCase()}`
      : `cat:${normalizedCat}`;

  const jobs: Promise<NewsItem[]>[] = [];

  if (countryParam) {
    jobs.push(
      fetchFeedCategory(
        gnewsEs(`${countryParam} (economía OR finanzas OR mercados OR precio) ${SPORTS_EXCLUDE_ES}`),
        'pais'
      ),
      fetchFeedCategory(
        gnewsEn(`${countryParam} (economy OR markets OR business OR price) ${SPORTS_EXCLUDE_EN}`),
        'pais'
      )
    );
  } else if (queryParam) {
    jobs.push(
      fetchFeedCategory(gnewsEs(`${queryParam} ${SPORTS_EXCLUDE_ES}`), 'busqueda'),
      fetchFeedCategory(gnewsEn(`${queryParam} ${SPORTS_EXCLUDE_EN}`), 'busqueda')
    );
  } else {
    const categories =
      normalizedCat !== 'todas' && FEEDS[normalizedCat] ? [normalizedCat] : [...CORE_CATEGORIES];

    for (const cat of categories) {
      for (const url of FEEDS[cat]) {
        jobs.push(fetchFeedCategory(url, cat));
      }
    }

    if (normalizedCat === 'cripto' || normalizedCat === 'todas') {
      jobs.push(fetchBinanceOfficialAnnouncements());
    }
  }

  const settled = await Promise.allSettled(jobs);
  const rawItems = settled
    .filter((r): r is PromiseFulfilledResult<NewsItem[]> => r.status === 'fulfilled')
    .flatMap((r) => r.value);

  const seenLinks = new Set<string>();
  const seenFingerprints = new Set<string>();

  const unique = rawItems.filter((item) => {
    if (!item.link || !item.title) return false;
    const canon = canonicalizeUrl(item.link);
    if (!canon || seenLinks.has(canon)) return false;

    const fp = normalizeTitleFingerprint(item.title);
    if (fp.length > 10 && seenFingerprints.has(fp)) return false;

    seenLinks.add(canon);
    if (fp.length > 10) seenFingerprints.add(fp);
    return true;
  });

  unique.sort(compareByDateDesc);

  const curated =
    !countryParam && !queryParam && normalizedCat === 'bolsa'
      ? curateBolsaItems(unique)
      : !countryParam && !queryParam && normalizedCat === 'todas'
        ? balanceAllCategories(unique)
        : unique.slice(0, MAX_LIMIT);

  if (curated.length > 0) {
    const scored = scoreAndClusterNews(curated);
    if (!countryParam && !queryParam) {
      await enrichTopOgImages(scored, 6, 2500);
    }

    const updatedAt = new Date().toISOString();
    setLastGoodBatch(cacheKey, scored, updatedAt);
    return NextResponse.json(scored.slice(0, limit), {
      headers: {
        'X-News-Updated-At': updatedAt,
        'Cache-Control': 'public, s-maxage=180, stale-while-revalidate=300',
      },
    });
  }

  const fallback = lastGoodCache.get(cacheKey);
  if (fallback && fallback.items.length > 0) {
    return NextResponse.json(fallback.items.slice(0, limit), {
      headers: {
        'X-News-Updated-At': fallback.updatedAt,
        'X-News-Cache': 'last-good-fallback',
        'Cache-Control': 'no-store',
      },
    });
  }

  return NextResponse.json([], {
    headers: {
      'X-News-Updated-At': new Date().toISOString(),
      'Cache-Control': 'no-store',
    },
  });
}
