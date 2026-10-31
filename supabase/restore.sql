-- Ejecutar TODO en SQL Editor de Supabase, en el proyecto nuevo o recuperado.
-- Reconstruye la tabla borrada; no recupera las canciones anteriores.
-- Compatible con el código actual: no utiliza Supabase Auth.
-- Los visitantes pueden leer, agregar y marcar canciones como reproducidas.
-- La contraseña de TV solo protege la interfaz, no autentica en PostgreSQL.
begin;

create table if not exists public.queue (
  id uuid primary key default gen_random_uuid(),
  video_id text not null check (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  title text not null check (length(btrim(title)) > 0),
  thumbnail text not null,
  played boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists queue_pending_created_at_idx
  on public.queue (created_at) where played = false;

alter table public.queue enable row level security;

-- Permisos limitados a las operaciones que realiza esta aplicación.
revoke all privileges on table public.queue from anon, authenticated;
revoke insert (id, video_id, title, thumbnail, played, created_at),
       update (id, video_id, title, thumbnail, played, created_at),
       references (id, video_id, title, thumbnail, played, created_at)
  on table public.queue from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on table public.queue to anon, authenticated;
grant insert (video_id, title, thumbnail, played)
  on table public.queue to anon, authenticated;
grant update (played) on table public.queue to anon, authenticated;

drop policy if exists queue_read on public.queue;
create policy queue_read on public.queue
  for select to anon, authenticated using (true);

drop policy if exists queue_add on public.queue;
create policy queue_add on public.queue
  for insert to anon, authenticated with check (played = false);

drop policy if exists queue_finish on public.queue;
create policy queue_finish on public.queue
  for update to anon, authenticated
  using (played = false) with check (played = true);

-- Habilitar la suscripción postgres_changes que utiliza App.jsx.
do $$
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    create publication supabase_realtime;
  end if;

  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime' and puballtables
  ) and not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public' and tablename = 'queue'
  ) then
    alter publication supabase_realtime add table public.queue;
  end if;
end;
$$;

notify pgrst, 'reload schema';
commit;

-- Comprobación: debe devolver seis columnas, inicialmente sin filas.
select id, video_id, title, thumbnail, played, created_at
from public.queue where played = false order by created_at asc;
