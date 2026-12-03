-- ============================================================================
-- SIGA · Sistema de Seguimiento de Actividades Complementarias y Laboratorios
-- TecNM Campus Querétaro — Extensión Cadereyta
--
-- Esquema de PostgreSQL / Supabase.
-- Ejecutar completo en el SQL Editor de un proyecto NUEVO de Supabase
-- (Database > SQL Editor > New query > Run).
--
-- Contenido:
--   1. Tipos enumerados
--   2. Tablas y restricciones
--   3. Índices
--   4. Funciones auxiliares (rol, coordinador, tutor)
--   5. Trigger de perfiles para Supabase Auth
--   6. Row Level Security (RN-08, RN-10, RN-11)
--   7. Bucket privado de constancias y políticas de Storage
--   8. RPC aprobar_taller (HU-11, sin duplicados)
--   9. Configuración inicial y catálogo de ejemplo
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Tipos enumerados
-- ----------------------------------------------------------------------------
do $$
begin
  create type public.rol_usuario as enum ('alumno', 'tutor', 'coordinador');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.tipo_credito as enum ('cultural', 'deportiva', 'academica');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.tipo_actividad as enum ('cultural', 'deportiva', 'academica', 'laboratorio');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.estatus_constancia as enum ('pendiente', 'aprobada', 'rechazada');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.estatus_taller as enum ('abierto', 'pendiente', 'aprobado', 'devuelto');
exception when duplicate_object then null;
end $$;

-- ----------------------------------------------------------------------------
-- 2. Tablas
-- ----------------------------------------------------------------------------

-- Perfil público de cada cuenta de Supabase Auth.
-- El id es el mismo UUID de auth.users (no se crea un usuario aparte).
create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  nombre          text not null check (char_length(trim(nombre)) between 3 and 120),
  email           text not null unique,
  rol             public.rol_usuario not null default 'alumno',
  matricula       text unique,
  carrera         text,
  semestre        smallint check (semestre is null or semestre between 1 and 12),
  tutor_id        uuid references public.profiles (id) on delete set null,
  telefono        text,
  activo          boolean not null default true,
  creado_en       timestamptz not null default now(),
  ultimo_acceso   timestamptz,
  constraint alumno_datos_requeridos check (
    rol <> 'alumno'
    or (matricula is not null and carrera is not null and semestre is not null)
  ),
  constraint alumno_no_es_su_tutor check (tutor_id is null or tutor_id <> id)
);

comment on table public.profiles is
  'Perfiles institucionales. Las cuentas las crea únicamente el coordinador (RN-10).';
comment on column public.profiles.activo is
  'Baja lógica: nunca se elimina el historial académico (RN-11).';

-- Evidencias subidas por el alumno y constancias generadas por talleres.
create table if not exists public.constancias (
  id                     uuid primary key default gen_random_uuid(),
  alumno_id              uuid not null references public.profiles (id) on delete cascade,
  tipo_actividad         public.tipo_actividad not null,
  laboratorio            text check (laboratorio in ('lab1', 'lab2')),
  liberar_laboratorio1   boolean not null default false,
  descripcion            text not null check (char_length(trim(descripcion)) between 3 and 300),
  archivo_nombre         text not null,
  archivo_tamano         bigint not null default 0 check (archivo_tamano >= 0),
  archivo_path           text,
  estatus                public.estatus_constancia not null default 'pendiente',
  motivo_rechazo         text,
  horas_acreditadas      integer check (horas_acreditadas is null or horas_acreditadas >= 0),
  creditos_liberados     public.tipo_credito[] not null default '{}',
  fecha_subida           timestamptz not null default now(),
  fecha_revision         timestamptz,
  revisado_por           uuid references public.profiles (id) on delete set null,
  origen_taller_id       uuid,
  constraint laboratorio_valido check (
    tipo_actividad <> 'laboratorio' or laboratorio is not null
  ),
  constraint rechazo_con_motivo check (
    estatus <> 'rechazada' or char_length(trim(coalesce(motivo_rechazo, ''))) >= 5
  )
);

comment on table public.constancias is
  'Historial de constancias. La aprobación de una etapa regional libera ambos laboratorios (RN-04).';

