export interface ParsedRssItem {
  title: string;
  link: string;
  pubDate: string;
  source: string;
  summary?: string;
  imageUrl?: string;
}

export interface ParsedRssFeed {
  feedTitle: string;
  items: ParsedRssItem[];
}

const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const NAMED_HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  hellip: '…',
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  uuml: 'ü',
  ntilde: 'ñ',
  Aacute: 'Á',
  Eacute: 'É',
  Iacute: 'Í',
  Oacute: 'Ó',
  Uacute: 'Ú',
  Uuml: 'Ü',
  Ntilde: 'Ñ',
  iquest: '¿',
  iexcl: '¡',
  euro: '€',
};

export function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_match, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#(\d+);/g, (_match, dec: string) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&([a-zA-Z]+);/g, (full, name: string) => NAMED_HTML_ENTITIES[name] ?? full);
}

function unwrapCdataAndClean(raw: string): string {
  if (!raw) return '';
  const withoutCdata = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1');
  const withoutTags = withoutCdata.replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(withoutTags).replace(/\s+/g, ' ').trim();
}

function extractRawTag(block: string, tagName: string): string {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
  const match = re.exec(block);
  return match ? match[1] : '';
}

function extractAttr(tagString: string, attrName: string): string {
  const re = new RegExp(`${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const match = re.exec(tagString);
  return match ? decodeHtmlEntities((match[1] ?? match[2] ?? '').trim()) : '';
}

function extractLink(block: string): string {
  // 1. Atom: prefer <link rel="alternate" href="..." />
  const linkTags = block.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const rel = extractAttr(tag, 'rel').toLowerCase();
    const href = extractAttr(tag, 'href');
    if (href && (!rel || rel === 'alternate')) {
      return href;
    }
  }
  for (const tag of linkTags) {
    const href = extractAttr(tag, 'href');
    if (href) return href;
  }

  // 2. RSS 2.0: <link>url</link> (or multiline CDATA)
  const rawLink = extractRawTag(block, 'link');
  const cleaned = unwrapCdataAndClean(rawLink);
  if (/^https?:\/\//i.test(cleaned)) return cleaned;

  // 3. Fallback <guid isPermaLink="true"> or plain URL guid
  const rawGuid = extractRawTag(block, 'guid');
  const guidUrl = unwrapCdataAndClean(rawGuid);
  if (/^https?:\/\//i.test(guidUrl)) return guidUrl;

  return '';
}

const REJECTED_IMAGE_PATTERNS = [
  'news.google.com',
  'gstatic.com',
  '1x1',
  'pixel',
  'spacer',
  'tracker',
  'favicon',
  'gravatar',
  'doubleclick',
  'feedburner',
  'lh3.googleusercontent.com/J6_coFbogxhRI9iM864NL_liGXvsQp2AupsKei7z0cNNfDvGUmWUy20nuUhkREQyrpY4bEeIBuc',
];

export function isValidArticleImageUrl(rawUrl: string): boolean {
  const url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) return false;
  const lower = url.toLowerCase();
  if (lower.endsWith('.ico') || lower.includes('.ico?') || lower.endsWith('.svg') || lower.includes('.svg?')) {
    return false;
  }
  return !REJECTED_IMAGE_PATTERNS.some((pattern) => lower.includes(pattern.toLowerCase()));
}

function hasSmallImageDimensions(tag: string): boolean {
  const w = parseInt(extractAttr(tag, 'width'), 10);
  const h = parseInt(extractAttr(tag, 'height'), 10);
  if (Number.isFinite(w) && w > 0 && w < 120) return true;
  if (Number.isFinite(h) && h > 0 && h < 120) return true;
  return false;
}

function extractImageUrl(block: string): string | undefined {
  const mediaMatches = block.match(/<media:(?:content|thumbnail)\b[^>]*>/gi) ?? [];
  for (const tag of mediaMatches) {
    if (hasSmallImageDimensions(tag)) continue;
    const url = extractAttr(tag, 'url');
    if (isValidArticleImageUrl(url)) return url;
  }

  const enclosures = block.match(/<enclosure\b[^>]*>/gi) ?? [];
  for (const tag of enclosures) {
    if (hasSmallImageDimensions(tag)) continue;
    const type = extractAttr(tag, 'type').toLowerCase();
    const url = extractAttr(tag, 'url');
    if (isValidArticleImageUrl(url) && (!type || type.startsWith('image/'))) {
      return url;
    }
  }

  const rawContent = `${extractRawTag(block, 'content:encoded')} ${extractRawTag(block, 'description')}`;
  const unwrapped = rawContent.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1');
  const imgTags = unwrapped.match(/<img\b[^>]*>/gi) ?? [];
  for (const imgTag of imgTags) {
    if (hasSmallImageDimensions(imgTag)) continue;
    const imgSrc = extractAttr(imgTag, 'src');
    if (isValidArticleImageUrl(imgSrc)) return imgSrc;
  }

  return undefined;
}

function truncateAtWordBoundary(text: string, maxLen = 220): string {
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace > 120 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[.,;:!?-]+$/, '').trim()}…`;
}

function extractSummary(block: string, cleanTitle: string, isGoogle: boolean): string | undefined {
  const raw =
    extractRawTag(block, 'description') ||
    extractRawTag(block, 'summary') ||
    extractRawTag(block, 'content:encoded') ||
    extractRawTag(block, 'content');
  if (!raw) return undefined;

  const unwrapped = raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, '$1')
    .replace(/<(script|style|ol|ul)\b[\s\S]*?<\/\1>/gi, ' ');
  const text = decodeHtmlEntities(unwrapped.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length < 35) return undefined;

  const normText = text.toLowerCase();
  const normTitle = cleanTitle.toLowerCase();
  if (isGoogle) {
    const titlePrefix = normTitle.slice(0, Math.min(36, normTitle.length));
    if (titlePrefix && normText.startsWith(titlePrefix)) {
      return undefined;
    }
    if (normText.includes(normTitle) && text.length < cleanTitle.length + 50) {
      return undefined;
    }
  } else if (normText === normTitle || (normText.startsWith(normTitle) && text.length < cleanTitle.length + 30)) {
    return undefined;
  }

  return truncateAtWordBoundary(text, 220);
}

