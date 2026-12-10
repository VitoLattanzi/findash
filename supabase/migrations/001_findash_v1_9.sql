-- ============================================================================
-- FinDash v1.9 — Esquema Inicial, Triggers y Políticas RLS
-- Proyecto Supabase destino: yjovyolqnuwviwlwepil
-- Cumple Supabase Postgres Best Practices:
--   - RLS habilitado en todas las tablas de usuario
--   - Políticas directas con `(select auth.uid())` + `TO authenticated` sin recursión
--   - UPDATE con ambos `USING` y `WITH CHECK`
--   - Índices en FKs y columnas filtradas por RLS
-- ============================================================================

-- Extensión estándar para UUIDs si hiciera falta
create extension if not exists pgcrypto;

-- Función utilitaria para mantener updated_at al día
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  theme_config jsonb not null default '{
    "theme": "classic",
    "accent": "gold",
    "density": "normal",
    "paletteMode": "standard"
  }'::jsonb,
  preferences jsonb not null default '{
    "base_currency": "USD",
    "default_view": "dashboard",
    "default_timeframe": "24h"
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete
  to authenticated
  using ((select auth.uid()) = id);

-- ============================================================================
-- 2. USER LAYOUTS (Plantillas y layouts por vista de ModularGrid)
-- ============================================================================
create table if not exists public.user_layouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  view_name text not null,
  preset_name text not null default 'default',
  is_active boolean not null default true,
  layout_json jsonb not null,
  updated_at timestamptz not null default now(),
  unique (user_id, view_name, preset_name)
);

create index if not exists idx_user_layouts_user_id on public.user_layouts (user_id);
create index if not exists idx_user_layouts_lookup on public.user_layouts (user_id, view_name, is_active);

drop trigger if exists trg_user_layouts_updated_at on public.user_layouts;
create trigger trg_user_layouts_updated_at
  before update on public.user_layouts
  for each row execute function public.set_updated_at();

alter table public.user_layouts enable row level security;

drop policy if exists "user_layouts_select_own" on public.user_layouts;
create policy "user_layouts_select_own"
  on public.user_layouts for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_layouts_insert_own" on public.user_layouts;
create policy "user_layouts_insert_own"
  on public.user_layouts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_layouts_update_own" on public.user_layouts;
create policy "user_layouts_update_own"
  on public.user_layouts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_layouts_delete_own" on public.user_layouts;
create policy "user_layouts_delete_own"
  on public.user_layouts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 3. PORTFOLIOS (Carteras del usuario)
-- ============================================================================
create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Mi Cartera Principal',
  base_currency text not null default 'USD',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_portfolios_user_id on public.portfolios (user_id);

alter table public.portfolios enable row level security;

drop policy if exists "portfolios_select_own" on public.portfolios;
create policy "portfolios_select_own"
  on public.portfolios for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "portfolios_insert_own" on public.portfolios;
create policy "portfolios_insert_own"
  on public.portfolios for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "portfolios_update_own" on public.portfolios;
create policy "portfolios_update_own"
  on public.portfolios for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "portfolios_delete_own" on public.portfolios;
create policy "portfolios_delete_own"
  on public.portfolios for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 4. PORTFOLIO HOLDINGS (Tenencias actuales por activo)
-- ============================================================================
create table if not exists public.portfolio_holdings (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null,
  asset_type text not null default 'stock',
  quantity numeric not null check (quantity >= 0),
  avg_buy_price numeric not null check (avg_buy_price >= 0),
  buy_currency text not null default 'USD',
  notes text,
  updated_at timestamptz not null default now(),
  unique (portfolio_id, symbol, asset_type)
);

create index if not exists idx_portfolio_holdings_user_id on public.portfolio_holdings (user_id);
create index if not exists idx_portfolio_holdings_portfolio_id on public.portfolio_holdings (portfolio_id);

drop trigger if exists trg_portfolio_holdings_updated_at on public.portfolio_holdings;
create trigger trg_portfolio_holdings_updated_at
  before update on public.portfolio_holdings
  for each row execute function public.set_updated_at();

alter table public.portfolio_holdings enable row level security;

