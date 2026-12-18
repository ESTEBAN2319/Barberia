-- =====================================================================
-- Chicago Utopia Studio — esquema de base de datos (Supabase / Postgres)
-- Pegar completo en: Supabase → SQL Editor → New query → Run
-- =====================================================================

-- ---------- Tablas ----------

create table if not exists public.staff (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null,
  email       text not null unique,
  role        text not null default 'barber' check (role in ('owner', 'barber')),
  branches    text[] not null default '{}',
  phone       text,
  photo       text,               -- URL o imagen pequeña en data URL
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.bookings (
  id             uuid primary key default gen_random_uuid(),
  code           text not null,
  branch_id      text not null check (branch_id in ('chicago', 'utopia')),
  barber_id      uuid references public.staff (id) on delete set null,
  service_ids    text[] not null,
  service_names  text[] not null,
  date           date not null,
  time           time not null,
  duration       int  not null check (duration > 0 and duration <= 600),
  total          int  not null default 0,
  has_quote      boolean not null default false,
  client_name    text not null,
  client_phone   text not null,
  note           text,
  status         text not null default 'confirmada'
                 check (status in ('confirmada', 'cancelada', 'completada', 'no_asistio')),
  created_at     timestamptz not null default now()
);

create index if not exists bookings_day_idx    on public.bookings (branch_id, date);
create index if not exists bookings_barber_idx on public.bookings (barber_id, date);
create index if not exists bookings_phone_idx  on public.bookings (client_phone);

-- ---------- Funciones auxiliares ----------

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where id = auth.uid() and role = 'owner' and active);
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from staff where id = auth.uid() and active);
$$;

-- ---------- Seguridad por filas (RLS) ----------

alter table public.staff    enable row level security;
alter table public.bookings enable row level security;

drop policy if exists staff_select on public.staff;
drop policy if exists staff_owner_insert on public.staff;
drop policy if exists staff_owner_update on public.staff;
drop policy if exists staff_owner_delete on public.staff;
create policy staff_select       on public.staff for select to authenticated using (id = auth.uid() or public.is_owner());
create policy staff_owner_insert on public.staff for insert to authenticated with check (public.is_owner());
create policy staff_owner_update on public.staff for update to authenticated using (public.is_owner());
create policy staff_owner_delete on public.staff for delete to authenticated using (public.is_owner() and id <> auth.uid());

drop policy if exists bookings_select on public.bookings;
drop policy if exists bookings_update on public.bookings;
-- el barbero ve y actualiza solo sus turnos; el jefe, todos
create policy bookings_select on public.bookings for select to authenticated
  using (public.is_owner() or (public.is_staff() and barber_id = auth.uid()));
create policy bookings_update on public.bookings for update to authenticated
  using (public.is_owner() or (public.is_staff() and barber_id = auth.uid()));
-- los clientes (anónimos) no tocan la tabla directo: usan las funciones de abajo

-- Permisos de tabla. Los proyectos nuevos de Supabase ya no los dan solos: sin esto
-- el panel falla con "permission denied for table staff". Las reglas RLS de arriba
-- siguen decidiendo qué filas ve cada uno. Los anónimos no reciben ningún permiso.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.staff    to authenticated;
grant select, update                 on public.bookings to authenticated;
grant execute on function public.is_owner() to authenticated;
grant execute on function public.is_staff() to authenticated;

-- ---------- Funciones públicas (para clientes sin cuenta) ----------

-- Barberos visibles para reservar (sin correo ni teléfono)
create or replace function public.public_barbers()
returns table (id uuid, name text, branches text[], photo text)
language sql stable security definer set search_path = public as $$
  select id, name, branches, photo from staff
  where active and cardinality(branches) > 0
  order by created_at;
$$;

-- Horas ocupadas de un día (sin datos de clientes)
create or replace function public.busy_slots(p_branch text, p_date date)
returns table (barber_id uuid, "time" time, duration int)
language sql stable security definer set search_path = public as $$
  select barber_id, time, duration from bookings
  where branch_id = p_branch and date = p_date
    and status in ('confirmada', 'completada') and barber_id is not null;
$$;

-- Crea un turno. Si p_barber es null asigna el primer barbero libre.
-- Bloquea por sede+día para que dos clientes no tomen la misma hora.
create or replace function public.create_booking(
  p_branch text, p_barber uuid, p_service_ids text[], p_service_names text[],
  p_date date, p_time time, p_duration int, p_total int, p_has_quote boolean,
  p_name text, p_phone text, p_note text
) returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  v_barber uuid;
  v_row bookings;
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text := '';
begin
  if p_date < current_date or p_date > current_date + 60 then
    raise exception 'fecha_invalida';
  end if;
  if length(trim(p_name)) < 2 or p_phone !~ '^(57)?3[0-9]{9}$' then
    raise exception 'datos_invalidos';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_branch || p_date::text));

  select s.id into v_barber
  from staff s
  where s.active and p_branch = any (s.branches)
    and (p_barber is null or s.id = p_barber)
    and not exists (
      select 1 from bookings b
      where b.barber_id = s.id and b.date = p_date and b.status in ('confirmada', 'completada')
        and b.time < p_time + make_interval(mins => p_duration)
        and p_time < b.time + make_interval(mins => b.duration)
    )
  order by s.created_at
  limit 1;

  if v_barber is null then
    raise exception 'slot_taken';
  end if;

  for i in 1..6 loop
    v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1);
  end loop;

  insert into bookings (code, branch_id, barber_id, service_ids, service_names, date, time, duration,
                        total, has_quote, client_name, client_phone, note)
  values (v_code, p_branch, v_barber, p_service_ids, p_service_names, p_date, p_time, p_duration,
          p_total, p_has_quote, trim(p_name), p_phone, nullif(trim(p_note), ''))
  returning * into v_row;

  return v_row;