export function normalizePubDate(rawDate: string): string {
  const cleaned = unwrapCdataAndClean(rawDate);
  if (!cleaned) return '';
  const ts = Date.parse(cleaned);
  if (!Number.isFinite(ts)) return '';
  return new Date(ts).toISOString();
}

export function splitGoogleTitle(rawTitle: string, explicitSource?: string): {
  title: string;
  source: string;
} {
  const cleanTitle = rawTitle.trim();
  const explicit = (explicitSource ?? '').trim();
  const idx = cleanTitle.lastIndexOf(' - ');
  if (idx > 15) {
    const head = cleanTitle.slice(0, idx).trim();
    const tail = cleanTitle.slice(idx + 3).trim();
    if (!explicit || tail.toLowerCase() === explicit.toLowerCase() || tail.length <= 45) {
      return {
        title: head,
        source: explicit || tail || 'Google News',
      };
    }
  }
  return {
    title: cleanTitle,
    source: explicit || 'Google News',
  };
}

export function canonicalizeUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl.trim());
    const dropParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid', 'oc'];
    for (const key of dropParams) {
      u.searchParams.delete(key);
    }
    u.hash = '';
    const str = u.toString();
    return str.endsWith('/') ? str.slice(0, -1) : str;
  } catch {
    return rawUrl.trim();
  }
}

export function normalizeTitleFingerprint(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 8)
    .join(' ');
}

export function parseRssXml(xml: string, feedUrl = ''): ParsedRssFeed {
  if (!xml || !xml.trim()) {
    return { feedTitle: '', items: [] };
  }

  // Strip feed-level header to capture feedTitle cleanly before items
  const firstEntryIdx = xml.search(/<(?:item|entry)\b/i);
  const headerSlice = firstEntryIdx > 0 ? xml.slice(0, firstEntryIdx) : xml;
  const feedTitle = unwrapCdataAndClean(extractRawTag(headerSlice, 'title'));

  const itemBlocks = [
    ...(xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? []),
    ...(xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? []),
  ];

  const isGoogle = feedUrl.includes('news.google.com');
  const items: ParsedRssItem[] = [];

  for (const block of itemBlocks) {
    const rawTitle = unwrapCdataAndClean(extractRawTag(block, 'title'));
    const link = extractLink(block);
    if (!rawTitle || !/^https?:\/\//i.test(link)) continue;

    const rawSource = unwrapCdataAndClean(
      extractRawTag(block, 'source') ||
        extractRawTag(extractRawTag(block, 'author'), 'name') ||
        extractRawTag(block, 'dc:creator') ||
        extractRawTag(block, 'author')
    );

    const parsedGoogle = isGoogle ? splitGoogleTitle(rawTitle, rawSource) : null;
    const title = (parsedGoogle?.title ?? rawTitle).trim();
    const source = (parsedGoogle?.source ?? rawSource) || feedTitle || 'RSS';

    const rawDate =
      extractRawTag(block, 'pubDate') ||
      extractRawTag(block, 'dc:date') ||
      extractRawTag(block, 'published') ||
      extractRawTag(block, 'updated');
    const pubDate = normalizePubDate(rawDate);
    const imageUrl = extractImageUrl(block);
    const summary = extractSummary(block, title, isGoogle);

    items.push({
      title,
      link,
      pubDate,
      source,
      ...(summary ? { summary } : {}),
      ...(imageUrl ? { imageUrl } : {}),
    });
  }

  return { feedTitle, items };
}

export async function fetchRssFeed(url: string, timeoutMs = 6000): Promise<ParsedRssFeed> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      headers: {
        'User-Agent': BROWSER_USER_AGENT,
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
        'Accept-Language': 'es-419,es;q=0.9,en;q=0.8',
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const xml = await res.text();
    return parseRssXml(xml, url);
  } finally {
    clearTimeout(timer);
  }
}
