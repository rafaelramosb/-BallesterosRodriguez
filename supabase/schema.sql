-- Boutique Ballesteros Rodríguez · esquema Supabase
-- Pegar completo en Supabase → SQL Editor → Run.

create table if not exists public.products     (id text primary key, data jsonb not null, updated_at timestamptz default now());
create table if not exists public.media        (id text primary key, data jsonb not null, updated_at timestamptz default now());
create table if not exists public.orders       (id text primary key, data jsonb not null, updated_at timestamptz default now());
create table if not exists public.appointments (id text primary key, data jsonb not null, updated_at timestamptz default now());
create table if not exists public.leads        (id text primary key, data jsonb not null, updated_at timestamptz default now());
create table if not exists public.settings     (id text primary key, data jsonb not null, updated_at timestamptz default now());

create or replace function public.touch() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['products','media','orders','appointments','leads','settings'] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$s; create trigger touch_%1$s before update on public.%1$s for each row execute function public.touch();', t);
    execute format('alter table public.%I enable row level security;', t);
  end loop;
end $$;

-- Lectura pública SOLO de catálogo, reels y ajustes
create policy "public read products" on public.products for select using (true);
create policy "public read media"    on public.media    for select using (true);
create policy "public read settings" on public.settings for select using (true);

-- Clientes anónimos solo pueden CREAR pedidos, citas y contactos (no leerlos)
create policy "anon insert orders"       on public.orders       for insert to anon with check (true);
create policy "anon insert appointments" on public.appointments for insert to anon with check (true);
create policy "anon insert leads"        on public.leads        for insert to anon with check (true);

-- Administradores (usuarios autenticados) pueden todo
-- IMPORTANTE: en Authentication → Providers desactiva "Allow new users to sign up"
-- y crea manualmente solo las cuentas del equipo.
do $$ declare t text; begin
  foreach t in array array['products','media','orders','appointments','leads','settings'] loop
    execute format('create policy "admin all %1$s" on public.%1$s for all to authenticated using (true) with check (true);', t);
  end loop;
end $$;

-- Almacenamiento de imágenes y videos
insert into storage.buckets (id, name, public) values ('media','media', true) on conflict do nothing;
create policy "public read media files" on storage.objects for select using (bucket_id = 'media');
create policy "admin upload media files" on storage.objects for insert to authenticated with check (bucket_id = 'media');
create policy "admin delete media files" on storage.objects for delete to authenticated using (bucket_id = 'media');

-- ====== Seguridad: solo correos en la tabla admins pueden administrar ======
-- (ya aplicado en el proyecto boutique-ballesteros). Agregar un administrador:
--   insert into public.admins (email) values ('correo@dominio.com');
create table if not exists public.admins (email text primary key);
alter table public.admins enable row level security;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email','')));
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
do $$ declare t text; begin
  foreach t in array array['products','media','orders','appointments','leads','settings'] loop
    execute format('drop policy if exists "admin all %1$s" on public.%1$s;', t);
    execute format('create policy "admin all %1$s" on public.%1$s for all to authenticated using (public.is_admin()) with check (public.is_admin());', t);
  end loop;
end $$;
drop policy if exists "admin upload media files" on storage.objects;
drop policy if exists "admin delete media files" on storage.objects;
create policy "admin upload media files" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "admin delete media files" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());