end;
$$;

-- El cliente consulta / cancela sus turnos con el id (uuid imposible de adivinar)
create or replace function public.get_bookings(p_ids uuid[])
returns setof public.bookings
language sql stable security definer set search_path = public as $$
  select * from bookings where id = any (p_ids);
$$;

create or replace function public.cancel_booking(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update bookings set status = 'cancelada' where id = p_id and status = 'confirmada';
$$;

grant execute on function public.public_barbers()  to anon, authenticated;
grant execute on function public.busy_slots(text, date) to anon, authenticated;
grant execute on function public.create_booking(text, uuid, text[], text[], date, time, int, int, boolean, text, text, text) to anon, authenticated;
grant execute on function public.get_bookings(uuid[]) to anon, authenticated;
grant execute on function public.cancel_booking(uuid) to anon, authenticated;

-- ---------- Tiempo real (la agenda se actualiza sola) ----------
do $$ begin
  alter publication supabase_realtime add table public.bookings;
exception when duplicate_object then null; end $$;

-- ---------- Reseñas de clientes ----------
-- Un cliente califica (1 a 5 estrellas + mensaje opcional) un turno ya atendido,
-- una sola vez y hasta 30 días después. El jefe puede ocultar reseñas ofensivas.

create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  booking_id  uuid not null unique references public.bookings (id) on delete cascade,
  branch_id   text not null,
  barber_id   uuid references public.staff (id) on delete set null,
  rating      int  not null check (rating between 1 and 5),
  comment     text check (comment is null or length(comment) <= 500),
  author      text not null,      -- "Camilo R.": nunca el nombre completo ni el celular
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists reviews_created_idx on public.reviews (created_at desc);

alter table public.reviews enable row level security;
drop policy if exists reviews_select on public.reviews;
drop policy if exists reviews_owner_update on public.reviews;
create policy reviews_select on public.reviews for select to authenticated
  using (public.is_owner() or (public.is_staff() and barber_id = auth.uid()));
create policy reviews_owner_update on public.reviews for update to authenticated
  using (public.is_owner());
grant select, update on public.reviews to authenticated;

create or replace function public.submit_review(p_booking uuid, p_rating int, p_comment text)
returns void language plpgsql security definer set search_path = public as $$
declare
  b bookings;
  v_first text;
  v_second text;
begin
  select * into b from bookings where id = p_booking;
  if b.id is null or b.status <> 'completada' or b.date < current_date - 30 then
    raise exception 'no_calificable';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'datos_invalidos';
  end if;
  v_first  := split_part(trim(b.client_name), ' ', 1);
  v_second := split_part(regexp_replace(trim(b.client_name), '\s+', ' ', 'g'), ' ', 2);
  insert into reviews (booking_id, branch_id, barber_id, rating, comment, author)
  values (b.id, b.branch_id, b.barber_id, p_rating,
          nullif(left(trim(coalesce(p_comment, '')), 500), ''),
          v_first || case when v_second <> '' then ' ' || upper(left(v_second, 1)) || '.' else '' end)
  on conflict (booking_id) do nothing;
  if not found then
    raise exception 'ya_calificado';
  end if;
end;
$$;

create or replace function public.public_reviews(p_limit int default 24)
returns table (id uuid, branch_id text, barber_name text, rating int, comment text, author text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.branch_id, s.name, r.rating, r.comment, r.author, r.created_at
  from reviews r left join staff s on s.id = r.barber_id
  where not r.hidden
  order by r.created_at desc
  limit least(greatest(p_limit, 1), 60);
$$;

create or replace function public.review_stats()
returns table (rating int, total bigint)
language sql stable security definer set search_path = public as $$
  select rating, count(*) from reviews where not hidden group by rating;
$$;

create or replace function public.my_reviews(p_ids uuid[])
returns table (booking_id uuid, rating int)
language sql stable security definer set search_path = public as $$
  select booking_id, rating from reviews where booking_id = any (p_ids);
$$;

grant execute on function public.submit_review(uuid, int, text) to anon, authenticated;
grant execute on function public.public_reviews(int)            to anon, authenticated;
grant execute on function public.review_stats()                 to anon, authenticated;
grant execute on function public.my_reviews(uuid[])             to anon, authenticated;

-- ---------- Eliminar un barbero de verdad ----------
-- Borra también su cuenta de acceso (y por cascada su ficha), para que su
-- correo quede libre y se pueda volver a registrar.
create or replace function public.delete_staff(p_id uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_owner() or p_id = auth.uid() then
    raise exception 'row-level security: solo el jefe, y no a sí mismo';
  end if;
  delete from auth.users where id = p_id;
end;
$$;
revoke execute on function public.delete_staff(uuid) from public, anon;
grant execute on function public.delete_staff(uuid) to authenticated;

-- =====================================================================
-- CREAR EL JEFE (una sola vez):
-- 1. Supabase → Authentication → Users → Add user (correo + contraseña,
--    marcar "Auto Confirm User").
-- 2. Ejecutar, cambiando el correo y el nombre:
--
--   insert into public.staff (id, name, email, role)
--   select id, 'Nombre del jefe', email, 'owner' from auth.users
--   where email = 'correo-del-jefe@ejemplo.com';
--
-- 3. Authentication → Providers → Email: dejar "Confirm email" activado.
--    Cada barbero que crea el jefe recibe un correo y entra después de confirmarlo.
--    Para correos reales configura un SMTP propio (Authentication → Emails).
-- =====================================================================
