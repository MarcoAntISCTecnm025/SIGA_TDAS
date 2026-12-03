# Cuentas de ejemplo — SIGA

> **Datos ficticios.** Todos los nombres, correos y matrículas de este archivo
> son inventados y no corresponden a personas reales. Sirven únicamente para
> probar el sistema en un entorno de ejemplo.

Estas cuentas las crea `supabase/seed-alumnos.sql` (o `npm run seed:alumnos`).
Todas usan la misma contraseña temporal: **`Demo2026!siga`**.
En un entorno real, cada persona debe cambiarla en su primer acceso.

> Si todavía no ejecutaste la siembra, estas cuentas no existen y el login fallará.

## Coordinación

| Nombre | Correo |
|---|---|
| Elena Robledo Cárdenas | `coordinacion@ejemplo.mx` |

## Tutorías

| Nombre | Correo | Cobertura |
|---|---|---|
| Mauricio Escalante Vidal | `tutor.industrial@ejemplo.mx` | Industrial, semestres 1 y 3 |
| Silvia Ocampo Regalado | `tutor.gestion@ejemplo.mx` | Gestión Empresarial, semestres 1 y 3 |

## Alumnado

| Carrera | Semestre | Matrícula | Nombre | Correo | Tutor |
|---|---|---|---|---|---|
| Industrial | 1 | `22110101` | Dafne Quintero Salas | `alumno.ii.01.01@ejemplo.mx` | Mauricio Escalante Vidal |
| Industrial | 1 | `22110102` | Iker Bermúdez Paz | `alumno.ii.01.02@ejemplo.mx` | Mauricio Escalante Vidal |
| Industrial | 3 | `22110301` | Renata Escamilla Duarte | `alumno.ii.03.01@ejemplo.mx` | Mauricio Escalante Vidal |
| Industrial | 3 | `22110302` | Ángel Bustamante Rivas | `alumno.ii.03.02@ejemplo.mx` | Mauricio Escalante Vidal |
| Gestión Empresarial | 1 | `22120101` | Camila Nájera Solano | `alumno.ge.01.01@ejemplo.mx` | Silvia Ocampo Regalado |
| Gestión Empresarial | 1 | `22120102` | Mateo Lozano Cepeda | `alumno.ge.01.02@ejemplo.mx` | Silvia Ocampo Regalado |
| Gestión Empresarial | 3 | `22120301` | Valeria Arriaga Montiel | `alumno.ge.03.01@ejemplo.mx` | Silvia Ocampo Regalado |
| Gestión Empresarial | 3 | `22120302` | Emilio Pacheco Ferrer | `alumno.ge.03.02@ejemplo.mx` | Silvia Ocampo Regalado |

## Cómo se arma cada cuenta de alumno

| Campo | Regla | Ejemplo |
|---|---|---|
| Correo | `alumno.<carrera>.<semestre>.<n>@ejemplo.mx` | `alumno.ii.03.01@ejemplo.mx` |
| Matrícula | `22` + clave de carrera + semestre + consecutivo | `22110301` |
| Contraseña | La misma para todas | `Demo2026!siga` |

Claves de carrera: `ii` = Industrial (11), `ge` = Gestión (12), `isc` = Sistemas (13).

## Conteo

- 1 coordinador + 2 tutores + 8 alumnos = 11 cuentas.
- 4 grupos (carrera + semestre) con 2 alumnos cada uno.
- Reparto: Mauricio 4 alumnos, Silvia 4 alumnos.

## Qué muestra cada cuenta

| Cuenta | Estado inicial |
|---|---|
| `alumno.ii.01.01@ejemplo.mx` | Sin constancias: 0 % de avance. |
| `alumno.ii.01.02@ejemplo.mx` | Una constancia aprobada de 20 h. |
| `alumno.ii.03.01@ejemplo.mx` | Dos aprobadas, una pendiente y una rechazada. |
| `alumno.ii.03.02@ejemplo.mx` | Etapa regional aprobada: ambos laboratorios liberados. |
| `alumno.ge.01.01@ejemplo.mx` | Proyecto Nodes y constancia del taller aprobado. |
| `alumno.ge.01.02@ejemplo.mx` | Una constancia pendiente de revisión. |
| `alumno.ge.03.01@ejemplo.mx` | Avance completo: 150 h. |
| `alumno.ge.03.02@ejemplo.mx` | Poco avance y una constancia rechazada. |
