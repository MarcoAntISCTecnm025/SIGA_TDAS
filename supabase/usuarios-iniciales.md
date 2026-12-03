# Usuarios iniciales — SIGA

> **Datos ficticios.** Los nombres, correos y matrículas de este archivo son
> inventados y no corresponden a personas reales.

Alta manual en **Authentication → Users → Add user**.
Marcar **Auto Confirm User** y pegar el JSON en **User Metadata**.
Contraseña temporal de 8+ caracteres; se cambia después desde la app.

> La cobertura de un tutor no se almacena en la base. Se aplica al crear cada
> alumno, asignando `tutor_id` según la tabla del punto 3.

> Esta guía es la alternativa manual a `supabase/seed-alumnos.sql`. Si ya
> ejecutaste la siembra, no hace falta repetir el alta.

## 1. Coordinación

| Nombre | Correo propuesto |
|---|---|
| Elena Robledo Cárdenas | `coordinacion@ejemplo.mx` |

```json
{"nombre":"Elena Robledo Cárdenas","rol":"coordinador"}
```

## 2. Tutorías

| Nombre | Correo propuesto | Cobertura |
|---|---|---|
| Mauricio Escalante Vidal | `tutor.industrial@ejemplo.mx` | Industrial · semestres 1 y 3 |
| Silvia Ocampo Regalado | `tutor.gestion@ejemplo.mx` | Gestión Empresarial · semestres 1 y 3 |

```json
{"nombre":"Mauricio Escalante Vidal","rol":"tutor"}
```

```json
{"nombre":"Silvia Ocampo Regalado","rol":"tutor"}
```

Los correos son una convención de ejemplo; se ajustan al institucional real.
Deben ser únicos. El campo `telefono` es opcional.

## 3. Asignación de tutor por alumno

| Carrera | Semestre | Tutor |
|---|---|---|
| Industrial | 1 y 3 | Mauricio Escalante Vidal |
| Gestión Empresarial | 1 y 3 | Silvia Ocampo Regalado |

## 4. Alumnos

Plantilla (sustituir los cuatro valores):

```json
{"nombre":"Nombre del alumno","rol":"alumno","matricula":"22150301",
 "carrera":"Industrial","semestre":"3",
 "tutor_id":"<uuid-del-tutor>"}
```

Alumnos de ejemplo:

```json
{"nombre":"Dafne Quintero Salas","rol":"alumno","matricula":"22110101",
 "carrera":"Industrial","semestre":"1","tutor_id":"<uuid-mauricio>"}
```

```json
{"nombre":"Iker Bermúdez Paz","rol":"alumno","matricula":"22110102",
 "carrera":"Industrial","semestre":"1","tutor_id":"<uuid-mauricio>"}
```

```json
{"nombre":"Renata Escamilla Duarte","rol":"alumno","matricula":"22110301",
 "carrera":"Industrial","semestre":"3","tutor_id":"<uuid-mauricio>"}
```

```json
{"nombre":"Ángel Bustamante Rivas","rol":"alumno","matricula":"22110302",
 "carrera":"Industrial","semestre":"3","tutor_id":"<uuid-mauricio>"}
```

```json
{"nombre":"Camila Nájera Solano","rol":"alumno","matricula":"22120101",
 "carrera":"Gestión Empresarial","semestre":"1","tutor_id":"<uuid-silvia>"}
```

```json
{"nombre":"Mateo Lozano Cepeda","rol":"alumno","matricula":"22120102",
 "carrera":"Gestión Empresarial","semestre":"1","tutor_id":"<uuid-silvia>"}
```

```json
{"nombre":"Valeria Arriaga Montiel","rol":"alumno","matricula":"22120301",
 "carrera":"Gestión Empresarial","semestre":"3","tutor_id":"<uuid-silvia>"}
```

```json
{"nombre":"Emilio Pacheco Ferrer","rol":"alumno","matricula":"22120302",
 "carrera":"Gestión Empresarial","semestre":"3","tutor_id":"<uuid-silvia>"}
```

Usar exactamente esos nombres de carrera: los filtros de la app comparan la cadena.

## 5. Verificación

```sql
select rol, count(*) as cuentas
from public.profiles
group by rol
order by rol;

select p.nombre as alumno, p.semestre, p.carrera, t.nombre as tutor
from public.profiles p
left join public.profiles t on t.id = p.tutor_id
where p.rol = 'alumno'
order by p.carrera, p.semestre;
```

El trigger asigna `rol = 'alumno'` si el metadato falta y, sin matrícula,
carrera y semestre, la restricción `alumno_datos_requeridos` hace fallar el alta.
