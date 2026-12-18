-- =====================================================================
-- Actualización 1: reseñas de clientes y eliminar barberos de verdad.
-- Para una base que ya tiene schema.sql. Pegar completo en
-- Supabase → SQL Editor → New query → Run. Se puede correr más de una vez.
-- (Si Supabase pregunta por RLS, elige "Ejecuta y habilita RLS".)
-- =====================================================================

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

-- ---------- Limpieza (una vez) ----------
-- Cuentas de barberos que se eliminaron antes de este arreglo: quedaron con
-- acceso pero sin ficha en el equipo, y por eso su correo "ya está en uso".
-- Solo borra cuentas que NO están en el equipo (el jefe y los barberos actuales no se tocan).
delete from auth.users u
where not exists (select 1 from public.staff s where s.id = u.id);
