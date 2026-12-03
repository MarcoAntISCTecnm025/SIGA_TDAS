# Usuarios iniciales · SIGA

Alta manual en **Authentication → Users → Add user**.
Marcar **Auto Confirm User** y pegar el JSON en **User Metadata**.
Contraseña temporal de 8+ caracteres; se cambia después desde la app.

> La cobertura de un tutor no se almacena en la base. Se aplica al crear cada
> alumno, asignando `tutor_id` según la tabla del punto 3.

## 1. Coordinador

| Nombre | Correo propuesto |
|---|---|
| Christopher Cedillo | christopher.cedillo@tecnm.mx |

```json
{"nombre":"Christopher Cedillo","rol":"coordinador"}
```

## 2. Tutores

| Nombre | Correo propuesto | Cobertura |
|---|---|---|
| Cynthia Edith López | cynthia.lopez@tecnm.mx | Industrial · semestres 1, 3 y 5 |
| Andrea Gonzales | andrea.gonzales@tecnm.mx | Industrial · semestres 7 y 9 |
| Juan Antonio Camacho | juan.camacho@tecnm.mx | Gestión Empresarial · semestres 1, 3, 5, 7 y 9 |
| Sayra de Santiago | sayra.santiago@tecnm.mx | Sistemas Computacionales · semestres 1, 3, 5, 7 y 9 |

```json
{"nombre":"Cynthia Edith López","rol":"tutor"}
```

```json
{"nombre":"Andrea Gonzales","rol":"tutor"}
```

```json
{"nombre":"Juan Antonio Camacho","rol":"tutor"}
```

```json
{"nombre":"Sayra de Santiago","rol":"tutor"}
```

Los correos son una propuesta de convención; se ajustan al institucional real.
Deben ser únicos. El campo `telefono` es opcional.

## 3. Asignación de tutor por alumno

| Carrera | Semestre | Tutor |
|---|---|---|
| Ingeniería Industrial | 1, 3, 5 | Cynthia Edith López |
| Ingeniería Industrial | 7, 9 | Andrea Gonzales |
| Gestión Empresarial | 1, 3, 5, 7, 9 | Juan Antonio Camacho |
| Ingeniería en Sistemas Computacionales | 1, 3, 5, 7, 9 | Sayra de Santiago |

## 4. Alumnos

Plantilla (sustituir los cuatro valores):

```json
{"nombre":"Nombre del alumno","rol":"alumno","matricula":"22151234",
 "carrera":"Ingeniería Industrial","semestre":"3",
 "tutor_id":"<uuid-del-tutor>"}
```

Ejemplos por carrera:

```json
{"nombre":"Alumno de Industrial 3","rol":"alumno","matricula":"22151001",
 "carrera":"Ingeniería Industrial","semestre":"3",
 "tutor_id":"<uuid-cynthia>"}
```

```json
{"nombre":"Alumno de Industrial 7","rol":"alumno","matricula":"22151002",
 "carrera":"Ingeniería Industrial","semestre":"7",
 "tutor_id":"<uuid-andrea>"}
```

```json
{"nombre":"Alumno de Gestión 5","rol":"alumno","matricula":"22151003",
 "carrera":"Gestión Empresarial","semestre":"5",
 "tutor_id":"<uuid-juan>"}
```

```json
{"nombre":"Alumno de Sistemas 5","rol":"alumno","matricula":"22151004",
 "carrera":"Ingeniería en Sistemas Computacionales","semestre":"5",
 "tutor_id":"<uuid-sayra>"}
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
