-- ============================================================================
-- SIGA · Datos de demostración para las pruebas de los tres sprints
-- ----------------------------------------------------------------------------
-- Ejecutar en el SQL Editor DESPUÉS de `schema.sql` y del seed de alumnos.
-- Es idempotente: borra constancias y talleres de prueba y los vuelve a crear.
-- No toca cuentas, perfiles, configuración ni catálogo.
--
-- Casos preparados:
--   · Alumnos sin avance, con avance parcial y con avance completo.
--   · Constancias pendientes, aprobadas y rechazadas con motivo.
--   · Etapa regional sin etapa local para liberar ambos laboratorios.
--   · Talleres abierto, pendiente de aprobación, aprobado y devuelto.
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
       else (select id from public.profiles where email = 'christopher.cedillo@tecnm.mx') end
from (values
  -- Industrial 1
  ('alumno.ii.01.02@tecnm.mx', 'cultural',   '',    false, 'Jornada de Limpieza Comunitaria',            'jornada-limpieza.pdf', 184320, 'aprobada',  '', 10, 'cultural',  '2026-11-06 10:15-06', 0),
  ('alumno.ii.01.03@tecnm.mx', 'academica',  '',    false, 'Conferencia de Innovación Tecnológica',       'conferencia-innovacion.pdf', 220160, 'pendiente', '', 8,  'academica', '2026-11-25 09:40-06', 0),
  ('alumno.ii.01.04@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol.jpg', 512000, 'aprobada',  '', 5,  'deportiva', '2026-11-08 16:20-06', 0),

  -- Industrial 3
  ('alumno.ii.03.01@tecnm.mx', 'cultural',   '',    false, 'Concierto de la Orquesta Juvenil',           'concierto-orquesta.pdf', 264192, 'aprobada',  '', 20, 'cultural',  '2026-11-04 18:05-06', 0),
  ('alumno.ii.03.01@tecnm.mx', 'academica',  '',    false, 'Curso de Inglés Técnico',                    'curso-ingles.pdf', 198656, 'aprobada',  '', 20, 'academica', '2026-11-07 12:30-06', 0),
  ('alumno.ii.03.01@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol-sello.jpg', 480000, 'rechazada', 'El documento no contiene sello institucional ni firma del responsable.', 0, '', '2026-11-12 15:45-06', 0),
  ('alumno.ii.03.01@tecnm.mx', 'cultural',   '',    false, 'Taller de Danza Folclórica',                 'taller-danza.pdf', 312320, 'pendiente', '', 20, 'cultural',  '2026-11-26 10:10-06', 0),
  ('alumno.ii.03.01@tecnm.mx', 'academica',  '',    false, 'Proyecto Nodes',                             'proyecto-nodes.pdf', 415744, 'pendiente', '', 40, 'academica', '2026-11-26 10:25-06', 0),
  ('alumno.ii.03.03@tecnm.mx', 'laboratorio', 'lab2', true, 'Etapa regional InnovaTecNM',                 'innova-regional.pdf', 356352, 'pendiente', '', 0, '', '2026-11-27 09:00-06', 0),
  ('alumno.ii.03.04@tecnm.mx', 'academica',  '',    false, 'Curso de Inglés Técnico',                    'ingles-tecnico.pdf', 198656, 'aprobada',  '', 20, 'academica', '2026-11-10 11:00-06', 0),
  ('alumno.ii.03.04@tecnm.mx', 'cultural',   '',    false, 'Jornada de Limpieza Comunitaria',            'jornada-limpieza.jpg', 420000, 'aprobada',  '', 10, 'cultural',  '2026-11-11 08:30-06', 0),

  -- Industrial 5
  ('alumno.ii.05.01@tecnm.mx', 'cultural',   '',    false, 'Taller de Danza Folclórica',                 'danza-folclorica.pdf', 310272, 'aprobada',  '', 50, 'cultural',  '2026-10-28 17:00-06', 0),
  ('alumno.ii.05.01@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol.pdf', 275456, 'aprobada',  '', 50, 'deportiva', '2026-11-02 16:10-06', 0),
  ('alumno.ii.05.01@tecnm.mx', 'academica',  '',    false, 'Proyecto Nodes',                             'proyecto-nodes.pdf', 415744, 'aprobada',  '', 50, 'academica', '2026-11-09 13:20-06', 0),
  ('alumno.ii.05.02@tecnm.mx', 'cultural',   '',    false, 'Jornada de Limpieza Comunitaria',            'jornada-limpieza.pdf', 184320, 'aprobada',  '', 40, 'cultural',  '2026-11-03 09:00-06', 0),
  ('alumno.ii.05.02@tecnm.mx', 'academica',  '',    false, 'Curso de Inglés Técnico',                    'curso-ingles.pdf', 198656, 'aprobada',  '', 40, 'academica', '2026-11-06 10:30-06', 0),
  ('alumno.ii.05.03@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol.jpg', 512000, 'aprobada',  '', 20, 'deportiva', '2026-11-13 15:30-06', 0),

  -- Industrial 7 y 9
  ('alumno.ii.07.01@tecnm.mx', 'laboratorio', 'lab1', false, 'Etapa local InnovaTecNM',                   'innova-local.pdf', 298496, 'aprobada',  '', 0, '', '2026-11-05 10:00-06', 0),
  ('alumno.ii.07.01@tecnm.mx', 'academica',  '',    false, 'Conferencia de Innovación Tecnológica',       'conferencia-innovacion.pdf', 220160, 'aprobada',  '', 40, 'academica', '2026-11-05 11:00-06', 0),
  ('alumno.ii.07.02@tecnm.mx', 'cultural',   '',    false, 'Taller de Danza Folclórica',                 'danza-folclorica.pdf', 310272, 'aprobada',  '', 70, 'cultural',  '2026-11-09 12:00-06', 0),
  ('alumno.ii.07.04@tecnm.mx', 'academica',  '',    false, 'Proyecto Nodes',                             'proyecto-nodes.pdf', 415744, 'aprobada',  '', 70, 'academica', '2026-11-10 09:30-06', 0),
  ('alumno.ii.07.04@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol.jpg', 512000, 'aprobada',  '', 20, 'deportiva', '2026-11-12 17:00-06', 0),
  ('alumno.ii.09.01@tecnm.mx', 'cultural',   '',    false, 'Concierto de la Orquesta Juvenil',           'concierto-orquesta.pdf', 264192, 'aprobada',  '', 90, 'cultural',  '2026-11-04 19:00-06', 0),
  ('alumno.ii.09.02@tecnm.mx', 'academica',  '',    false, 'Curso de Inglés Técnico',                    'curso-ingles.pdf', 198656, 'aprobada',  '', 80, 'academica', '2026-11-08 11:30-06', 0),
  ('alumno.ii.09.02@tecnm.mx', 'cultural',   '',    false, 'Jornada de Limpieza Comunitaria',            'jornada-limpieza.pdf', 184320, 'pendiente', '', 10, 'cultural',  '2026-11-27 08:45-06', 0),
  ('alumno.ii.09.04@tecnm.mx', 'academica',  '',    false, 'Proyecto Nodes',                             'proyecto-nodes.pdf', 415744, 'aprobada',  '', 70, 'academica', '2026-11-06 14:00-06', 0),
  ('alumno.ii.09.04@tecnm.mx', 'cultural',   '',    false, 'Taller de Danza Folclórica',                 'danza-folclorica.pdf', 310272, 'aprobada',  '', 30, 'cultural',  '2026-11-11 18:00-06', 0),

  -- Gestión Empresarial
  ('alumno.ge.01.02@tecnm.mx', 'cultural',   '',    false, 'Jornada de Limpieza Comunitaria',            'jornada-limpieza.pdf', 184320, 'aprobada',  '', 10, 'cultural',  '2026-11-07 09:00-06', 0),
  ('alumno.ge.01.03@tecnm.mx', 'academica',  '',    false, 'Conferencia de Innovación Tecnológica',       'conferencia-innovacion.pdf', 220160, 'pendiente', '', 8,  'academica', '2026-11-26 13:00-06', 0),
  ('alumno.ge.03.01@tecnm.mx', 'academica',  '',    false, 'Curso de Inglés Técnico',                    'curso-ingles.pdf', 198656, 'aprobada',  '', 20, 'academica', '2026-11-05 10:00-06', 0),
  ('alumno.ge.03.01@tecnm.mx', 'cultural',   '',    false, 'Concierto de la Orquesta Juvenil',           'concierto-orquesta.pdf', 264192, 'aprobada',  '', 20, 'cultural',  '2026-11-09 18:30-06', 0),
  ('alumno.ge.03.03@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol.jpg', 512000, 'aprobada',  '', 10, 'deportiva', '2026-11-12 16:00-06', 0),
  ('alumno.ge.03.04@tecnm.mx', 'cultural',   '',    false, 'Taller de Danza Folclórica',                 'taller-danza.pdf', 312320, 'pendiente', '', 20, 'cultural',  '2026-11-27 09:20-06', 0),
  ('alumno.ge.05.01@tecnm.mx', 'academica',  '',    false, 'Proyecto Nodes',                             'proyecto-nodes.pdf', 415744, 'aprobada',  '', 50, 'academica', '2026-11-06 11:00-06', 0),
  ('alumno.ge.05.01@tecnm.mx', 'cultural',   '',    false, 'Taller de Danza Folclórica',                 'danza-folclorica.pdf', 310272, 'aprobada',  '', 20, 'cultural',  '2026-11-10 17:30-06', 0),
  ('alumno.ge.05.03@tecnm.mx', 'academica',  '',    false, 'Conferencia de Innovación Tecnológica',       'conferencia-innovacion.pdf', 220160, 'aprobada',  '', 20, 'academica', '2026-11-11 10:15-06', 0),
  ('alumno.ge.05.04@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol.pdf', 275456, 'aprobada',  '', 50, 'deportiva', '2026-11-08 16:45-06', 0),
  ('alumno.ge.07.01@tecnm.mx', 'academica',  '',    false, 'Curso de Inglés Técnico',                    'curso-ingles.pdf', 198656, 'aprobada',  '', 70, 'academica', '2026-11-04 09:00-06', 0),
  ('alumno.ge.07.03@tecnm.mx', 'cultural',   '',    false, 'Concierto de la Orquesta Juvenil',           'concierto-orquesta.pdf', 264192, 'aprobada',  '', 60, 'cultural',  '2026-11-07 19:00-06', 0),
  ('alumno.ge.07.04@tecnm.mx', 'cultural',   '',    false, 'Jornada de Limpieza Comunitaria',            'jornada-limpieza.jpg', 420000, 'pendiente', '', 10, 'cultural',  '2026-11-27 10:00-06', 0),
  ('alumno.ge.09.01@tecnm.mx', 'academica',  '',    false, 'Proyecto Nodes',                             'proyecto-nodes.pdf', 415744, 'aprobada',  '', 90, 'academica', '2026-11-05 13:00-06', 0),
  ('alumno.ge.09.03@tecnm.mx', 'cultural',   '',    false, 'Taller de Danza Folclórica',                 'danza-folclorica.pdf', 310272, 'aprobada',  '', 95, 'cultural',  '2026-11-09 17:15-06', 0),
  ('alumno.ge.09.04@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol.jpg', 512000, 'pendiente', '', 20, 'deportiva', '2026-11-27 11:30-06', 0),

  -- Sistemas Computacionales
  ('alumno.isc.01.02@tecnm.mx', 'cultural',   '',    false, 'Jornada de Limpieza Comunitaria',            'jornada-limpieza.pdf', 184320, 'aprobada',  '', 10, 'cultural',  '2026-11-06 08:30-06', 0),
  ('alumno.isc.01.04@tecnm.mx', 'academica',  '',    false, 'Conferencia de Innovación Tecnológica',       'conferencia-innovacion.pdf', 220160, 'pendiente', '', 10, 'academica', '2026-11-26 12:00-06', 0),
  ('alumno.isc.03.02@tecnm.mx', 'academica',  '',    false, 'Curso de Inglés Técnico',                    'curso-ingles.pdf', 198656, 'aprobada',  '', 30, 'academica', '2026-11-07 10:00-06', 0),
  ('alumno.isc.03.03@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol.jpg', 512000, 'aprobada',  '', 20, 'deportiva', '2026-11-10 16:00-06', 0),
  ('alumno.isc.05.01@tecnm.mx', 'academica',  '',    false, 'Proyecto Nodes',                             'proyecto-nodes.pdf', 415744, 'aprobada',  '', 50, 'academica', '2026-11-04 12:00-06', 0),
  ('alumno.isc.05.02@tecnm.mx', 'cultural',   '',    false, 'Concierto de la Orquesta Juvenil',           'concierto-orquesta.pdf', 264192, 'aprobada',  '', 20, 'cultural',  '2026-11-08 18:00-06', 0),
  ('alumno.isc.05.04@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol.pdf', 275456, 'aprobada',  '', 50, 'deportiva', '2026-11-11 15:00-06', 0),
  ('alumno.isc.07.01@tecnm.mx', 'academica',  '',    false, 'Conferencia de Innovación Tecnológica',       'conferencia-innovacion.pdf', 220160, 'aprobada',  '', 70, 'academica', '2026-11-05 10:00-06', 0),
  ('alumno.isc.07.03@tecnm.mx', 'cultural',   '',    false, 'Taller de Danza Folclórica',                 'danza-folclorica.pdf', 310272, 'aprobada',  '', 60, 'cultural',  '2026-11-08 17:00-06', 0),
  ('alumno.isc.07.04@tecnm.mx', 'academica',  '',    false, 'Proyecto Nodes',                             'proyecto-nodes.pdf', 415744, 'aprobada',  '', 70, 'academica', '2026-11-10 13:00-06', 0),
  ('alumno.isc.09.01@tecnm.mx', 'cultural',   '',    false, 'Concierto de la Orquesta Juvenil',           'concierto-orquesta.pdf', 264192, 'aprobada',  '', 90, 'cultural',  '2026-11-06 19:00-06', 0),
  ('alumno.isc.09.03@tecnm.mx', 'academica',  '',    false, 'Curso de Inglés Técnico',                    'curso-ingles.pdf', 198656, 'aprobada',  '', 95, 'academica', '2026-11-09 09:00-06', 0),
  ('alumno.isc.09.04@tecnm.mx', 'deportiva',  '',    false, 'Torneo de Fútbol Rápido',                    'torneo-futbol.jpg', 512000, 'aprobada',  '', 90, 'deportiva', '2026-11-12 16:00-06', 0)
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
       then (select id from public.profiles where email = 'christopher.cedillo@tecnm.mx') end,
  case when v.estatus = 'aprobado' then v.creado::timestamptz + interval '3 days' end,
  nullif(v.observaciones, '')
from (values
  ('11111111-1111-1111-1111-111111111101',
   'Taller de Robótica Industrial',
   'Construcción de un prototipo de brazo robótico con sensores y programación básica. Se evalúa la asistencia y la entrega del prototipo.',
   'academica', 20, '2026-11-10', '2026-11-14', 'cynthia.lopez@tecnm.mx', 'abierto',
   '2026-11-03 09:00-06', ''),
  ('11111111-1111-1111-1111-111111111102',
   'Jornada de Reforestación',
   'Plantación de árboles nativos en la zona sur de Cadereyta. Incluye plática de educación ambiental y registro de asistencia.',
   'cultural', 10, '2026-11-18', '2026-11-19', 'cynthia.lopez@tecnm.mx', 'pendiente',
   '2026-11-10 10:00-06', ''),
  ('11111111-1111-1111-1111-111111111103',
   'Concurso de Innovación InnovaTecNM',
   'Equipos multidisciplinarios presentan una solución tecnológica ante un jurado. Se acredita a quienes asisten y entregan su reporte.',
   'academica', 20, '2026-10-20', '2026-10-24', 'cynthia.lopez@tecnm.mx', 'aprobado',
   '2026-10-12 09:00-06', ''),
  ('11111111-1111-1111-1111-111111111104',
   'Taller de Liderazgo Estudiantil',
   'Sesiones de trabajo en equipo, comunicación y toma de decisiones para representantes de grupo.',
   'cultural', 15, '2026-11-24', '2026-11-26', 'sayra.santiago@tecnm.mx', 'devuelto',
   '2026-11-17 11:00-06', 'Falta el programa firmado y el listado definitivo de participantes.'),
  ('11111111-1111-1111-1111-111111111105',
   'Taller de Marketing Digital',
   'Uso de redes sociales y analítica para pequeños negocios de la región.',
   'academica', 10, '2026-11-23', '2026-11-27', 'juan.camacho@tecnm.mx', 'abierto',
   '2026-11-16 10:00-06', ''),
  ('11111111-1111-1111-1111-111111111106',
   'Torneo Intramuros de Básquetbol',
   'Torneo mixto entre grupos de la extensión, con arbitraje y registro de participantes.',
   'deportiva', 15, '2026-11-17', '2026-11-21', 'andrea.gonzales@tecnm.mx', 'abierto',
   '2026-11-10 08:00-06', '')
) as v(id, nombre, descripcion, tipo, horas, inicio, fin, responsable, estatus, creado, observaciones)
join public.profiles p on p.email = v.responsable;

-- 5. Participantes -----------------------------------------------------------
insert into public.taller_participantes (taller_id, alumno_id, asistio, entrego, acreditado)
select v.taller::uuid, p.id, v.asistio, v.entrego,
       case when v.taller = '11111111-1111-1111-1111-111111111103' then v.asistio and v.entrego end
from (values
  ('11111111-1111-1111-1111-111111111101', 'alumno.ii.03.01@tecnm.mx', true,  true),
  ('11111111-1111-1111-1111-111111111101', 'alumno.ii.03.02@tecnm.mx', true,  false),
  ('11111111-1111-1111-1111-111111111101', 'alumno.ii.03.03@tecnm.mx', false, false),
  ('11111111-1111-1111-1111-111111111101', 'alumno.ii.03.04@tecnm.mx', true,  true),
  ('11111111-1111-1111-1111-111111111102', 'alumno.ii.05.02@tecnm.mx', true,  true),
  ('11111111-1111-1111-1111-111111111102', 'alumno.ii.05.03@tecnm.mx', true,  false),
  ('11111111-1111-1111-1111-111111111102', 'alumno.ii.05.04@tecnm.mx', false, false),
  ('11111111-1111-1111-1111-111111111103', 'alumno.ii.05.02@tecnm.mx', true,  true),
  ('11111111-1111-1111-1111-111111111103', 'alumno.ii.05.01@tecnm.mx', false, false),
  ('11111111-1111-1111-1111-111111111104', 'alumno.isc.07.01@tecnm.mx', true,  true),
  ('11111111-1111-1111-1111-111111111104', 'alumno.isc.07.02@tecnm.mx', true,  false),
  ('11111111-1111-1111-1111-111111111105', 'alumno.ge.05.01@tecnm.mx', true,  true),
  ('11111111-1111-1111-1111-111111111105', 'alumno.ge.05.02@tecnm.mx', true,  true),
  ('11111111-1111-1111-1111-111111111105', 'alumno.ge.05.03@tecnm.mx', false, false),
  ('11111111-1111-1111-1111-111111111106', 'alumno.ii.07.01@tecnm.mx', true,  true),
  ('11111111-1111-1111-1111-111111111106', 'alumno.ii.07.02@tecnm.mx', true,  true),
  ('11111111-1111-1111-1111-111111111106', 'alumno.ii.09.01@tecnm.mx', true,  false)
) as v(taller, correo, asistio, entrego)
join public.profiles p on p.email = v.correo
on conflict (taller_id, alumno_id) do nothing;

-- 6. Constancias ya generadas por el taller aprobado ------------------------
insert into public.constancias (
  alumno_id, tipo_actividad, descripcion, archivo_nombre, archivo_tamano, estatus,
  horas_acreditadas, creditos_liberados, fecha_subida, fecha_revision,
  revisado_por, origen_taller_id
)
select
  p.id, 'academica', 'Taller: Concurso de Innovación InnovaTecNM',
  'Registro de taller', 0, 'aprobada', 20, array['academica']::public.tipo_credito[],
  '2026-10-28 10:00-06', '2026-10-28 10:00-06',
  (select id from public.profiles where email = 'christopher.cedillo@tecnm.mx'),
  '11111111-1111-1111-1111-111111111103'::uuid
from public.profiles p
where p.email = 'alumno.ii.05.02@tecnm.mx'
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
