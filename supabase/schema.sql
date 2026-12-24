create extension if not exists btree_gist;

create table professionals (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

create table services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  duration_min int not null check (duration_min > 0),
  price numeric(10,2) not null check (price >= 0)
);

-- weekday: 0 = domingo ... 6 = sabado. Dos filas por dia permiten un descanso.
create table business_hours (
  id int generated always as identity primary key,
  weekday int not null check (weekday between 0 and 6),
  opens time not null,
  closes time not null check (closes > opens)
);

create table holidays (
  day date primary key,
  reason text
);

create table admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references professionals(id),
  service_id uuid not null references services(id),
  client_name text not null check (length(trim(client_name)) between 2 and 80),
  client_phone text not null check (client_phone ~ '^\+?[0-9 -]{8,20}$'),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'confirmado'
    check (status in ('confirmado', 'cancelado')),
  -- un peluquero no puede tener dos turnos superpuestos
  constraint sin_superposicion exclude using gist
    (professional_id with =, tstzrange(starts_at, ends_at) with &&)
    where (status = 'confirmado')
);

create function validate_appointment() returns trigger
language plpgsql as $$
declare
  local_start timestamp;
  local_end timestamp;
begin
  -- cancelar no requiere validar fechas
  if new.status = 'cancelado' then
    return new;
  end if;

  select new.starts_at + make_interval(mins => duration_min)
    into new.ends_at from services where id = new.service_id;

  if new.starts_at <= now() then
    raise exception 'TURNO_EN_EL_PASADO';
  end if;

  local_start := new.starts_at at time zone 'America/Argentina/Buenos_Aires';
  local_end := new.ends_at at time zone 'America/Argentina/Buenos_Aires';

  if exists (select 1 from holidays where day = local_start::date) then
    raise exception 'DIA_FERIADO';
  end if;

  if not exists (
    select 1 from business_hours
    where weekday = extract(dow from local_start)
      and local_end::date = local_start::date
      and local_start::time >= opens
      and local_end::time <= closes
  ) then
    raise exception 'FUERA_DE_HORARIO';
  end if;

  return new;
end $$;

create trigger appointments_validate
before insert or update on appointments
for each row execute function validate_appointment();

-- horarios ocupados, sin exponer datos de clientes
create function busy_slots(p_professional uuid, p_day date)
returns table (starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.starts_at, a.ends_at from appointments a
  where a.professional_id = p_professional
    and a.status = 'confirmado'
    and (a.starts_at at time zone 'America/Argentina/Buenos_Aires')::date = p_day
$$;

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;

alter table professionals enable row level security;
alter table services enable row level security;
alter table business_hours enable row level security;
alter table holidays enable row level security;
alter table admins enable row level security;
alter table appointments enable row level security;

revoke all on professionals, services, business_hours, holidays, admins, appointments
  from anon, authenticated;
grant select on professionals, services, business_hours, holidays to anon, authenticated;
grant insert (professional_id, service_id, client_name, client_phone, starts_at)
  on appointments to anon;
grant select, update on appointments to authenticated;
grant execute on function busy_slots(uuid, date), is_admin() to anon, authenticated;

create policy "ver" on professionals for select using (true);
create policy "ver" on services for select using (true);
create policy "ver" on business_hours for select using (true);
create policy "ver" on holidays for select using (true);
create policy "reservar" on appointments
  for insert to anon with check (status = 'confirmado');
create policy "ver agenda" on appointments
  for select to authenticated using (is_admin());
create policy "editar agenda" on appointments
  for update to authenticated using (is_admin()) with check (is_admin());
