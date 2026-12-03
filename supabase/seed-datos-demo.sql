-- ============================================================================
-- SIGA · Datos de ejemplo para probar los tres sprints (datos ficticios)
-- ----------------------------------------------------------------------------
-- Ejecutar en el SQL Editor DESPUÉS de `schema.sql` y de la siembra de cuentas.
-- ¡No lo ejecutes en el proyecto real de la demostración! Borra todas las
-- constancias y los talleres antes de insertar los de ejemplo.
-- Es idempotente: se puede repetir sobre un proyecto de ejemplo.
-- No toca cuentas, perfiles, configuración ni catálogo.
--
-- Todos los datos de este archivo son inventados. No corresponden a personas
-- reales ni a actividades realmente acreditadas.
--
-- Casos preparados:
--   · Alumnos sin avance, con avance parcial y con avance completo.
--   · Constancias pendientes, aprobadas y rechazadas con motivo.
--   · Etapa regional sin etapa local para liberar ambos laboratorios.
--   · Talleres abierto, pendiente de aprobación y aprobado.
-- ============================================================================

begin;

-- 1. Limpieza de datos de prueba --------------------------------------------
delete from public.constancias;
delete from public.talleres;  -- arrastra participantes por ON DELETE CASCADE

-- 2. Reglas vigentes ---------------------------------------------------------
update public.configuracion
set horas_por_credito = 50,
    minimos_por_semestre = '{"1": 10, "3": 30, "5": 50, "7": 70, "9": 90}'::jsonb,
    actualizado_en = now()
where id = 1;

-- 3. Constancias -------------------------------------------------------------
-- Columnas: correo, tipo, laboratorio, liberar_lab1, descripción, archivo,
--           tamaño, estatus, motivo, horas, crédito, fecha_subida, días_revisión.
insert into public.constancias (
  alumno_id, tipo_actividad, laboratorio, liberar_laboratorio1, descripcion,
  archivo_nombre, archivo_tamano, estatus, motivo_rechazo, horas_acreditadas,
  creditos_liberados, fecha_subida, fecha_revision, revisado_por
)
select
  p.id,
  v.tipo::public.tipo_actividad,
  nullif(v.lab, '')::text,
  v.liberar,
  v.descripcion,
  v.archivo,
  v.tamano,
  v.estatus::public.estatus_constancia,
  nullif(v.motivo, ''),
  v.horas,
  case
    when v.credito = '' then '{}'::public.tipo_credito[]
    else array[v.credito::public.tipo_credito]
  end,
  v.subida::timestamptz,
  case when v.estatus = 'pendiente' then null
       else (v.subida::timestamptz + interval '2 days') end,
  case when v.estatus = 'pendiente' then null
       else (select id from public.profiles where email = 'coordinacion@ejemplo.mx') end
