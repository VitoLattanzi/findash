import { decodeHtmlEntities, isValidArticleImageUrl } from '@/lib/rss';

export type DealTag =
  | 'COMPRA'
  | 'VENTA'
  | 'M&A'
  | 'BANCO CENTRAL'
  | 'FLUJO ETF'
  | 'RECOMPRA';

export interface EditorialMeta {
  summary?: string;
  imageUrl?: string;
  importanceScore?: number;
  clusterCount?: number;
  dealTag?: DealTag;
  dealAmount?: string;
}

const STOPWORDS = new Set([
  'para', 'como', 'pero', 'sobre', 'entre', 'desde', 'hasta', 'tras', 'ante', 'bajo',
  'contra', 'segun', 'según', 'hacia', 'mediante', 'durante', 'donde', 'cuando', 'quien',
  'cual', 'todo', 'toda', 'todos', 'todas', 'este', 'esta', 'estos', 'estas', 'that',
  'this', 'with', 'from', 'into', 'over', 'after', 'before', 'about', 'amid', 'more',
  'than', 'will', 'would', 'could', 'what', 'when', 'where', 'have', 'has', 'been',
  'were', 'they', 'their', 'your', 'just', 'como', 'que', 'los', 'las', 'una', 'unos',
  'unas', 'del', 'por', 'con', 'sin', 'más', 'pero', 'sus', 'año', 'años', 'día', 'días',
  'hoy', 'ayer', 'semana', 'meses', 'argentina', 'mercado', 'mercados', 'dolar', 'dólar',
]);

const SHORT_KEY_TOKENS = new Set([
  'fed', 'bce', 'fmi', 'ypf', 'btc', 'eth', 'etf', 'ipc', 'pbi', 'gdp', 'cpi', 'usa',
  'eeuu', 'bcra', 'sec', 'ipo', 'opec', 'opep', 'ora', 'oro', 'oil', 'war', 'boe', 'boj',
  'bnp', 'ubs', 'citi', 'hsbc', 'aapl', 'msft', 'nvda', 'tsla', 'meta', 'amzn',
]);

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function extractSignificantTokens(title: string): Set<string> {
  const normalized = normalizeForMatch(title).replace(/[^a-z0-9\s]/g, ' ');
  const tokens = normalized.split(/\s+/);
  const out = new Set<string>();
  for (const tok of tokens) {
    if (!tok || STOPWORDS.has(tok)) continue;
    if (tok.length >= 4 || SHORT_KEY_TOKENS.has(tok)) {
      out.add(tok);
    }
  }
  return out;
}

function includesAny(normalizedText: string, patterns: string[]): boolean {
  return patterns.some((p) => normalizedText.includes(p));
}

export function classifyDeal(
  title: string,
  summary?: string
): { dealTag?: DealTag; dealAmount?: string } {
  const combined = `${title} ${summary ?? ''}`;
  const norm = normalizeForMatch(combined);

  let dealTag: DealTag | undefined;

  if (
    includesAny(norm, [
      'bcra',
      'banco central',
      'central bank',
      'reserva federal',
      'compras del bcra',
      'ventas del bcra',
      'mulc',
      'reservas internacionales',
      'oro del banco central',
      'pboc',
      'boe ',
      'boj ',
    ]) ||
    (/\bbce\b|\becb\b/.test(norm) && includesAny(norm, ['compra', 'vende', 'oro', 'bonos', 'liquidez', 'reserva', 'rates', 'tasas', 'balance']))
  ) {
    dealTag = 'BANCO CENTRAL';
  } else if (
    norm.includes('etf') &&
    includesAny(norm, [
      'flujo',
      'inflow',
      'outflow',
      'ingreso',
      'ingresos',
      'salida',
      'salidas',
      'record',
      'blackrock',
      'ibit',
      'fbtc',
      'spot bitcoin',
      'spot ethereum',
      'ethereum etf',
      'bitcoin etf',
    ])
  ) {
    dealTag = 'FLUJO ETF';
  } else if (
    includesAny(norm, [
      'recompra de acciones',
      'programa de recompra',
      'buyback',
      'share repurchase',
      'stock repurchase',
    ])
  ) {
    dealTag = 'RECOMPRA';
  } else if (
    includesAny(norm, [
      'fusion',
      'adquisicion',
      'adquiere',
      'absorbe',
      'merger',
      'acquisition',
      'acquires',
      'takeover',
      'buyout',
      'm&a',
    ]) ||
    /\bopa\b/.test(norm)
  ) {
    dealTag = 'M&A';
  } else if (
    includesAny(norm, [
      'compra ',
      'compro ',
      'compraron',
      'suma participacion',
      'aumenta posicion',
      'eleva participacion',
      'invierte ',
      'buys ',
      'bought ',
      'raises stake',
      'takes stake',
      'boosts stake',
      'invests in',
    ])
  ) {
    dealTag = 'COMPRA';
  } else if (
    includesAny(norm, [
      'vende ',
      'vendio ',
      'vendieron',
      'desinvierte',
      'recorta posicion',
      'reduce participacion',
      'liquida ',
      'sells ',
      'sold ',
      'cuts stake',
      'trims stake',
      'exits ',
      'divests',
    ])
  ) {
    dealTag = 'VENTA';
  }

  let dealAmount: string | undefined;
  const amountRegex =
    /(US\$|\$|€|ARS\s*\$?)\s*(\d+(?:[.,]\d+)?)\s*(mil millones|billones|millones|billion|million|bn|m|b|k)?\b/i;
  const match = amountRegex.exec(combined);
  if (match) {
    const currency = match[1].replace(/\s+/g, '').toUpperCase();
    const num = match[2];
    const unitRaw = (match[3] || '').toLowerCase();
    let unit = '';
    if (unitRaw === 'mil millones' || unitRaw === 'billones' || unitRaw === 'billion' || unitRaw === 'bn' || unitRaw === 'b') {
      unit = 'B';
    } else if (unitRaw === 'millones' || unitRaw === 'million' || unitRaw === 'm') {
      unit = 'M';
    } else if (unitRaw === 'k') {
      unit = 'K';
    }
    const prefix = currency === 'US$' ? 'US$ ' : currency;
    if (unit || num.length >= 3) {
      dealAmount = `${prefix}${num}${unit}`;
    }
  }

  return {
    ...(dealTag ? { dealTag } : {}),
    ...(dealAmount ? { dealAmount } : {}),
  };
}

