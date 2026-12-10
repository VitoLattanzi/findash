import { NextResponse, connection } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '@/lib/supabase/config';

const HEALTHCHECK_TIMEOUT_MS = 4000;
const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
};

export async function GET() {
  // En Next.js 16 con cacheComponents: true, connection() reemplaza a `export const dynamic = 'force-dynamic'`
  await connection();
  const startedAt = Date.now();
  const cfg = getSupabaseConfig();

  if (!cfg) {
    return NextResponse.json(
      { status: 'degraded', db: 'error' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), HEALTHCHECK_TIMEOUT_MS);

  try {
    const supabase = createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            cache: 'no-store',
            signal: controller.signal,
          }),
      },
    });

    const { data, error } = await supabase.rpc('ping');
    if (error || !data) {
      return NextResponse.json(
        { status: 'degraded', db: 'error' },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      {
        status: 'ok',
        db: 'connected',
        dbTime: typeof data === 'string' ? data : String(data),
        latencyMs: Date.now() - startedAt,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch {
    return NextResponse.json(
      { status: 'degraded', db: 'error' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