-- Talleres creados por tutores. El coordinador los aprueba o devuelve (HU-09 a HU-11).
create table if not exists public.talleres (
  id                uuid primary key default gen_random_uuid(),
  nombre            text not null check (char_length(trim(nombre)) between 3 and 150),
  descripcion       text not null check (char_length(trim(descripcion)) between 10 and 1000),
  tipo_credito      public.tipo_credito not null,
  horas             integer not null check (horas > 0 and horas <= 500),
  fecha_inicio      date not null,
  fecha_fin         date not null,
  responsable_id    uuid not null references public.profiles (id),
  estatus           public.estatus_taller not null default 'abierto',
  creado_en         timestamptz not null default now(),
  aprobado_por      uuid references public.profiles (id) on delete set null,
  fecha_aprobacion  timestamptz,
  observaciones     text,
  constraint fechas_taller_validas check (fecha_fin >= fecha_inicio),
  constraint aprobacion_coherente check (
    estatus <> 'aprobado' or (aprobado_por is not null and fecha_aprobacion is not null)
  ),
  constraint devolucion_con_observaciones check (
    estatus <> 'devuelto' or char_length(trim(coalesce(observaciones, ''))) >= 5
  )
);

-- Participantes de cada taller (cualquier carrera o semestre, HU-10).
create table if not exists public.taller_participantes (
  taller_id   uuid not null references public.talleres (id) on delete cascade,
  alumno_id   uuid not null references public.profiles (id) on delete cascade,
  asistio     boolean not null default false,
  entrego     boolean not null default false,
  acreditado  boolean,
  primary key (taller_id, alumno_id)
);

-- Fila única de configuración institucional (HU-03).
create table if not exists public.configuracion (
  id                    smallint primary key default 1 check (id = 1),
  horas_por_credito     integer not null default 50 check (horas_por_credito > 0),
  minimos_por_semestre  jsonb not null default
    '{"1": 10, "3": 30, "5": 50, "7": 70, "9": 90}'::jsonb,
  actualizado_en        timestamptz not null default now()
);

comment on table public.configuracion is
  'Reglas vigentes. Cambiarlas no altera constancias ya aprobadas (HU-03).';

-- Catálogo sugerido de actividades complementarias.
create table if not exists public.catalogo_actividades (
  id           uuid primary key default gen_random_uuid(),
  nombre       text not null check (char_length(trim(nombre)) between 3 and 150),
  tipo         public.tipo_credito not null,
  horas        integer not null check (horas > 0),
  activa       boolean not null default true,
  creado_en    timestamptz not null default now()
);

-- La constancia generada por un taller apunta al taller que la originó.
alter table public.constancias
  drop constraint if exists constancias_origen_taller_id_fkey;
alter table public.constancias
  add constraint constancias_origen_taller_id_fkey
  foreign key (origen_taller_id) references public.talleres (id) on delete set null;

-- ----------------------------------------------------------------------------
-- 3. Índices
-- ----------------------------------------------------------------------------
create index if not exists idx_profiles_tutor on public.profiles (tutor_id);
create index if not exists idx_profiles_rol_activo on public.profiles (rol, activo);
create index if not exists idx_constancias_alumno on public.constancias (alumno_id, fecha_subida desc);
create index if not exists idx_constancias_estatus on public.constancias (estatus, fecha_subida desc);
create index if not exists idx_talleres_responsable on public.talleres (responsable_id, creado_en desc);
create index if not exists idx_talleres_estatus on public.talleres (estatus);
create index if not exists idx_participantes_alumno on public.taller_participantes (alumno_id);

-- RN-05 / HU-11: un alumno no puede recibir dos constancias por el mismo taller.
create unique index if not exists uq_constancia_origen_taller
  on public.constancias (alumno_id, origen_taller_id)
  where origen_taller_id is not null;

-- ----------------------------------------------------------------------------
-- 4. Funciones auxiliares
-- ----------------------------------------------------------------------------
create or replace function public.rol_actual()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select rol::text from public.profiles where id = auth.uid();
$$;

create or replace function public.es_coordinador()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and rol = 'coordinador' and activo
  );
$$;

create or replace function public.es_tutor_de(p_alumno uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = p_alumno and tutor_id = auth.uid()
  );
$$;

create or replace function public.es_mi_tutor(p_perfil uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and tutor_id = p_perfil
  );
$$;

-- Registra el último acceso sin conceder permiso de edición sobre el perfil.
create or replace function public.registrar_acceso()
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles
  set ultimo_acceso = now()
  where id = auth.uid();
$$;

revoke all on function public.rol_actual() from public, anon;
revoke all on function public.es_coordinador() from public, anon;
revoke all on function public.es_tutor_de(uuid) from public, anon;
revoke all on function public.es_mi_tutor(uuid) from public, anon;
revoke all on function public.registrar_acceso() from public, anon;

