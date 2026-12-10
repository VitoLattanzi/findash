import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseConfig } from '@/lib/supabase/config';

export async function updateSession(request: NextRequest) {
  const cfg = getSupabaseConfig();
  let supabaseResponse = NextResponse.next({ request });

  if (!cfg) {
    return supabaseResponse;
  }

  const supabase = createServerClient(cfg.url, cfg.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresca el token de sesión sin bloquear rutas públicas ni modo invitado
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      supabase.auth.getUser(),
      new Promise<void>((_resolve, reject) => {
        timeoutId = setTimeout(() => reject(new Error('Middleware auth timeout')), 3000);
      }),
    ]);
  } catch {
    // Degrada limpiamente si Supabase demora o falla
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  return supabaseResponse;
}
