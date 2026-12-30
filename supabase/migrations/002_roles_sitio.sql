-- Roles y permisos por módulo + páginas + publicaciones de redes
create table if not exists public.staff (
  email text primary key,
  name text,
  role text not null default 'tienda' check (role in ('administrador','tienda','redes','sitio','personalizado')),
  modules text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz default now()
);
alter table public.staff enable row level security;

create table if not exists public.pages        (id text primary key, data jsonb not null, updated_at timestamptz default now());
create table if not exists public.social_posts (id text primary key, data jsonb not null, updated_at timestamptz default now());
alter table public.pages enable row level security;
alter table public.social_posts enable row level security;
do $$ declare t text; begin
  foreach t in array array['pages','social_posts'] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$s; create trigger touch_%1$s before update on public.%1$s for each row execute function public.touch();', t);
  end loop;
end $$;

create or replace function public.has_module(m text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s
    where lower(s.email) = lower(coalesce(auth.jwt() ->> 'email','')) and s.active
      and (s.role = 'administrador' or m = any (s.modules)));
$$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s
    where lower(s.email) = lower(coalesce(auth.jwt() ->> 'email','')) and s.active and s.role = 'administrador');
$$;
create or replace function public.can_setting(sid text) returns boolean language sql stable security definer set search_path = '' as $$
  select case sid when 'main' then public.has_module('tienda') when 'social' then public.has_module('redes')
                  when 'site' then public.has_module('sitio') else public.is_admin() end;
$$;
revoke all on function public.has_module(text), public.is_admin(), public.can_setting(text) from public;
grant execute on function public.has_module(text), public.is_admin(), public.can_setting(text) to anon, authenticated;

create or replace function public.staff_guard() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'DELETE' then new.email := lower(new.email); end if;
  if (tg_op = 'DELETE' and old.role = 'administrador' and old.active)
     or (tg_op = 'UPDATE' and old.role = 'administrador' and old.active and (new.role <> 'administrador' or not new.active)) then
    if (select count(*) from public.staff where role = 'administrador' and active and email <> old.email) = 0 then
      raise exception 'Debe existir al menos un administrador activo';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists staff_guard on public.staff;
create trigger staff_guard before insert or update or delete on public.staff for each row execute function public.staff_guard();

-- Políticas
drop policy if exists "staff read own" on public.staff;
drop policy if exists "staff admin write" on public.staff;
create policy "staff read own" on public.staff for select to authenticated using (lower(email) = lower(coalesce(auth.jwt() ->> 'email','')) or public.is_admin());
create policy "staff admin write" on public.staff for all to authenticated using (public.is_admin()) with check (public.is_admin());

do $$ declare t text; m text; begin
  for t, m in select * from (values ('products','tienda'),('orders','tienda'),('appointments','tienda'),('leads','tienda'),('media','redes'),('social_posts','redes')) v(t,m) loop
    execute format('drop policy if exists "admin all %1$s" on public.%1$s;', t);
    execute format('drop policy if exists "staff all %1$s" on public.%1$s;', t);
    execute format('create policy "staff all %1$s" on public.%1$s for all to authenticated using (public.has_module(%2$L)) with check (public.has_module(%2$L));', t, m);
  end loop;
end $$;

drop policy if exists "admin all settings" on public.settings;
drop policy if exists "staff write settings" on public.settings;
create policy "staff write settings" on public.settings for all to authenticated using (public.can_setting(id)) with check (public.can_setting(id));

drop policy if exists "public read pages" on public.pages;
drop policy if exists "staff all pages" on public.pages;
create policy "public read pages" on public.pages for select to anon, authenticated using ((data ->> 'published') is distinct from 'false' or public.has_module('sitio'));
create policy "staff all pages" on public.pages for all to authenticated using (public.has_module('sitio')) with check (public.has_module('sitio'));

drop policy if exists "admin upload media files" on storage.objects;
drop policy if exists "admin delete media files" on storage.objects;
drop policy if exists "staff upload media files" on storage.objects;
drop policy if exists "staff delete media files" on storage.objects;
create policy "staff upload media files" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (public.has_module('tienda') or public.has_module('redes') or public.has_module('sitio')));
create policy "staff delete media files" on storage.objects for delete to authenticated using (bucket_id = 'media' and (public.has_module('tienda') or public.has_module('redes') or public.has_module('sitio')));