grant execute on function public.rol_actual() to authenticated;
grant execute on function public.es_coordinador() to authenticated;
grant execute on function public.es_tutor_de(uuid) to authenticated;
grant execute on function public.es_mi_tutor(uuid) to authenticated;
grant execute on function public.registrar_acceso() to authenticated;

-- ----------------------------------------------------------------------------
-- 5. Alta automática de perfiles desde Supabase Auth
-- ----------------------------------------------------------------------------
-- Las cuentas se crean con la Edge Function `admin-usuarios` usando la
-- service_role. Este trigger replica los metadatos en public.profiles.
-- Si faltan datos o un metadato es inválido, no bloquea el alta de la cuenta:
-- registra un aviso y el perfil se completa después desde la app.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rol public.rol_usuario;
begin
  v_rol := case
    when new.raw_user_meta_data ->> 'rol' in ('alumno', 'tutor', 'coordinador')
      then (new.raw_user_meta_data ->> 'rol')::public.rol_usuario
    else 'alumno'
  end;

  begin
    insert into public.profiles (
      id, nombre, email, rol, matricula, carrera, semestre, tutor_id, telefono
    )
    values (
      new.id,
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''), split_part(new.email, '@', 1)),
      new.email,
      v_rol,
      nullif(trim(new.raw_user_meta_data ->> 'matricula'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'carrera'), ''),
      nullif(new.raw_user_meta_data ->> 'semestre', '')::smallint,
      nullif(new.raw_user_meta_data ->> 'tutor_id', '')::uuid,
      nullif(trim(new.raw_user_meta_data ->> 'telefono'), '')
    )
    on conflict (id) do nothing;
  exception
    when others then
      raise warning 'handle_new_user: perfil no creado para % (%): %',
        new.email, new.id, sqlerrm;
  end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 6. Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.constancias enable row level security;
alter table public.talleres enable row level security;
alter table public.taller_participantes enable row level security;
alter table public.configuracion enable row level security;
alter table public.catalogo_actividades enable row level security;

-- ---------------------------- profiles -------------------------------------
drop policy if exists profiles_select_propio on public.profiles;
create policy profiles_select_propio on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists profiles_select_coordinador on public.profiles;
create policy profiles_select_coordinador on public.profiles
  for select to authenticated
  using (public.es_coordinador());

-- El tutor consulta a sus tutorados y el directorio para armar talleres.
drop policy if exists profiles_select_tutor on public.profiles;
create policy profiles_select_tutor on public.profiles
  for select to authenticated
  using (public.rol_actual() = 'tutor');

-- El alumno puede ver los datos de su tutor asignado.
drop policy if exists profiles_select_mi_tutor on public.profiles;
create policy profiles_select_mi_tutor on public.profiles
  for select to authenticated
  using (public.es_mi_tutor(id));

drop policy if exists profiles_update_coordinador on public.profiles;
create policy profiles_update_coordinador on public.profiles
  for update to authenticated
  using (public.es_coordinador())
  with check (public.es_coordinador());

drop policy if exists profiles_insert_coordinador on public.profiles;
create policy profiles_insert_coordinador on public.profiles
  for insert to authenticated
  with check (public.es_coordinador());

-- --------------------------- constancias -----------------------------------
drop policy if exists constancias_select_propia on public.constancias;
create policy constancias_select_propia on public.constancias
  for select to authenticated
  using (alumno_id = auth.uid());

drop policy if exists constancias_select_coordinador on public.constancias;
create policy constancias_select_coordinador on public.constancias
  for select to authenticated
  using (public.es_coordinador());

drop policy if exists constancias_select_tutor on public.constancias;
create policy constancias_select_tutor on public.constancias
  for select to authenticated
  using (public.es_tutor_de(alumno_id));

-- El alumno solo puede subir evidencias nuevas, siempre en revisión.
drop policy if exists constancias_insert_alumno on public.constancias;
create policy constancias_insert_alumno on public.constancias
  for insert to authenticated
  with check (
    alumno_id = auth.uid()
    and public.rol_actual() = 'alumno'
    and estatus = 'pendiente'
    and revisado_por is null
    and fecha_revision is null
    and horas_acreditadas is null
    and creditos_liberados = '{}'
    and origen_taller_id is null
  );

-- RN-08: únicamente el coordinador aprueba o rechaza.
drop policy if exists constancias_update_coordinador on public.constancias;
create policy constancias_update_coordinador on public.constancias
  for update to authenticated
  using (public.es_coordinador())
  with check (public.es_coordinador());

