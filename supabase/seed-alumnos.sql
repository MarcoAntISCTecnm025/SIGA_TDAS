-- ============================================================================
-- SIGA · Siembra de alumnos por carrera y semestre
-- ----------------------------------------------------------------------------
-- 3 carreras × 5 semestres × 4 alumnos = 60 cuentas, más los 4 tutores.
-- Contraseña temporal para todas: Siga2026!demo
--
-- Requiere permiso de INSERT sobre auth.users. Ejecuta primero el bloque 0:
-- si "puede_insertar_auth" es false, usa `npm run seed:alumnos` (Admin API).
--
-- Es idempotente: `on conflict do nothing` evita duplicados al reintentar.
--
-- IMPORTANTE: ejecuta el bloque 0 SOLO, y luego el resto. Si corres todo junto
-- y algo falla, la transacción se revierte completa y no verás el resultado
-- de la comprobación.
-- ============================================================================

-- pgcrypto vive en el esquema "extensions" en Supabase. Con este search_path
-- funcionan crypt() y gen_salt() sin calificarlas.
set search_path = public, extensions;

-- ----------------------------------------------------------------------------
-- 0. Comprobación de permisos
-- ----------------------------------------------------------------------------
select current_user as rol_actual,
       has_table_privilege('auth.users', 'INSERT') as puede_insertar_auth,
       has_table_privilege('public.profiles', 'INSERT') as puede_insertar_perfiles;

