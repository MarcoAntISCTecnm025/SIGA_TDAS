# Credenciales del seed · SIGA

Cuentas que crea `supabase/seed-alumnos.sql` (o `npm run seed:alumnos`).
Todas usan la misma contraseña temporal: **`Siga2026!demo`**
El alumno debe cambiarla después del primer acceso.

> Si todavía no ejecutaste el seed, estas cuentas no existen y el login fallará.

## Coordinador

| Nombre | Correo | Nota |
|---|---|---|
| Christopher Cedillo | `christopher.cedillo@tecnm.mx` | La contraseña es la que definiste al crear la cuenta |

## Tutores

| Nombre | Correo | Contraseña | Cobertura |
|---|---|---|---|
| Cynthia Edith López | `cynthia.lopez@tecnm.mx` | `Siga2026!demo` | Industrial 1, 3 y 5 |
| Andrea Gonzales | `andrea.gonzales@tecnm.mx` | `Siga2026!demo` | Industrial 7 y 9 |
| Juan Antonio Camacho | `juan.camacho@tecnm.mx` | `Siga2026!demo` | Gestión Empresarial 1, 3, 5, 7 y 9 |
| Sayra de Santiago | `sayra.santiago@tecnm.mx` | `Siga2026!demo` | Sistemas Computacionales 1, 3, 5, 7 y 9 |

## Cómo se arma cada cuenta de alumno

| Campo | Regla | Ejemplo |
|---|---|---|
| Correo | `alumno.<carrera>.<semestre>.<n>@tecnm.mx` | `alumno.ii.03.01@tecnm.mx` |
| Matrícula | `22` + clave de carrera + semestre + consecutivo | `22110301` |
| Contraseña | La misma para todas | `Siga2026!demo` |

Claves de carrera: `ii` = Industrial (11), `ge` = Gestión (12), `isc` = Sistemas (13).

## Alumnos

### Ingeniería Industrial

| Semestre | Matrícula | Nombre | Correo | Tutor |
|---|---|---|---|---|
| 1 | `22110101` | Marco Martínez Pérez | `alumno.ii.01.01@tecnm.mx` | Cynthia Edith López |
| 1 | `22110102` | Miguel Torres Mendoza | `alumno.ii.01.02@tecnm.mx` | Cynthia Edith López |
| 1 | `22110103` | Cristhian Ortiz Díaz | `alumno.ii.01.03@tecnm.mx` | Cynthia Edith López |
| 1 | `22110104` | Ana Hernández García | `alumno.ii.01.04@tecnm.mx` | Cynthia Edith López |
| 3 | `22110301` | Luis Flores Vargas | `alumno.ii.03.01@tecnm.mx` | Cynthia Edith López |
| 3 | `22110302` | Fernanda Castillo Gómez | `alumno.ii.03.02@tecnm.mx` | Cynthia Edith López |
| 3 | `22110303` | Diego Sánchez López | `alumno.ii.03.03@tecnm.mx` | Cynthia Edith López |
| 3 | `22110304` | Valeria Rivera Romero | `alumno.ii.03.04@tecnm.mx` | Cynthia Edith López |
| 5 | `22110501` | Emiliano Romero Rivera | `alumno.ii.05.01@tecnm.mx` | Cynthia Edith López |
| 5 | `22110502` | Regina López Sánchez | `alumno.ii.05.02@tecnm.mx` | Cynthia Edith López |
| 5 | `22110503` | Santiago Gómez Castillo | `alumno.ii.05.03@tecnm.mx` | Cynthia Edith López |
| 5 | `22110504` | Camila Vargas Flores | `alumno.ii.05.04@tecnm.mx` | Cynthia Edith López |
| 7 | `22110701` | Mateo García Hernández | `alumno.ii.07.01@tecnm.mx` | Andrea Gonzales |
| 7 | `22110702` | Ximena Díaz Ortiz | `alumno.ii.07.02@tecnm.mx` | Andrea Gonzales |
| 7 | `22110703` | Sebastián Mendoza Torres | `alumno.ii.07.03@tecnm.mx` | Andrea Gonzales |
| 7 | `22110704` | Renata Pérez Martínez | `alumno.ii.07.04@tecnm.mx` | Andrea Gonzales |
| 9 | `22110901` | Alejandro Cruz Morales | `alumno.ii.09.01@tecnm.mx` | Andrea Gonzales |
| 9 | `22110902` | Paola Jiménez Ramírez | `alumno.ii.09.02@tecnm.mx` | Andrea Gonzales |
| 9 | `22110903` | Iván Ramírez Jiménez | `alumno.ii.09.03@tecnm.mx` | Andrea Gonzales |
| 9 | `22110904` | Daniela Morales Cruz | `alumno.ii.09.04@tecnm.mx` | Andrea Gonzales |

### Gestión Empresarial

