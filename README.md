# SIGA · Actividades Complementarias y Laboratorios

Sistema de Seguimiento de Actividades Complementarias y Laboratorios del **TecNM Campus Querétaro — Extensión Cadereyta de Montes**.

Aplicación web responsiva (mobile-first) para que el alumnado suba sus constancias, consulte su avance de créditos y el estado de sus laboratorios; los tutores acompañen a sus tutorados y gestionen talleres; y la coordinación académica administre cuentas, reglas, validaciones, talleres y reportes.

---

## 1. Funcionalidad principal

### Alumno
- Panel con avance por crédito (cultural, deportiva, académica), horas acumuladas y semáforo de riesgo.
- Estado de **Laboratorio 1** y **Laboratorio 2** (InnovaTecNM / Nodes).
- Carga de constancias en PDF/JPG/PNG (máximo 5 MB) con validación previa.
- Historial con estatus **Pendiente / Aprobada / Rechazada** y motivo del rechazo.
- Perfil y tutor asignado.

### Tutor
- Listado de tutorados con búsqueda y filtros (todos, en riesgo, al corriente).
- Expediente de solo lectura: créditos, laboratorios, constancias y constancias rechazadas.
- Creación y edición de talleres, registro de participantes de cualquier carrera/semestre.
- Control de asistencia y entrega, cierre del taller y envío a validación.
- Consulta del resultado (aprobado o devuelto con observaciones).

### Coordinador
- Panel general con indicadores de alumnos, constancias pendientes, talleres y riesgo.
- Bandeja de validación con vista dividida: evidencia, horas, créditos y decisión de aprobar/rechazar.
- Administración de usuarios: alta, edición, cambio de rol, asignación de tutor, baja lógica y restablecimiento de contraseña.
- Reglas de negocio: horas por crédito, mínimos por semestre y catálogo de actividades.
- Aprobación o devolución de talleres; la aprobación genera constancias sin duplicados.
- Reportes filtrables por carrera, semestre y riesgo, con exportación **CSV**.

### Reglas de negocio implementadas
| Regla | Implementación |
| --- | --- |
| RN-01 / RN-02 | Solo PDF, JPG o PNG; máximo 5 MB; bucket privado con URLs firmadas. |
| RN-03 | 50 horas por crédito complementario; 150 horas totales. |
| RN-04 | Aprobar la etapa regional libera ambos laboratorios si hubo participación local. |
| RN-05 | Una constancia no puede acreditar dos veces el mismo crédito. |
| RN-06 | Todo registro nuevo queda **Pendiente** hasta revisión. |
| RN-07 | El rechazo exige motivo visible para el alumno. |
| RN-08 | Solo el coordinador valida constancias y talleres (RLS + UI). |
| RN-09 | Alerta de riesgo contra el mínimo configurado para el semestre. |
| RN-10 | No hay registro público; las cuentas y contraseñas las administra el coordinador. |
| RN-11 | Bajas lógicas: se conserva todo el historial académico. |

Historias de usuario cubiertas: **HU-01 a HU-12** (login, usuarios, reglas, carga y validación de constancias, historial, avance, tutorados, talleres, generación de constancias y reportes).

---

## 2. Stack

- **React 19** + **Vite 8** + **TypeScript**
- **Tailwind CSS 3** con tokens institucionales
- **React Router DOM 7**
- **Supabase** (PostgreSQL, Auth, Storage y Edge Functions)
- **lucide-react** para iconografía
- **oxlint** para análisis estático

Diseño basado en `sistema_de_dise_o_y_gu_a_ui_ux_frontend.md`: color primario `#1B396A`, acento `#0284C7`, fondo `#F8FAFC`, tipografía Inter, objetivos táctiles de 44 px, esqueletos de carga, estados vacíos y notificaciones.

---

## 3. Inicio rápido (modo demostración)