from (values
  -- Industrial 1: un alumno sin avance y otro con avance parcial
  ('alumno.ii.01.02@ejemplo.mx', 'cultural',  '',    false, 'Jornada de Limpieza Comunitaria', 'jornada-limpieza.pdf', 184320, 'aprobada',  '', 20, 'cultural',  '2026-11-06 10:15-06', 0),

  -- Industrial 3: dos aprobadas, una pendiente y una rechazada
  ('alumno.ii.03.01@ejemplo.mx', 'cultural',  '',    false, 'Concierto de la Orquesta Juvenil', 'concierto-orquesta.pdf', 264192, 'aprobada',  '', 20, 'cultural',  '2026-11-04 18:05-06', 0),
  ('alumno.ii.03.01@ejemplo.mx', 'academica', '',    false, 'Curso de Inglés Técnico', 'curso-ingles.pdf', 198656, 'aprobada',  '', 30, 'academica', '2026-11-07 12:30-06', 0),
  ('alumno.ii.03.01@ejemplo.mx', 'cultural',  '',    false, 'Taller de Danza Folclórica', 'taller-danza.pdf', 312320, 'pendiente', '', 20, 'cultural',  '2026-11-26 10:10-06', 0),
  ('alumno.ii.03.01@ejemplo.mx', 'deportiva', '',    false, 'Torneo de Fútbol Rápido', 'torneo-futbol-sello.jpg', 480000, 'rechazada', 'El documento no contiene sello institucional ni firma del responsable.', 0, '', '2026-11-12 15:45-06', 0),

  -- Industrial 3: etapa regional (libera ambos laboratorios)
  ('alumno.ii.03.02@ejemplo.mx', 'laboratorio', 'lab2', true, 'Etapa regional InnovaTecNM', 'innova-regional.pdf', 356352, 'aprobada', '', 0, '', '2026-11-27 09:00-06', 0),

  -- Gestión 1: una aprobada y una pendiente
  ('alumno.ge.01.01@ejemplo.mx', 'academica', '',    false, 'Proyecto Nodes', 'proyecto-nodes.pdf', 415744, 'aprobada',  '', 30, 'academica', '2026-11-06 11:00-06', 0),
  ('alumno.ge.01.02@ejemplo.mx', 'academica', '',    false, 'Conferencia de Innovación Tecnológica', 'conferencia-innovacion.pdf', 220160, 'pendiente', '', 8, 'academica', '2026-11-26 13:00-06', 0),

  -- Gestión 3: avance completo
  ('alumno.ge.03.01@ejemplo.mx', 'cultural',  '',    false, 'Taller de Danza Folclórica', 'danza-folclorica.pdf', 310272, 'aprobada',  '', 50, 'cultural',  '2026-10-28 17:00-06', 0),
  ('alumno.ge.03.01@ejemplo.mx', 'deportiva', '',    false, 'Torneo de Fútbol Rápido', 'torneo-futbol.pdf', 275456, 'aprobada',  '', 50, 'deportiva', '2026-11-02 16:10-06', 0),
  ('alumno.ge.03.01@ejemplo.mx', 'academica', '',    false, 'Proyecto Nodes', 'proyecto-nodes.pdf', 415744, 'aprobada',  '', 50, 'academica', '2026-11-09 13:20-06', 0),

  -- Gestión 3: poco avance y un rechazo
  ('alumno.ge.03.02@ejemplo.mx', 'deportiva', '',    false, 'Torneo de Fútbol Rápido', 'torneo-futbol.jpg', 512000, 'aprobada',  '', 5, 'deportiva', '2026-11-08 16:20-06', 0),
  ('alumno.ge.03.02@ejemplo.mx', 'cultural',  '',    false, 'Jornada de Limpieza Comunitaria', 'jornada-limpieza.jpg', 420000, 'rechazada', 'La constancia no indica las horas de participación.', 0, '', '2026-11-12 09:10-06', 0)
) as v(correo, tipo, lab, liberar, descripcion, archivo, tamano, estatus, motivo, horas, credito, subida, _dias)
join public.profiles p on p.email = v.correo;

-- 4. Talleres ---------------------------------------------------------------
insert into public.talleres (
  id, nombre, descripcion, tipo_credito, horas, fecha_inicio, fecha_fin,
  responsable_id, estatus, creado_en, aprobado_por, fecha_aprobacion, observaciones
)
select
  v.id::uuid, v.nombre, v.descripcion, v.tipo::public.tipo_credito, v.horas,
  v.inicio::date, v.fin::date, p.id, v.estatus::public.estatus_taller,
  v.creado::timestamptz,
  case when v.estatus = 'aprobado'
       then (select id from public.profiles where email = 'coordinacion@ejemplo.mx') end,
  case when v.estatus = 'aprobado' then v.creado::timestamptz + interval '3 days' end,
  nullif(v.observaciones, '')
