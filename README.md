# Mis Turnos

Gestor de turnos para peluquería: Next.js, TypeScript, Tailwind y Supabase, con pruebas en Java.

## Funciones
- Secciones separadas de peluquería (`/`) y barbería (`/barberia`)
- Agenda con contadores, buscador y filtro por área
- Reserva por servicio, peluquero, día y horario, con precios
- Horarios de atención, descanso y feriados
- Sin turnos superpuestos (validado en la base de datos)
- Panel del negocio en `/admin` para cancelar y reprogramar

## Puesta en marcha
1. Crea un proyecto en Supabase **para pruebas**.
2. En el SQL Editor ejecuta `supabase/schema.sql` y después `supabase/seed.sql` y `supabase/barberia.sql`.
3. En Authentication desactiva el registro público y crea el usuario del negocio. Luego ejecuta:
   `insert into admins select id from auth.users where email = 'TU_EMAIL';`
4. Copia `.env.example` a `.env.local` y completa la URL y la clave pública (anon).
5. `npm install` y `npm run dev`. Abre http://localhost:3000

## Pruebas
Necesitas Java 17+ y Maven, con la app corriendo.

```bash
export SUPABASE_URL=...        # la misma de .env.local
export SUPABASE_ANON_KEY=...
cd tests && mvn test
```

Las pruebas crean turnos reales: no las apuntes a la base de producción.

## Para después
- GitHub Actions
- Recordatorios por WhatsApp o email
- Pruebas del panel con sesión iniciada (cancelar y reprogramar)
- Captcha o límite de reservas contra spam