No requiere backend ni variables de entorno.

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`.

> Si no existen `VITE_SUPABASE_URL` ni `VITE_SUPABASE_ANON_KEY`, la aplicación arranca automáticamente en **modo demostración** con datos en memoria.

### Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Alumno | `alumno@ejemplo.mx` | `demo1234` |
| Tutor | `tutor@ejemplo.mx` | `demo1234` |
| Coordinador | `coordinador@ejemplo.mx` | `demo1234` |

El modo demostración incluye 13 usuarios, constancias en distintos estatus, 5 talleres y la configuración de reglas. **Los cambios se conservan solo en memoria**: al recargar la página se restablecen los datos iniciales.

---

## 4. Conexión con Supabase

### 4.1 Crear el proyecto

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Abre **SQL Editor** y ejecuta completo [`supabase/schema.sql`](supabase/schema.sql). El script crea:
   - Tablas `profiles`, `constancias`, `talleres`, `taller_participantes`, `configuracion` y `catalogo_actividades`.
   - Tipos enumerados, restricciones, índices y el índice único que evita constancias duplicadas por taller.
   - Row Level Security para los tres roles.
   - Bucket privado `constancias` con límite de 5 MB y políticas de Storage.
   - RPC `aprobar_taller` y función `registrar_acceso`.
   - Configuración inicial y catálogo de ejemplo.
3. Crea el archivo `.env.local` a partir de `.env.example`:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

4. Reinicia el servidor de desarrollo. La app detectará la configuración y usará Supabase real.

> **Los archivos `supabase/seed-*` son datos ficticios para un proyecto de ejemplo.** No los ejecutes en el proyecto que usarás para la demostración: `seed-datos-demo.sql` borra las constancias y los talleres existentes antes de insertar los de ejemplo.

### 4.2 Crear la primera cuenta de coordinador

Las cuentas se crean desde la interfaz, pero la primera debe existir para poder entrar:

1. En Supabase, ve a **Authentication > Users > Add user** y crea el correo del coordinador con una contraseña.
2. En **SQL Editor** promuévelo:

```sql
update public.profiles
set rol = 'coordinador', nombre = 'Coordinación Académica'
where email = 'coordinacion@ejemplo.mx';
```

3. Inicia sesión en la app y crea al resto de usuarios desde **Usuarios > Nuevo usuario**.

### 4.3 Desplegar la Edge Function de administración

La creación de cuentas y el restablecimiento de contraseñas usan la `service_role`, por lo que viven en una Edge Function y nunca en el navegador.

```bash
supabase login
supabase link --project-ref <tu-project-ref>
supabase functions deploy admin-usuarios
```

La función valida el JWT de quien invoca y comprueba en `profiles` que sea un coordinador activo antes de ejecutar cualquier acción. No requiere secretos adicionales: Supabase inyecta `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`.

Consulta [`supabase/functions/admin-usuarios/index.ts`](supabase/functions/admin-usuarios/index.ts) para el contrato de las acciones `crear` y `restablecer-password`.

---

## 5. Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | No en demo | URL del proyecto de Supabase. |
| `VITE_SUPABASE_ANON_KEY` | No en demo | Clave pública (`anon`) del proyecto. |
| `VITE_DEMO_MODE` | No | `true` fuerza el modo demostración aunque existan credenciales. |

> `.env.local` está ignorado por Git. Nunca publiques la `service_role` en el frontend.

---

## 6. Estructura del proyecto

```
sistema-gestion/
├── public/
├── src/
│   ├── components/
│   │   ├── constancias/      # Tarjetas de constancia reutilizables
│   │   ├── layout/           # Shell, sidebar, topbar, navegación, guardas
│   │   ├── talleres/         # Modal de creación/edición de talleres
│   │   └── ui/               # Botones, tarjetas, badges, modales, toasts…
│   ├── context/              # AuthContext y ToastContext
│   ├── lib/                  # Cliente Supabase, constantes, utilidades
│   ├── pages/
│   │   ├── auth/             # Inicio de sesión
│   │   ├── alumno/           # Panel, subir constancia, historial
│   │   ├── tutor/            # Tutorados, expediente, talleres
│   │   ├── coordinador/      # Panel, validaciones, usuarios, reglas…
│   │   └── errors/           # 403 y 404
│   ├── services/             # Acceso a datos (doble modo demo/Supabase)
│   │   └── demo/             # Semilla y store en memoria
│   ├── types/                # Modelos de dominio
│   ├── App.tsx               # Rutas y protección por rol
│   ├── index.css             # Tokens y estilos base
│   └── main.tsx              # Providers
├── supabase/
│   ├── schema.sql            # Esquema completo, RLS, Storage y RPC
│   ├── seed-alumnos.sql      # Cuentas de ejemplo (datos ficticios)
│   ├── seed-alumnos.mjs      # Alta automatizada de esas cuentas
│   ├── seed-datos-demo.sql   # Constancias y talleres de ejemplo
│   ├── seed-evidencias.mjs   # Evidencias PDF de ejemplo en Storage
│   ├── credenciales-seed.md  # Cuentas de ejemplo y contraseña
│   └── functions/
│       └── admin-usuarios/   # Alta de cuentas y contraseñas (service_role)
├── .env.example
├── tailwind.config.js
└── vite.config.ts
```

### Arquitectura de datos

Los servicios (`src/services`) tienen dos ramas:

- **Modo demostración:** datos en memoria con latencia simulada para mostrar esqueletos.
- **Modo Supabase:** consultas reales, Storage privado y RPC transaccional.

Los mapeadores de `src/services/mappers.ts` convierten las filas `snake_case` de PostgreSQL al modelo `camelCase` de la aplicación.

---

## 7. Rutas

| Rol | Rutas principales |
| --- | --- |
| Público | `/login` |
| Alumno | `/alumno`, `/alumno/constancias`, `/alumno/constancias/nueva`, `/alumno/perfil` |
| Tutor | `/tutor`, `/tutor/tutorados/:id`, `/tutor/talleres`, `/tutor/talleres/:id`, `/tutor/perfil` |
| Coordinador | `/coordinador`, `/coordinador/validaciones`, `/coordinador/usuarios`, `/coordinador/talleres`, `/coordinador/reglas`, `/coordinador/reportes`, `/coordinador/perfil` |

`ProtectedRoute` valida la sesión y el rol; las rutas ajenas redirigen a `/403`.

---

## 8. Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con HMR. |
| `npm run build` | Verificación de tipos y build de producción en `dist/`. |
| `npm run preview` | Sirve el build de producción. |
| `npm run lint` | Análisis estático con oxlint. |
| `npm run typecheck` | Verificación de TypeScript. |
| `npm run seed:alumnos` | Crea las cuentas de ejemplo (datos ficticios). |
| `npm run seed:alumnos:dry` | Muestra lo que haría el alta sin crear cuentas. |

---

## 9. Seguridad y privacidad

- Sin registro público ni recuperación autónoma de contraseña (RN-10).
- Row Level Security en todas las tablas: cada rol ve únicamente lo que le corresponde.
- Los tutores consultan constancias en **solo lectura**; la validación es exclusiva del coordinador (RN-08).
- Bucket `constancias` privado; la app solicita URLs firmadas de 5 minutos.
- La `service_role` solo se usa dentro de la Edge Function, nunca en el cliente.
- Bajas lógicas mediante `profiles.activo = false`; no se elimina historial (RN-11).

---

## 10. Alcance y limitaciones

- El MVP no incluye notificaciones por correo, firma digital ni aplicación móvil nativa.
- La exportación de reportes es **CSV**; PDF queda como mejora opcional (HU-12).
- El modo demostración es para revisión académica y pruebas; no sustituye la configuración de Supabase.
- La contraseña inicial la comparte el coordinador por un medio seguro; el usuario no puede cambiarla por su cuenta en este alcance.

---

## 11. Documentación de referencia

- [`supabase/schema.sql`](supabase/schema.sql): estructura de la base de datos, reglas de acceso y funciones.
- [`supabase/credenciales-seed.md`](supabase/credenciales-seed.md): cuentas temporales para probar el sistema.
- [`supabase/functions/admin-usuarios/index.ts`](supabase/functions/admin-usuarios/index.ts): alta de cuentas y restablecimiento de contraseñas.

---

**TecNM Campus Querétaro · Extensión Cadereyta de Montes**  
Taller de Desarrollo de Aplicaciones y Servicios Web