insert into professionals (name) values ('Sofía'), ('Martín');
insert into services (name, duration_min, price) values
  ('Corte', 30, 12000), ('Color', 90, 35000), ('Peinado', 45, 15000);
-- martes a sabado, con descanso al mediodia
insert into business_hours (weekday, opens, closes)
select d, h.o::time, h.c::time
from generate_series(2, 6) d,
     (values ('09:00', '13:00'), ('14:00', '19:00')) h(o, c);
insert into holidays values ('2026-12-25', 'Navidad'), ('2027-01-01', 'Año Nuevo');

-- Despues de crear el usuario del negocio en Authentication:
-- insert into admins select id from auth.users where email = 'TU_EMAIL';
