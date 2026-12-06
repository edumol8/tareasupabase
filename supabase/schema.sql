-- Script ejecutado en el SQL Editor de Supabase para crear la tabla products
-- con Row Level Security (RLS).

-- Tabla de productos
create table public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(trim(name)) > 0),
  description text not null check (char_length(trim(description)) > 0),
  price       numeric not null check (price > 0),
  stock       integer not null default 0 check (stock >= 0),
  category    text not null check (char_length(trim(category)) > 0),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

create index products_user_id_idx on public.products (user_id);

-- Permisos de la Data API: solo los usuarios autenticados pueden leer e insertar
-- (el rol anon no tiene acceso). RLS restringe además qué filas puede tocar cada uno.
grant select, insert on table public.products to authenticated;

-- Row Level Security
alter table public.products enable row level security;

-- Cada usuario solo puede insertar productos a su propio nombre
create policy "Usuarios insertan sus propios productos"
  on public.products for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Cada usuario solo puede ver sus propios productos
create policy "Usuarios ven sus propios productos"
  on public.products for select
  to authenticated
  using ((select auth.uid()) = user_id);