from (values
  ('11111111-1111-1111-1111-111111111101',
   'Taller de Robótica Básica',
   'Construcción de un prototipo de brazo robótico con sensores y programación básica. Se evalúa la asistencia y la entrega del prototipo.',
   'academica', 20, '2026-11-10', '2026-11-14', 'tutor.industrial@ejemplo.mx', 'abierto',
   '2026-11-03 09:00-06', ''),
  ('11111111-1111-1111-1111-111111111102',
   'Jornada de Reforestación',
   'Plantación de árboles nativos en la zona sur de Cadereyta. Incluye plática de educación ambiental y registro de asistencia.',
   'cultural', 10, '2026-11-18', '2026-11-19', 'tutor.industrial@ejemplo.mx', 'pendiente',
   '2026-11-10 10:00-06', ''),
  ('11111111-1111-1111-1111-111111111103',
   'Taller de Finanzas Personales',
   'Sesiones de presupuesto, ahorro y crédito para estudiantes. Se acredita a quienes asisten y entregan su reporte.',
   'academica', 20, '2026-10-20', '2026-10-24', 'tutor.gestion@ejemplo.mx', 'aprobado',
   '2026-10-12 09:00-06', '')
) as v(id, nombre, descripcion, tipo, horas, inicio, fin, responsable, estatus, creado, observaciones)
join public.profiles p on p.email = v.responsable;

-- 5. Participantes -----------------------------------------------------------
insert into public.taller_participantes (taller_id, alumno_id, asistio, entrego, acreditado)
select v.taller::uuid, p.id, v.asistio, v.entrego,
       case when v.taller = '11111111-1111-1111-1111-111111111103' then v.asistio and v.entrego end
from (values
  ('11111111-1111-1111-1111-111111111101', 'alumno.ii.03.01@ejemplo.mx', true,  true),
  ('11111111-1111-1111-1111-111111111101', 'alumno.ii.03.02@ejemplo.mx', true,  false),
  ('11111111-1111-1111-1111-111111111101', 'alumno.ii.01.02@ejemplo.mx', false, false),
  ('11111111-1111-1111-1111-111111111102', 'alumno.ii.01.02@ejemplo.mx', true,  true),
  ('11111111-1111-1111-1111-111111111102', 'alumno.ii.01.01@ejemplo.mx', true,  false),
  ('11111111-1111-1111-1111-111111111103', 'alumno.ge.01.01@ejemplo.mx', true,  true),
  ('11111111-1111-1111-1111-111111111103', 'alumno.ge.01.02@ejemplo.mx', true,  false)
) as v(taller, correo, asistio, entrego)
join public.profiles p on p.email = v.correo
on conflict (taller_id, alumno_id) do nothing;

-- 6. Constancia generada por el taller aprobado ------------------------------
insert into public.constancias (
  alumno_id, tipo_actividad, descripcion, archivo_nombre, archivo_tamano, estatus,
  horas_acreditadas, creditos_liberados, fecha_subida, fecha_revision,
  revisado_por, origen_taller_id
)
select
  p.id, 'academica', 'Taller: Taller de Finanzas Personales',
  'Registro de taller', 0, 'aprobada', 20, array['academica']::public.tipo_credito[],
  '2026-10-28 10:00-06', '2026-10-28 10:00-06',
  (select id from public.profiles where email = 'coordinacion@ejemplo.mx'),
  '11111111-1111-1111-1111-111111111103'::uuid
from public.profiles p
where p.email = 'alumno.ge.01.01@ejemplo.mx'
on conflict (alumno_id, origen_taller_id) where origen_taller_id is not null do nothing;

commit;

-- 7. Verificación ------------------------------------------------------------
select
  (select count(*) from public.constancias) as constancias,
  (select count(*) from public.constancias where estatus = 'pendiente') as pendientes,
  (select count(*) from public.constancias where estatus = 'aprobada') as aprobadas,
  (select count(*) from public.constancias where estatus = 'rechazada') as rechazadas,
  (select count(*) from public.talleres) as talleres,
  (select count(*) from public.taller_participantes) as participantes;