function computeTier1Bonus(normTitle: string): number {
  let bonus = 0;

  if (
    includesAny(normTitle, [
      'guerra', 'conflicto', 'ataque', 'bombardeo', 'invasion', 'sanciones', 'aranceles',
      'misil', 'tregua', 'alto el fuego', 'war', 'conflict', 'strike', 'tariffs',
      'sanctions', 'missile', 'ceasefire',
    ])
  ) {
    bonus += 34;
  }

  if (
    includesAny(normTitle, [
      'reserva federal', 'tasa de interes', 'tasas', 'recorte de tasas', 'inflacion',
      'ipc', 'fmi', 'default', 'cepo', 'devaluacion', 'riesgo pais', 'reservas',
      'bcra', 'federal reserve', 'rate cut', 'rate hike', 'inflation', 'cpi', 'gdp',
      'imf', 'recession', 'recesion',
    ]) ||
    /\bbce\b|\becb\b|\bfed\b/.test(normTitle)
  ) {
    bonus += 30;
  }

  if (
    includesAny(normTitle, [
      'quiebra', 'crisis bancaria', 'rescate', 'bancarrota', 'desplome', 'colapso',
      'record historico', 'maximo historico', 'bank failure', 'bailout', 'bankruptcy',
      'crash', 'plunge', 'all-time high', 'record high',
    ])
  ) {
    bonus += 30;
  }

  if (
    includesAny(normTitle, [
      'presidente', 'elecciones', 'balotaje', 'asuncion', 'congreso', 'dnu',
      'corte suprema', 'election', 'president', 'congress', 'senate', 'supreme court',
      'milei', 'trump', 'powell', 'lagarde', 'xi jinping',
    ])
  ) {
    bonus += 26;
  }

  if (
    includesAny(normTitle, [
      'adquisicion', 'fusion', 'takeover', 'buyout', 'merger', 'acquisition',
      'blackrock', 'berkshire', 'jpmorgan', 'goldman sachs', 'vanguard',
    ]) ||
    /\bopa\b/.test(normTitle)
  ) {
    bonus += 18;
  }

  return Math.min(44, bonus);
}

export function scoreAndClusterNews<
  T extends {
    title: string;
    source: string;
    pubDate: string;
    imageUrl?: string;
    summary?: string;
  },