| Semestre | Matrícula | Nombre | Correo | Tutor |
|---|---|---|---|---|
| 1 | `22120101` | Rodrigo Martínez Pérez | `alumno.ge.01.01@tecnm.mx` | Juan Antonio Camacho |
| 1 | `22120102` | Mariana Torres Mendoza | `alumno.ge.01.02@tecnm.mx` | Juan Antonio Camacho |
| 1 | `22120103` | Emmanuel Ortiz Díaz | `alumno.ge.01.03@tecnm.mx` | Juan Antonio Camacho |
| 1 | `22120104` | Lucía Hernández García | `alumno.ge.01.04@tecnm.mx` | Juan Antonio Camacho |
| 3 | `22120301` | Jorge Flores Vargas | `alumno.ge.03.01@tecnm.mx` | Juan Antonio Camacho |
| 3 | `22120302` | Andrea Castillo Gómez | `alumno.ge.03.02@tecnm.mx` | Juan Antonio Camacho |
| 3 | `22120303` | Óscar Sánchez López | `alumno.ge.03.03@tecnm.mx` | Juan Antonio Camacho |
| 3 | `22120304` | Natalia Rivera Romero | `alumno.ge.03.04@tecnm.mx` | Juan Antonio Camacho |
| 5 | `22120501` | Raúl Romero Rivera | `alumno.ge.05.01@tecnm.mx` | Juan Antonio Camacho |
| 5 | `22120502` | Gabriela López Sánchez | `alumno.ge.05.02@tecnm.mx` | Juan Antonio Camacho |
| 5 | `22120503` | Marco Gómez Castillo | `alumno.ge.05.03@tecnm.mx` | Juan Antonio Camacho |
| 5 | `22120504` | Miguel Vargas Flores | `alumno.ge.05.04@tecnm.mx` | Juan Antonio Camacho |
| 7 | `22120701` | Cristhian García Hernández | `alumno.ge.07.01@tecnm.mx` | Juan Antonio Camacho |
| 7 | `22120702` | Ana Díaz Ortiz | `alumno.ge.07.02@tecnm.mx` | Juan Antonio Camacho |
| 7 | `22120703` | Luis Mendoza Torres | `alumno.ge.07.03@tecnm.mx` | Juan Antonio Camacho |
| 7 | `22120704` | Fernanda Pérez Martínez | `alumno.ge.07.04@tecnm.mx` | Juan Antonio Camacho |
| 9 | `22120901` | Diego Cruz Morales | `alumno.ge.09.01@tecnm.mx` | Juan Antonio Camacho |
| 9 | `22120902` | Valeria Jiménez Ramírez | `alumno.ge.09.02@tecnm.mx` | Juan Antonio Camacho |
| 9 | `22120903` | Emiliano Ramírez Jiménez | `alumno.ge.09.03@tecnm.mx` | Juan Antonio Camacho |
| 9 | `22120904` | Regina Morales Cruz | `alumno.ge.09.04@tecnm.mx` | Juan Antonio Camacho |

### Ingeniería en Sistemas Computacionales

| Semestre | Matrícula | Nombre | Correo | Tutor |
|---|---|---|---|---|
| 1 | `22130101` | Santiago Martínez Pérez | `alumno.isc.01.01@tecnm.mx` | Sayra de Santiago |
| 1 | `22130102` | Camila Torres Mendoza | `alumno.isc.01.02@tecnm.mx` | Sayra de Santiago |
| 1 | `22130103` | Mateo Ortiz Díaz | `alumno.isc.01.03@tecnm.mx` | Sayra de Santiago |
| 1 | `22130104` | Ximena Hernández García | `alumno.isc.01.04@tecnm.mx` | Sayra de Santiago |
| 3 | `22130301` | Sebastián Flores Vargas | `alumno.isc.03.01@tecnm.mx` | Sayra de Santiago |
| 3 | `22130302` | Renata Castillo Gómez | `alumno.isc.03.02@tecnm.mx` | Sayra de Santiago |
| 3 | `22130303` | Alejandro Sánchez López | `alumno.isc.03.03@tecnm.mx` | Sayra de Santiago |
| 3 | `22130304` | Paola Rivera Romero | `alumno.isc.03.04@tecnm.mx` | Sayra de Santiago |
| 5 | `22130501` | Iván Romero Rivera | `alumno.isc.05.01@tecnm.mx` | Sayra de Santiago |
| 5 | `22130502` | Daniela López Sánchez | `alumno.isc.05.02@tecnm.mx` | Sayra de Santiago |
| 5 | `22130503` | Rodrigo Gómez Castillo | `alumno.isc.05.03@tecnm.mx` | Sayra de Santiago |
| 5 | `22130504` | Mariana Vargas Flores | `alumno.isc.05.04@tecnm.mx` | Sayra de Santiago |
| 7 | `22130701` | Emmanuel García Hernández | `alumno.isc.07.01@tecnm.mx` | Sayra de Santiago |
| 7 | `22130702` | Lucía Díaz Ortiz | `alumno.isc.07.02@tecnm.mx` | Sayra de Santiago |
| 7 | `22130703` | Jorge Mendoza Torres | `alumno.isc.07.03@tecnm.mx` | Sayra de Santiago |
| 7 | `22130704` | Andrea Pérez Martínez | `alumno.isc.07.04@tecnm.mx` | Sayra de Santiago |
| 9 | `22130901` | Óscar Cruz Morales | `alumno.isc.09.01@tecnm.mx` | Sayra de Santiago |
| 9 | `22130902` | Natalia Jiménez Ramírez | `alumno.isc.09.02@tecnm.mx` | Sayra de Santiago |
| 9 | `22130903` | Raúl Ramírez Jiménez | `alumno.isc.09.03@tecnm.mx` | Sayra de Santiago |
| 9 | `22130904` | Gabriela Morales Cruz | `alumno.isc.09.04@tecnm.mx` | Sayra de Santiago |

## Conteo

- 4 tutores + 60 alumnos = 64 cuentas de la siembra.
- 15 grupos (carrera + semestre) con 4 alumnos cada uno.
- Reparto: Cynthia 12, Andrea 8, Juan Antonio 20, Sayra 20.