drop policy if exists "portfolio_holdings_select_own" on public.portfolio_holdings;
create policy "portfolio_holdings_select_own"
  on public.portfolio_holdings for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "portfolio_holdings_insert_own" on public.portfolio_holdings;
create policy "portfolio_holdings_insert_own"
  on public.portfolio_holdings for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "portfolio_holdings_update_own" on public.portfolio_holdings;
create policy "portfolio_holdings_update_own"
  on public.portfolio_holdings for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "portfolio_holdings_delete_own" on public.portfolio_holdings;
create policy "portfolio_holdings_delete_own"
  on public.portfolio_holdings for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 5. PORTFOLIO TRANSACTIONS (Historial Compra/Venta)
-- ============================================================================
create table if not exists public.portfolio_transactions (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null,
  side text not null check (side in ('buy', 'sell')),
  quantity numeric not null check (quantity > 0),
  price numeric not null check (price >= 0),
  fee numeric not null default 0 check (fee >= 0),
  executed_at timestamptz not null default now()
);

create index if not exists idx_portfolio_transactions_user_id on public.portfolio_transactions (user_id);
create index if not exists idx_portfolio_transactions_portfolio_id on public.portfolio_transactions (portfolio_id);

alter table public.portfolio_transactions enable row level security;

drop policy if exists "portfolio_transactions_select_own" on public.portfolio_transactions;
create policy "portfolio_transactions_select_own"
  on public.portfolio_transactions for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "portfolio_transactions_insert_own" on public.portfolio_transactions;
create policy "portfolio_transactions_insert_own"
  on public.portfolio_transactions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "portfolio_transactions_update_own" on public.portfolio_transactions;
create policy "portfolio_transactions_update_own"
  on public.portfolio_transactions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "portfolio_transactions_delete_own" on public.portfolio_transactions;
create policy "portfolio_transactions_delete_own"
  on public.portfolio_transactions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 6. WATCHLISTS (Listas de seguimiento & Ticker superior editable)
-- ============================================================================
create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Principal',
  symbols text[] not null default '{}',
  pinned_to_ticker boolean not null default false
);

create index if not exists idx_watchlists_user_id on public.watchlists (user_id);

alter table public.watchlists enable row level security;

drop policy if exists "watchlists_select_own" on public.watchlists;
create policy "watchlists_select_own"
  on public.watchlists for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "watchlists_insert_own" on public.watchlists;
create policy "watchlists_insert_own"
  on public.watchlists for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "watchlists_update_own" on public.watchlists;
create policy "watchlists_update_own"
  on public.watchlists for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "watchlists_delete_own" on public.watchlists;
create policy "watchlists_delete_own"
  on public.watchlists for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 7. PRICE ALERTS (Alertas de precio y brecha cambiaria)
-- ============================================================================
create table if not exists public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  symbol text not null,
  condition text not null check (condition in ('above', 'below')),
  target_value numeric not null,
  is_active boolean not null default true
);

create index if not exists idx_price_alerts_user_id on public.price_alerts (user_id);

alter table public.price_alerts enable row level security;

drop policy if exists "price_alerts_select_own" on public.price_alerts;
create policy "price_alerts_select_own"
  on public.price_alerts for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "price_alerts_insert_own" on public.price_alerts;
create policy "price_alerts_insert_own"
  on public.price_alerts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "price_alerts_update_own" on public.price_alerts;
create policy "price_alerts_update_own"
  on public.price_alerts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "price_alerts_delete_own" on public.price_alerts;
create policy "price_alerts_delete_own"
  on public.price_alerts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ============================================================================
-- 8. TRIGGER DE REGISTRO AUTOMÁTICO DE NUEVOS USUARIOS
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  fallback_name text;
begin
  fallback_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Inversor FinDash'
  );

  insert into public.profiles (id, display_name)
  values (new.id, fallback_name)
  on conflict (id) do nothing;

  insert into public.portfolios (user_id, name, base_currency, is_default)
  select new.id, 'Mi Cartera Principal', 'USD', true
  where not exists (
    select 1 from public.portfolios p where p.user_id = new.id and p.is_default = true
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
