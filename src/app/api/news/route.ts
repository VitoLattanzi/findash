import { NextRequest, NextResponse, connection } from 'next/server';
import { classifyFinancialSentiment } from '@/lib/sentiment';
import {
  canonicalizeUrl,
  fetchRssFeed,
  normalizeTitleFingerprint,
} from '@/lib/rss';

const gnewsEs = (q: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=es-419&gl=AR&ceid=AR:es-419`;

const gnewsEn = (q: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`;

const FEEDS: Record<string, string[]> = {
  macro: [
    gnewsEs('economía OR inflación OR dólar OR BCRA Argentina'),
    'https://www.ambito.com/rss/economia.xml',
    'https://www.infobae.com/arc/outboundfeeds/rss/category/economia/',
  ],
  politica: [
    gnewsEs('política OR congreso OR gobierno Argentina'),
    'https://www.ambito.com/rss/politica.xml',
  ],
  fintech: [
    gnewsEs('fintech OR billeteras digitales OR pagos digitales Argentina'),
    'https://www.iproup.com/rss/home',
  ],
  ia: [
    gnewsEs('inteligencia artificial OR OpenAI OR Nvidia'),
    gnewsEn('artificial intelligence OR OpenAI OR Nvidia AI'),
  ],
  cripto: [
    gnewsEs('Bitcoin OR Ethereum OR Binance criptomonedas'),
    gnewsEn('Bitcoin OR Ethereum OR Binance crypto market'),
    'https://cointelegraph.com/rss/tag/binance',
    'https://cointelegraph.com/rss/tag/bitcoin',
  ],
  bolsa: [
    gnewsEs('Wall Street OR S&P 500 OR Nasdaq acciones mercados'),
    gnewsEs('Jerome Powell OR Reserva Federal OR Fed tasas interés'),
    gnewsEs('(balance OR resultados OR ganancias) (Apple OR Nvidia OR Microsoft OR Tesla OR Wall Street)'),
    gnewsEs('(oro OR petróleo OR commodities OR ADRs OR YPF OR MercadoLibre)'),
    gnewsEn('(S&P 500 OR Nasdaq OR Wall Street OR Federal Reserve) stocks'),
    'https://www.ambito.com/rss/finanzas.xml',
  ],
  commodities: [
    gnewsEs('(oro OR petróleo OR soja OR cobre OR gas natural) cotización mercados'),
    gnewsEn('gold OR crude oil OR commodities futures market'),
  ],
};

const CORE_CATEGORIES = ['macro', 'politica', 'fintech', 'ia', 'cripto', 'bolsa'] as const;

const CATEGORY_ALIASES: Record<string, string> = {
  todas: 'todas',
  general: 'todas',
  global: 'todas',
  economia: 'macro',
  argentina: 'macro',
  macro: 'macro',
  politica: 'politica',
  fintech: 'fintech',
  ia: 'ia',
  cripto: 'cripto',
  bolsa: 'bolsa',
  wallst: 'bolsa',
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
];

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
  imageUrl?: string;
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

  const normalizedCat = CATEGORY_ALIASES[rawCategory] ?? 'todas';
  const cacheKey = countryParam
    ? `country:${countryParam.toLowerCase()}`
    : queryParam
      ? `q:${queryParam.toLowerCase()}`
      : `cat:${normalizedCat}`;

  const jobs: Promise<NewsItem[]>[] = [];

  if (countryParam) {
    jobs.push(
      fetchFeedCategory(gnewsEs(`${countryParam} economía finanzas mercados`), 'pais'),
      fetchFeedCategory(gnewsEn(`${countryParam} economy markets business`), 'pais')
    );
  } else if (queryParam) {
    jobs.push(
      fetchFeedCategory(gnewsEs(queryParam), 'busqueda'),
      fetchFeedCategory(gnewsEn(queryParam), 'busqueda')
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

  unique.sort((a, b) => {
    const ta = a.pubDate ? new Date(a.pubDate).getTime() : 0;
    const tb = b.pubDate ? new Date(b.pubDate).getTime() : 0;
    return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
  });

  if (unique.length > 0) {
    const updatedAt = new Date().toISOString();
    setLastGoodBatch(cacheKey, unique, updatedAt);
    return NextResponse.json(unique, {
      headers: {
        'X-News-Updated-At': updatedAt,
        'Cache-Control': 'public, s-maxage=180, stale-while-revalidate=300',
      },
    });
  }

  const fallback = lastGoodCache.get(cacheKey);
  if (fallback && fallback.items.length > 0) {
    return NextResponse.json(fallback.items, {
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
