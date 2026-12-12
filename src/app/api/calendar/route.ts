import { NextRequest, NextResponse, connection } from 'next/server';
import { buildDynamicCalendar, CalendarResponse } from '@/lib/calendar';

interface WarmCalendarEntry {
  data: CalendarResponse;
  expiresAt: number;
}

const WARM_TTL_MS = 20 * 60_000;
const warmCalendarCache = new Map<number, WarmCalendarEntry>();
const lastGoodCalendarCache = new Map<number, CalendarResponse>();

export async function GET(request: NextRequest) {
  await connection();

  const { searchParams } = new URL(request.url);
  const rawDays = Number(searchParams.get('days') ?? 21);
  const days = Number.isFinite(rawDays)
    ? Math.max(7, Math.min(Math.floor(rawDays), 30))
    : 21;

  const warm = warmCalendarCache.get(days);
  if (warm && warm.expiresAt > Date.now()) {
    return NextResponse.json(warm.data, {
      headers: {
        'X-Calendar-Updated-At': warm.data.updatedAt,
        'X-Calendar-Cache': 'warm-hit',
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
      },
    });
  }

  try {
    const result = await buildDynamicCalendar(days);

    if (result.events.length > 0) {
      if (warmCalendarCache.size >= 10 && !warmCalendarCache.has(days)) {
        const oldest = warmCalendarCache.keys().next().value;
        if (oldest !== undefined) warmCalendarCache.delete(oldest);
      }
      warmCalendarCache.set(days, { data: result, expiresAt: Date.now() + WARM_TTL_MS });

      if (lastGoodCalendarCache.size >= 10 && !lastGoodCalendarCache.has(days)) {
        const oldest = lastGoodCalendarCache.keys().next().value;
        if (oldest !== undefined) lastGoodCalendarCache.delete(oldest);
      }
      lastGoodCalendarCache.set(days, result);

      return NextResponse.json(result, {
        headers: {
          'X-Calendar-Updated-At': result.updatedAt,
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
        },
      });
    }

    const fallback = lastGoodCalendarCache.get(days);
    if (fallback && fallback.events.length > 0) {
      return NextResponse.json(fallback, {
        headers: {
          'X-Calendar-Updated-At': fallback.updatedAt,
          'X-Calendar-Cache': 'last-good-fallback',
          'Cache-Control': 'no-store',
        },
      });
    }

    return NextResponse.json(result, {
      headers: {
        'X-Calendar-Updated-At': result.updatedAt,
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    const fallback = lastGoodCalendarCache.get(days);
    if (fallback && fallback.events.length > 0) {
      return NextResponse.json(fallback, {
        headers: {
          'X-Calendar-Updated-At': fallback.updatedAt,
          'X-Calendar-Cache': 'last-good-fallback',
          'Cache-Control': 'no-store',
        },
      });
    }

    return NextResponse.json(
      {
        events: [],
        updatedAt: new Date().toISOString(),
        rangeDays: days,
        sources: [],
      } satisfies CalendarResponse,
      {
        status: 200,
        headers: {
          'X-Calendar-Updated-At': new Date().toISOString(),
          'Cache-Control': 'no-store',
        },
      }
    );
  }
}
