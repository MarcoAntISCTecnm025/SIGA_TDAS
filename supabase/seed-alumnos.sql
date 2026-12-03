-- ============================================================================
-- SIGA · Siembra de cuentas de ejemplo (datos ficticios)
-- ----------------------------------------------------------------------------
-- 1 coordinador + 2 tutores + 8 alumnos = 11 cuentas.
--
-- Todos los nombres, correos, matrículas y teléfonos de este archivo son
-- inventados. No corresponden a personas reales; cualquier parecido es
-- coincidencia. Sirven solo para probar el sistema en un proyecto de ejemplo.
-- No lo ejecutes en el proyecto real de la demostración.
--
-- Contraseña temporal para todas las cuentas: Demo2026!siga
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
-- 1. Coordinación y tutorías
--    Se insertan primero para que los alumnos puedan referenciar su tutor.
-- ----------------------------------------------------------------------------
with cuentas as (
  select * from (values
    ('coordinacion@ejemplo.mx',     'Elena Robledo Cárdenas',  'coordinador'),
    ('tutor.industrial@ejemplo.mx', 'Mauricio Escalante Vidal', 'tutor'),
    ('tutor.gestion@ejemplo.mx',    'Silvia Ocampo Regalado',  'tutor')
  ) as c(email, nombre, rol)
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
  md5('siga:' || c.email)::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'authenticated',
  'authenticated',
  c.email,
  crypt('Demo2026!siga', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('nombre', c.nombre, 'rol', c.rol),
  now(),
  now()
from cuentas c
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 2. Alumnos
--    El id del tutor se deriva del correo, igual que en el bloque anterior.
-- ----------------------------------------------------------------------------
with cuentas as (
  select * from (values
    -- correo, nombre, matrícula, carrera, semestre, correo del tutor
    ('alumno.ii.01.01@ejemplo.mx', 'Dafne Quintero Salas',    '22110101', 'Industrial',          1::smallint, 'tutor.industrial@ejemplo.mx'),
    ('alumno.ii.01.02@ejemplo.mx', 'Iker Bermúdez Paz',       '22110102', 'Industrial',          1::smallint, 'tutor.industrial@ejemplo.mx'),
    ('alumno.ii.03.01@ejemplo.mx', 'Renata Escamilla Duarte', '22110301', 'Industrial',          3::smallint, 'tutor.industrial@ejemplo.mx'),
    ('alumno.ii.03.02@ejemplo.mx', 'Ángel Bustamante Rivas',  '22110302', 'Industrial',          3::smallint, 'tutor.industrial@ejemplo.mx'),

    ('alumno.ge.01.01@ejemplo.mx', 'Camila Nájera Solano',    '22120101', 'Gestión Empresarial', 1::smallint, 'tutor.gestion@ejemplo.mx'),
    ('alumno.ge.01.02@ejemplo.mx', 'Mateo Lozano Cepeda',     '22120102', 'Gestión Empresarial', 1::smallint, 'tutor.gestion@ejemplo.mx'),
    ('alumno.ge.03.01@ejemplo.mx', 'Valeria Arriaga Montiel', '22120301', 'Gestión Empresarial', 3::smallint, 'tutor.gestion@ejemplo.mx'),
    ('alumno.ge.03.02@ejemplo.mx', 'Emilio Pacheco Ferrer',   '22120302', 'Gestión Empresarial', 3::smallint, 'tutor.gestion@ejemplo.mx')
  ) as c(email, nombre, matricula, carrera, semestre, tutor_email)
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
  md5('siga:' || c.email)::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'authenticated',
  'authenticated',
  c.email,
  crypt('Demo2026!siga', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object(
    'nombre', c.nombre,
    'rol', 'alumno',
    'matricula', c.matricula,
    'carrera', c.carrera,
    'semestre', c.semestre::text,
    'tutor_id', md5('siga:' || c.tutor_email)::uuid::text
  ),
  now(),
  now()
from cuentas c
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 3. Perfiles
--    El trigger ya los crea; este upsert completa los que hayan quedado
--    pendientes y corrige rol, tutor, semestre o carrera.
-- ----------------------------------------------------------------------------
insert into public.profiles (
  id, nombre, email, rol, matricula, carrera, semestre, tutor_id, activo
)
select
  u.id,
  u.raw_user_meta_data ->> 'nombre',
  u.email,
  (u.raw_user_meta_data ->> 'rol')::public.rol_usuario,
  nullif(u.raw_user_meta_data ->> 'matricula', ''),
  nullif(u.raw_user_meta_data ->> 'carrera', ''),
  nullif(u.raw_user_meta_data ->> 'semestre', '')::smallint,
  nullif(u.raw_user_meta_data ->> 'tutor_id', '')::uuid,
  true
from auth.users u
where u.email in (
  'coordinacion@ejemplo.mx',
  'tutor.industrial@ejemplo.mx',
  'tutor.gestion@ejemplo.mx',
  'alumno.ii.01.01@ejemplo.mx',
  'alumno.ii.01.02@ejemplo.mx',
  'alumno.ii.03.01@ejemplo.mx',
  'alumno.ii.03.02@ejemplo.mx',
  'alumno.ge.01.01@ejemplo.mx',
  'alumno.ge.01.02@ejemplo.mx',
  'alumno.ge.03.01@ejemplo.mx',
  'alumno.ge.03.02@ejemplo.mx'
)
on conflict (id) do update
  set nombre = excluded.nombre,
      email = excluded.email,
      rol = excluded.rol,
      matricula = excluded.matricula,
      carrera = excluded.carrera,
      semestre = excluded.semestre,
      tutor_id = excluded.tutor_id,
      activo = true;

-- ----------------------------------------------------------------------------
-- 4. Verificación
-- ----------------------------------------------------------------------------
-- Cuentas por rol
select rol, count(*) as cuentas
from public.profiles
where email like '%@ejemplo.mx'
group by rol
order by rol;

-- Alumnos con su tutor
select p.matricula, p.nombre as alumno, p.carrera, p.semestre, t.nombre as tutor
from public.profiles p
left join public.profiles t on t.id = p.tutor_id
where p.rol = 'alumno' and p.email like '%@ejemplo.mx'
order by p.carrera, p.semestre, p.matricula;

-- Ningún alumno sin tutor
select count(*) as alumnos_sin_tutor
from public.profiles
where rol = 'alumno' and email like '%@ejemplo.mx' and tutor_id is null;
