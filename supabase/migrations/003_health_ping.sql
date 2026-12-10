-- ============================================================================
-- FinDash v1.9 — Keep-Alive / Healthcheck RPC (`public.ping`)
-- Proyecto Supabase destino: yjovyolqnuwviwlwepil
-- Cumple Supabase Security Advisor (0 alertas):
--   - SECURITY INVOKER (NO SECURITY DEFINER)
--   - search_path fijado explícitamente (`set search_path = public`)
-- ============================================================================

create or replace function public.ping()
returns timestamptz
language sql
stable
security invoker
set search_path = public
as $$
  select now();
$$;

grant execute on function public.ping() to anon, authenticated;