>(
  items: T[],
  nowMs = Date.now()
): Array<T & { importanceScore: number; clusterCount: number; dealTag?: DealTag; dealAmount?: string }> {
  const tokenSets = items.map((item) => extractSignificantTokens(item.title));
  const timestamps = items.map((item) => {
    const ts = item.pubDate ? Date.parse(item.pubDate) : NaN;
    return Number.isFinite(ts) ? ts : nowMs;
  });

  const CLUSTER_WINDOW_MS = 18 * 3600_000;
  const clusterSources: Array<Set<string>> = items.map((item) => new Set([item.source.trim().toLowerCase()]));

  for (let i = 0; i < items.length; i++) {
    const setA = tokenSets[i];
    if (setA.size < 2) continue;

    for (let j = i + 1; j < items.length; j++) {
      if (Math.abs(timestamps[i] - timestamps[j]) > CLUSTER_WINDOW_MS) continue;
      const setB = tokenSets[j];
      if (setB.size < 2) continue;

      let shared = 0;
      for (const tok of setA) {
        if (setB.has(tok)) shared++;
      }
      const minSize = Math.min(setA.size, setB.size);
      const ratio = minSize > 0 ? shared / minSize : 0;

      if (shared >= 3 || (shared >= 2 && ratio >= 0.34)) {
        clusterSources[i].add(items[j].source.trim().toLowerCase());
        clusterSources[j].add(items[i].source.trim().toLowerCase());
      }
    }
  }

  return items.map((item, idx) => {
    const clusterCount = Math.max(1, clusterSources[idx].size);
    const consensusBonus = Math.min(84, (clusterCount - 1) * 28);
    const normTitle = normalizeForMatch(item.title);
    const tier1Bonus = computeTier1Bonus(normTitle);

    const ageHours = Math.max(0, (nowMs - timestamps[idx]) / 3600_000);
    const freshnessScore = 24 * Math.exp(-ageHours / 14);
    const photoTieBreaker = item.imageUrl ? 3 : 0;

    const isSoftListicle = includesAny(normTitle, [
      'cuanto sale', 'como invertir', 'que es ', 'las 5 ', 'los 5 ', 'las 10 ', 'los 10 ',
    ]);
    const listiclePenalty = isSoftListicle ? -8 : 0;

    const importanceScore = Number(
      Math.max(1, consensusBonus + tier1Bonus + freshnessScore + photoTieBreaker + listiclePenalty).toFixed(1)
    );

    const deal = classifyDeal(item.title, item.summary);

    return {
      ...item,
      importanceScore,
      clusterCount,
      ...deal,
    };
  });
}

interface OgCacheEntry {
  imageUrl: string | null;
  expiresAt: number;
}

const OG_CACHE_TTL_MS = 30 * 60_000;
const MAX_OG_CACHE_SIZE = 200;
const ogImageCache = new Map<string, OgCacheEntry>();

function setOgCache(url: string, imageUrl: string | null) {
  if (ogImageCache.size >= MAX_OG_CACHE_SIZE && !ogImageCache.has(url)) {
    const oldest = ogImageCache.keys().next().value;
    if (oldest) ogImageCache.delete(oldest);
  }
  ogImageCache.set(url, { imageUrl, expiresAt: Date.now() + OG_CACHE_TTL_MS });
}

function extractMetaImageFromHtml(html: string, baseUrl: string): string | null {
  const metaPatterns = [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
  ];

  for (const re of metaPatterns) {
    const match = re.exec(html);
    if (!match?.[1]) continue;
    const raw = decodeHtmlEntities(match[1].trim());
    try {
      const resolved = new URL(raw, baseUrl).toString();
      if (isValidArticleImageUrl(resolved)) {
        return resolved;
      }
    } catch {
      continue;
    }
  }
  return null;
}

async function fetchSingleOgImage(articleUrl: string, timeoutMs: number): Promise<string | null> {
  const now = Date.now();
  const cached = ogImageCache.get(articleUrl);
  if (cached && cached.expiresAt > now) {
    return cached.imageUrl;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(articleUrl, {
      cache: 'no-store',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      setOgCache(articleUrl, null);
      return null;
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('text/html')) {
      setOgCache(articleUrl, null);
      return null;
    }

    let html = '';
    if (res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let bytesRead = 0;
      const MAX_BYTES = 45_000;
      while (bytesRead < MAX_BYTES) {
        const { value, done } = await reader.read();
        if (done || !value) break;
        bytesRead += value.byteLength;
        html += decoder.decode(value, { stream: true });
        if (html.includes('</head>')) break;
      }
      html += decoder.decode();
      void reader.cancel();
    } else {
      html = (await res.text()).slice(0, 45_000);
    }

    const found = extractMetaImageFromHtml(html, res.url || articleUrl);
    setOgCache(articleUrl, found);
    return found;
  } catch {
    setOgCache(articleUrl, null);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function enrichTopOgImages<
  T extends { link: string; imageUrl?: string; importanceScore?: number },
>(items: T[], maxCandidates = 6, timeoutMs = 2500): Promise<void> {
  const candidates = [...items]
    .filter((item) => {
      if (item.imageUrl || !item.link) return false;
      try {
        const host = new URL(item.link).hostname.toLowerCase();
        return !host.includes('news.google.com');
      } catch {
        return false;
      }
    })
    .sort((a, b) => (b.importanceScore ?? 0) - (a.importanceScore ?? 0))
    .slice(0, maxCandidates);

  if (candidates.length === 0) return;

  await Promise.allSettled(
    candidates.map(async (item) => {
      const resolved = await fetchSingleOgImage(item.link, timeoutMs);
      if (resolved) {
        item.imageUrl = resolved;
      }
    })
  );
}