-- ----------------------------------------------------------------------------
-- 1. Tutores que falten
--    Si ya existen con otro correo, se respetan: la búsqueda es por nombre.
-- ----------------------------------------------------------------------------
insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
select
  md5('siga:tutor:' || t.email)::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'authenticated',
  'authenticated',
  t.email,
  crypt('Siga2026!demo', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('nombre', t.nombre, 'rol', 'tutor'),
  now(),
  now()
from (values
  ('Cynthia Edith López',  'cynthia.lopez@tecnm.mx'),
  ('Andrea Gonzales',      'andrea.gonzales@tecnm.mx'),
  ('Juan Antonio Camacho', 'juan.camacho@tecnm.mx'),
  ('Sayra de Santiago',    'sayra.santiago@tecnm.mx')
) as t(nombre, email)
where not exists (
  select 1
  from public.profiles p
  where p.rol = 'tutor' and lower(p.nombre) = lower(t.nombre)
)
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 1b. Perfiles de tutores
--     Si la cuenta ya existía sin perfil (por ejemplo, creada a mano desde el
--     panel), este upsert la completa. Sin esto, los alumnos de ese tutor
--     quedarían con tutor_id nulo.
-- ----------------------------------------------------------------------------
insert into public.profiles (id, nombre, email, rol, activo)
select u.id,
       coalesce(nullif(trim(u.raw_user_meta_data ->> 'nombre'), ''),
                split_part(u.email, '@', 1)),
       u.email,
       'tutor',
       true
from auth.users u
where lower(u.email) in (
  'cynthia.lopez@tecnm.mx',
  'andrea.gonzales@tecnm.mx',
  'juan.camacho@tecnm.mx',
  'sayra.santiago@tecnm.mx'
)
on conflict (id) do update
  set nombre = excluded.nombre,
      email = excluded.email,
      rol = 'tutor',
      activo = true;

-- ----------------------------------------------------------------------------
-- 2. Alumnos
--    Los nombres se generan de forma determinista, igual que en
--    supabase/seed-alumnos.mjs, para que no se repitan.
-- ----------------------------------------------------------------------------
with carreras(nombre, clave, num) as (
  values
    ('Ingeniería Industrial', 'ii', '11'),
    ('Gestión Empresarial', 'ge', '12'),
    ('Ingeniería en Sistemas Computacionales', 'isc', '13')
),
semestres(semestre) as (
  values (1), (3), (5), (7), (9)
),
nombres(idx, n) as (
  values
    (1, 'Marco'), (2, 'Miguel'), (3, 'Cristhian'), (4, 'Ana'), (5, 'Luis'),
    (6, 'Fernanda'), (7, 'Diego'), (8, 'Valeria'), (9, 'Emiliano'), (10, 'Regina'),
    (11, 'Santiago'), (12, 'Camila'), (13, 'Mateo'), (14, 'Ximena'), (15, 'Sebastián'),
    (16, 'Renata'), (17, 'Alejandro'), (18, 'Paola'), (19, 'Iván'), (20, 'Daniela'),
    (21, 'Rodrigo'), (22, 'Mariana'), (23, 'Emmanuel'), (24, 'Lucía'), (25, 'Jorge'),
    (26, 'Andrea'), (27, 'Óscar'), (28, 'Natalia'), (29, 'Raúl'), (30, 'Gabriela')
),
apellidos(idx, a) as (
  values
    (1, 'Martínez'), (2, 'Hernández'), (3, 'Sánchez'), (4, 'López'), (5, 'García'),
    (6, 'Pérez'), (7, 'Ramírez'), (8, 'Torres'), (9, 'Flores'), (10, 'Rivera'),
    (11, 'Gómez'), (12, 'Díaz'), (13, 'Cruz'), (14, 'Morales'), (15, 'Ortiz'),
    (16, 'Castillo'), (17, 'Romero'), (18, 'Vargas'), (19, 'Mendoza'), (20, 'Jiménez')
),
plan as (
  select
    c.nombre as carrera,
    c.clave,
    c.num,
    s.semestre,
    i,
    (row_number() over (order by c.num, s.semestre, i)) - 1 as k,
    case
      when c.nombre = 'Ingeniería Industrial' and s.semestre <= 5
        then 'Cynthia Edith López'
      when c.nombre = 'Ingeniería Industrial'
        then 'Andrea Gonzales'
      when c.nombre = 'Gestión Empresarial'
        then 'Juan Antonio Camacho'
      else 'Sayra de Santiago'
    end as tutor_nombre
  from carreras c
  cross join semestres s
  cross join generate_series(1, 4) as i
),
datos as (
  select
    p.carrera,
    p.semestre,
    p.tutor_nombre,
    (select n from nombres where idx = (p.k % 30) + 1) || ' ' ||
      (select a from apellidos where idx = ((p.k * 7) % 20) + 1) || ' ' ||
      (select a from apellidos where idx = ((p.k * 13 + 5) % 20) + 1) as nombre,
    'alumno.' || p.clave || '.' || lpad(p.semestre::text, 2, '0') || '.' ||
      lpad(p.i::text, 2, '0') || '@tecnm.mx' as email,
    '22' || p.num || lpad(p.semestre::text, 2, '0') ||
      lpad(p.i::text, 2, '0') as matricula,
    (
      select t.id
      from public.profiles t
      where t.rol = 'tutor' and lower(t.nombre) = lower(p.tutor_nombre)
      limit 1
    ) as tutor_id
  from plan p
)
insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
select
  md5('siga:alumno:' || d.email)::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'authenticated',
  'authenticated',
  d.email,
  crypt('Siga2026!demo', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object(
    'nombre', d.nombre,
    'rol', 'alumno',
    'matricula', d.matricula,
    'carrera', d.carrera,
    'semestre', d.semestre::text,
    'tutor_id', d.tutor_id::text
  ),
  now(),
  now()
from datos d
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 3. Perfiles de alumnos
--    El trigger ya los crea; este upsert completa los que hayan quedado
--    pendientes y corrige tutor, semestre o carrera.
-- ----------------------------------------------------------------------------
insert into public.profiles (
  id, nombre, email, rol, matricula, carrera, semestre, tutor_id, activo
)
select
  u.id,
  u.raw_user_meta_data ->> 'nombre',
  u.email,
  'alumno',
  u.raw_user_meta_data ->> 'matricula',
  u.raw_user_meta_data ->> 'carrera',
  (u.raw_user_meta_data ->> 'semestre')::smallint,
  coalesce(
    (u.raw_user_meta_data ->> 'tutor_id')::uuid,
    (
      select t.id
      from public.profiles t
      where t.rol = 'tutor'
        and lower(t.nombre) = lower(
          case
            when u.raw_user_meta_data ->> 'carrera' = 'Ingeniería Industrial'
             and (u.raw_user_meta_data ->> 'semestre')::int <= 5
              then 'Cynthia Edith López'
            when u.raw_user_meta_data ->> 'carrera' = 'Ingeniería Industrial'
              then 'Andrea Gonzales'
            when u.raw_user_meta_data ->> 'carrera' = 'Gestión Empresarial'
              then 'Juan Antonio Camacho'
            else 'Sayra de Santiago'
          end
        )
      limit 1
    )
  ),
  true
from auth.users u
where u.email ~ '^alumno\.(ii|ge|isc)\.[0-9]{2}\.[0-9]{2}@tecnm\.mx$'
on conflict (id) do update
  set nombre = excluded.nombre,
      matricula = excluded.matricula,
      carrera = excluded.carrera,
      semestre = excluded.semestre,
      tutor_id = excluded.tutor_id,
      activo = true;

-- ----------------------------------------------------------------------------
-- 4. Verificación
-- ----------------------------------------------------------------------------
-- 15 filas, 4 alumnos cada una
select carrera, semestre, count(*) as alumnos
from public.profiles
where rol = 'alumno'
group by carrera, semestre
order by carrera, semestre;

-- Ningún alumno sin tutor
select count(*) as alumnos_sin_tutor
from public.profiles
where rol = 'alumno' and tutor_id is null;

-- Reparto por tutor
select t.nombre as tutor, count(p.id) as alumnos
from public.profiles t
left join public.profiles p on p.tutor_id = t.id
where t.rol = 'tutor'
group by t.nombre
order by t.nombre;