-- ----------------------------- talleres ------------------------------------
drop policy if exists talleres_select_coordinador on public.talleres;
create policy talleres_select_coordinador on public.talleres
  for select to authenticated
  using (public.es_coordinador());

drop policy if exists talleres_select_responsable on public.talleres;
create policy talleres_select_responsable on public.talleres
  for select to authenticated
  using (responsable_id = auth.uid());

drop policy if exists talleres_insert_responsable on public.talleres;
create policy talleres_insert_responsable on public.talleres
  for insert to authenticated
  with check (
    public.rol_actual() in ('tutor', 'coordinador')
    and (responsable_id = auth.uid() or public.es_coordinador())
  );

-- El tutor edita mientras el taller siga abierto o devuelto; al cerrarlo
-- solo puede pasarlo a "pendiente" de aprobación. El coordinador todo.
drop policy if exists talleres_update_responsable on public.talleres;
create policy talleres_update_responsable on public.talleres
  for update to authenticated
  using (responsable_id = auth.uid() and estatus in ('abierto', 'devuelto'))
  with check (responsable_id = auth.uid() and estatus in ('abierto', 'devuelto', 'pendiente'));

drop policy if exists talleres_update_coordinador on public.talleres;
create policy talleres_update_coordinador on public.talleres
  for update to authenticated
  using (public.es_coordinador())
  with check (public.es_coordinador());

-- ----------------------- taller_participantes ------------------------------
drop policy if exists participantes_select on public.taller_participantes;
create policy participantes_select on public.taller_participantes
  for select to authenticated
  using (
    alumno_id = auth.uid()
    or public.es_coordinador()
    or exists (
      select 1 from public.talleres t
      where t.id = taller_id and t.responsable_id = auth.uid()
    )
  );

drop policy if exists participantes_insert on public.taller_participantes;
create policy participantes_insert on public.taller_participantes
  for insert to authenticated
  with check (
    public.es_coordinador()
    or exists (
      select 1 from public.talleres t
      where t.id = taller_id
        and t.responsable_id = auth.uid()
        and t.estatus in ('abierto', 'devuelto')
    )
  );

drop policy if exists participantes_update on public.taller_participantes;
create policy participantes_update on public.taller_participantes
  for update to authenticated
  using (
    public.es_coordinador()
    or exists (
      select 1 from public.talleres t
      where t.id = taller_id
        and t.responsable_id = auth.uid()
        and t.estatus in ('abierto', 'devuelto')
    )
  )
  with check (
    public.es_coordinador()
    or exists (
      select 1 from public.talleres t
      where t.id = taller_id
        and t.responsable_id = auth.uid()
        and t.estatus in ('abierto', 'devuelto')
    )
  );

drop policy if exists participantes_delete on public.taller_participantes;
create policy participantes_delete on public.taller_participantes
  for delete to authenticated
  using (
    public.es_coordinador()
    or exists (
      select 1 from public.talleres t
      where t.id = taller_id
        and t.responsable_id = auth.uid()
        and t.estatus in ('abierto', 'devuelto')
    )
  );

-- ------------------------- configuración -----------------------------------
drop policy if exists configuracion_select on public.configuracion;
create policy configuracion_select on public.configuracion
  for select to authenticated using (true);

drop policy if exists configuracion_update on public.configuracion;
create policy configuracion_update on public.configuracion
  for update to authenticated
  using (public.es_coordinador())
  with check (public.es_coordinador());

drop policy if exists catalogo_select on public.catalogo_actividades;
create policy catalogo_select on public.catalogo_actividades
  for select to authenticated using (true);

drop policy if exists catalogo_insert on public.catalogo_actividades;
create policy catalogo_insert on public.catalogo_actividades
  for insert to authenticated
  with check (public.es_coordinador());

drop policy if exists catalogo_update on public.catalogo_actividades;
create policy catalogo_update on public.catalogo_actividades
  for update to authenticated
  using (public.es_coordinador())
  with check (public.es_coordinador());

-- ----------------------------------------------------------------------------
-- 7. Storage: bucket privado de constancias
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'constancias',
  'constancias',
  false,
  5242880, -- 5 MB
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists constancias_storage_insert on storage.objects;
create policy constancias_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'constancias'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.rol_actual() = 'alumno'
  );

drop policy if exists constancias_storage_select on storage.objects;
create policy constancias_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'constancias'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.es_coordinador()
      or exists (
        select 1 from public.profiles p
        where p.id::text = (storage.foldername(name))[1]
          and p.tutor_id = auth.uid()
      )
    )
  );

