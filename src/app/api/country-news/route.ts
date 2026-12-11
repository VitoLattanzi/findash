import { NextRequest, NextResponse, connection } from 'next/server';
import { classify, Sentiment } from '@/lib/sentiment';
import {
  canonicalizeUrl,
  fetchRssFeed,
  normalizeTitleFingerprint,
} from '@/lib/rss';

export interface CountryNewsItem {
  title: string;
  link: string;
  pubDate: string;
  source: string;
  sentiment: Sentiment;
  imageUrl?: string;
}

export interface CountryNews {
  pos: CountryNewsItem[];
  neg: CountryNewsItem[];
  neu: CountryNewsItem[];
}

const gnewsEs = (q: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=es-419&gl=AR&ceid=AR:es-419`;

const gnewsEn = (q: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`;

const lastGoodCountryCache = new Map<string, CountryNews>();

function toCountryNewsItems(
  items: Array<{ title: string; link: string; pubDate: string; source: string; imageUrl?: string }>
): CountryNewsItem[] {
  const seenLinks = new Set<string>();
  const seenFingerprints = new Set<string>();
  const out: CountryNewsItem[] = [];

  for (const item of items) {
    if (!item.title || !item.link) continue;
    const canon = canonicalizeUrl(item.link);
    if (!canon || seenLinks.has(canon)) continue;
    const fp = normalizeTitleFingerprint(item.title);
    if (fp.length > 10 && seenFingerprints.has(fp)) continue;

    seenLinks.add(canon);
    if (fp.length > 10) seenFingerprints.add(fp);

    out.push({
      title: item.title,
      link: item.link,
      pubDate: item.pubDate,
      source: item.source,
      sentiment: classify(item.title),
      ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
    });
  }

  return out.sort((a, b) => {
    const ta = a.pubDate ? new Date(a.pubDate).getTime() : 0;
    const tb = b.pubDate ? new Date(b.pubDate).getTime() : 0;
    return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
  });
}

function setCountryLastGood(key: string, value: CountryNews) {
  const total = value.pos.length + value.neg.length + value.neu.length;
  if (total === 0) return;
  if (lastGoodCountryCache.size >= 40 && !lastGoodCountryCache.has(key)) {
    const oldest = lastGoodCountryCache.keys().next().value;
    if (oldest) lastGoodCountryCache.delete(oldest);
  }
  lastGoodCountryCache.set(key, value);
}

export async function GET(request: NextRequest) {
  await connection();

  const { searchParams } = new URL(request.url);
  const raw = searchParams.get('countries') ?? '';
  const countries = Array.from(
    new Set(
      raw
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
    )
  ).slice(0, 12);

  if (countries.length === 0) {
    return NextResponse.json({ error: 'Parámetro "countries" requerido' }, { status: 400 });
  }

  let totalLiveItems = 0;

  const entries = await Promise.all(
    countries.map(async (country) => {
      const cacheKey = country.toLowerCase();
      try {
        const esFeed = await fetchRssFeed(gnewsEs(`${country} economía política`), 6000);
        let combined = esFeed.items.slice(0, 24);

        if (combined.length < 4) {
          try {
            const enFeed = await fetchRssFeed(gnewsEn(`${country} economy market`), 6000);
            combined = [...combined, ...enFeed.items.slice(0, 16)];
          } catch {
            // keep ES results if EN fallback fails
          }
        }

        const sorted = toCountryNewsItems(combined);
        const result: CountryNews = {
          pos: sorted.filter((i) => i.sentiment === 'pos').slice(0, 4),
          neg: sorted.filter((i) => i.sentiment === 'neg').slice(0, 4),
          neu: sorted.filter((i) => i.sentiment === 'neu').slice(0, 4),
        };

        const count = result.pos.length + result.neg.length + result.neu.length;
        if (count > 0) {
          totalLiveItems += count;
          setCountryLastGood(cacheKey, result);
          return [country, result] as const;
        }
      } catch {
        // Fallback a último lote válido en memoria si existe
      }

      const cached = lastGoodCountryCache.get(cacheKey);
      if (cached) {
        return [country, cached] as const;
      }
      return [country, { pos: [], neg: [], neu: [] }] as const;
    })
  );

  const updatedAt = new Date().toISOString();
  const headers: Record<string, string> = {
    'X-News-Updated-At': updatedAt,
    'Cache-Control':
      totalLiveItems > 0 ? 'public, s-maxage=900, stale-while-revalidate=3600' : 'no-store',
  };

  return NextResponse.json(Object.fromEntries(entries), { headers });
}
