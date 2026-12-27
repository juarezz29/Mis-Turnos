-- Ejecutar una vez, despues de schema.sql y seed.sql
alter table professionals add column area text not null default 'peluqueria'
  check (area in ('peluqueria', 'barberia'));
alter table services add column area text not null default 'peluqueria'
  check (area in ('peluqueria', 'barberia'));

create function validate_area() returns trigger
language plpgsql as $$
begin
  if (select area from professionals where id = new.professional_id)
     <> (select area from services where id = new.service_id) then
    raise exception 'AREA_DISTINTA';
  end if;
  return new;
end $$;

create trigger appointments_area
before insert or update of professional_id, service_id on appointments
for each row execute function validate_area();

insert into professionals (name, area) values ('Diego', 'barberia'), ('Lucas', 'barberia');
insert into services (name, duration_min, price, area) values
  ('Corte clásico', 30, 11000, 'barberia'),
  ('Barba', 30, 8000, 'barberia'),
  ('Corte y barba', 60, 17000, 'barberia');
