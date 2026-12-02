-- =============================================================================
-- RigForge — Supabase Database Schema (PostgreSQL + Auth + RLS)
-- =============================================================================
-- Cole todo este script no SQL Editor do seu projeto Supabase e clique em "Run".
-- Ele cria:
--   1. public.profiles   -> Perfil do usuario (username unico + email), vinculado a auth.users
--   2. public.saved_rigs -> Builds de PC salvas na nuvem por usuario
--   3. Trigger automatico que cria o perfil assim que o usuario se cadastra
--   4. Politicas de Row Level Security (RLS) isolando os dados de cada conta
-- =============================================================================

-- 1. Funcao utilitaria para atualizar updated_at automaticamente
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. Tabela de Perfis de Usuarios (vinculada ao auth.users do Supabase)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (
    username ~ '^[a-zA-Z0-9._-]{3,24}$'
  )
);

-- Indices unicos case-insensitive para username e email
create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username));

create unique index if not exists profiles_email_lower_uidx
  on public.profiles (lower(email));

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- 3. Trigger automatico ao criar usuario no Supabase Auth (signUp)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_username text;
  fallback_username text;
begin
  raw_username := nullif(trim(coalesce(new.raw_user_meta_data ->> 'username', '')), '');
  fallback_username := 'rig_' || substr(replace(new.id::text, '-', ''), 1, 10);

  insert into public.profiles (id, username, email)
  values (
    new.id,
    coalesce(raw_username, fallback_username),
    lower(coalesce(new.email, ''))
  )
  on conflict (id) do update
    set username = excluded.username,
        email = excluded.email,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 4. Tabela de Builds Salvas por Usuario (sincronizacao futura / backup em nuvem)
create table if not exists public.saved_rigs (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  estimated_wattage integer not null default 0,
  total_price_usd numeric(10, 2) not null default 0,
  compatibility_severity text not null default 'OK'
    check (compatibility_severity in ('OK', 'WARNING', 'ERROR')),
  slots jsonb not null default '{}'::jsonb,
  part_metadata_snapshot jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists saved_rigs_user_id_created_idx
  on public.saved_rigs (user_id, created_at desc);

drop trigger if exists saved_rigs_set_updated_at on public.saved_rigs;
create trigger saved_rigs_set_updated_at
  before update on public.saved_rigs
  for each row
  execute function public.set_updated_at();

-- 5. Habilitar Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.saved_rigs enable row level security;

-- Politicas para public.profiles
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Politicas para public.saved_rigs
drop policy if exists "Users can view own saved rigs" on public.saved_rigs;
create policy "Users can view own saved rigs"
  on public.saved_rigs
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own saved rigs" on public.saved_rigs;
create policy "Users can insert own saved rigs"
  on public.saved_rigs
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own saved rigs" on public.saved_rigs;
create policy "Users can update own saved rigs"
  on public.saved_rigs
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own saved rigs" on public.saved_rigs;
create policy "Users can delete own saved rigs"
  on public.saved_rigs
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 6. RPC opcional para verificar disponibilidade de username antes do cadastro
create or replace function public.is_username_available(candidate text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select not exists (
    select 1
    from public.profiles
    where lower(username) = lower(trim(candidate))
  );
$$;

grant execute on function public.is_username_available(text) to anon, authenticated;

-- 7. Tabela de Catalogo de Hardware de Referencia (opcional para cache/customizacao no Supabase)
create table if not exists public.hardware_components (
  id text primary key,
  category text not null check (
    category in ('motherboard', 'cpu', 'gpu', 'ram', 'storage', 'psu', 'cpuCooler', 'case')
  ),
  name text not null,
  brand text not null,
  series_badge text not null default '',
  price_usd numeric(10, 2) not null default 0,
  tdp_watts integer not null default 0,
  summary_spec text not null default '',
  specs jsonb not null default '{}'::jsonb,
  release_year integer not null default 2024,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists hardware_components_category_idx
  on public.hardware_components (category);

create index if not exists hardware_components_name_idx
  on public.hardware_components using gin (to_tsvector('simple', name || ' ' || brand || ' ' || summary_spec));

drop trigger if exists hardware_components_set_updated_at on public.hardware_components;
create trigger hardware_components_set_updated_at
  before update on public.hardware_components
  for each row
  execute function public.set_updated_at();

alter table public.hardware_components enable row level security;

drop policy if exists "Public can read hardware catalog" on public.hardware_components;
create policy "Public can read hardware catalog"
  on public.hardware_components
  for select
  to anon, authenticated
  using (true);