drop policy if exists constancias_storage_delete on storage.objects;
create policy constancias_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'constancias'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.es_coordinador()
    )
  );

-- ----------------------------------------------------------------------------
-- 8. Aprobar taller y generar constancias (HU-11)
-- ----------------------------------------------------------------------------
create or replace function public.aprobar_taller(
  p_taller_id uuid,
  p_revisor_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_taller public.talleres%rowtype;
  v_revisor uuid := auth.uid();
  v_participante record;
begin
  if not public.es_coordinador() then
    raise exception 'Solo el coordinador académico puede aprobar talleres.'
      using errcode = '42501';
  end if;

  if p_revisor_id is not null and p_revisor_id <> v_revisor then
    raise exception 'El revisor no corresponde a la sesión actual.'
      using errcode = '42501';
  end if;

  select * into v_taller
  from public.talleres
  where id = p_taller_id
  for update;

  if not found then
    raise exception 'El taller ya no existe.' using errcode = 'P0002';
  end if;

  if v_taller.estatus <> 'pendiente' then
    raise exception 'Solo se pueden aprobar talleres pendientes de aprobación.'
      using errcode = '22023';
  end if;

  update public.taller_participantes
  set acreditado = (asistio and entrego)
  where taller_id = p_taller_id;

  -- Genera una constancia por participante acreditado. El índice único
  -- (alumno_id, origen_taller_id) evita duplicados si se reintenta.
  for v_participante in
    select alumno_id
    from public.taller_participantes
    where taller_id = p_taller_id and asistio and entrego
  loop
    insert into public.constancias (
      alumno_id,
      tipo_actividad,
      descripcion,
      archivo_nombre,
      archivo_tamano,
      estatus,
      horas_acreditadas,
      creditos_liberados,
      fecha_subida,
      fecha_revision,
      revisado_por,
      origen_taller_id
    )
    values (
      v_participante.alumno_id,
      v_taller.tipo_credito::text::public.tipo_actividad,
      'Taller: ' || v_taller.nombre,
      'Registro de taller',
      0,
      'aprobada',
      v_taller.horas,
      array[v_taller.tipo_credito],
      now(),
      now(),
      v_revisor,
      v_taller.id
    )
    on conflict (alumno_id, origen_taller_id)
      where origen_taller_id is not null
      do nothing;
  end loop;

  update public.talleres
  set estatus = 'aprobado',
      aprobado_por = v_revisor,
      fecha_aprobacion = now(),
      observaciones = null
  where id = p_taller_id;
end;
$$;

revoke all on function public.aprobar_taller(uuid, uuid) from public, anon;
grant execute on function public.aprobar_taller(uuid, uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 9. Datos iniciales
-- ----------------------------------------------------------------------------
insert into public.configuracion (id, horas_por_credito, minimos_por_semestre)
values (
  1,
  50,
  '{"1": 10, "3": 30, "5": 50, "7": 70, "9": 90}'::jsonb
)
on conflict (id) do nothing;

insert into public.catalogo_actividades (nombre, tipo, horas)
select * from (values
  ('Conferencia de Innovación Tecnológica', 'academica'::public.tipo_credito, 8),
  ('Torneo de Fútbol Rápido', 'deportiva'::public.tipo_credito, 15),
  ('Taller de Danza Folclórica', 'cultural'::public.tipo_credito, 20),
  ('Curso de Inglés Técnico', 'academica'::public.tipo_credito, 20),
  ('Jornada de Limpieza Comunitaria', 'cultural'::public.tipo_credito, 10),
  ('Proyecto Nodes', 'academica'::public.tipo_credito, 40)
) as actividades(nombre, tipo, horas)
where not exists (select 1 from public.catalogo_actividades);

-- ============================================================================
-- NOTAS DE OPERACIÓN
--
-- 1. Crea las cuentas desde la app (coordinador > Usuarios). Nunca insertes
--    filas directamente en auth.users.
-- 2. Para promover al primer coordinador, crea la cuenta con la Edge Function
--    y después ejecuta:
--       update public.profiles set rol = 'coordinador'
--       where email = 'coordinacion@ejemplo.mx';
-- 3. Despliega la función de administración de usuarios:
--       supabase functions deploy admin-usuarios
-- 4. Mantén el bucket `constancias` como privado. La app genera URLs firmadas
--    de 5 minutos para previsualizar archivos (RN-02).
-- 5. La baja de usuarios es lógica (profiles.activo = false). No se borran
--    constancias ni talleres (RN-11).
-- ============================================================================