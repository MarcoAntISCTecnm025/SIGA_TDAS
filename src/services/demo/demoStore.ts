import type {
  Constancia,
  EstatusConstancia,
  ReglaConfig,
  Taller,
  TipoCredito,
  Usuario,
} from '@/types'

export const DEMO_PASSWORD = 'demo1234'

const diasAtras = (dias: number): string =>
  new Date(Date.now() - dias * 86_400_000).toISOString()

const fechaAtras = (dias: number): string => diasAtras(dias).slice(0, 10)

export const usuariosDemo: Usuario[] = [
  {
    id: 'u-coord-1',
    nombre: 'Ing. Ricardo Soto Delgado',
    email: 'coordinador@ejemplo.mx',
    rol: 'coordinador',
    telefono: '441 123 4567',
    activo: true,
    creadoEn: diasAtras(400),
    ultimoAcceso: diasAtras(0),
  },
  {
    id: 'u-tutor-1',
    nombre: 'Mtra. Laura Méndez Ríos',
    email: 'tutor@ejemplo.mx',
    rol: 'tutor',
    carrera: 'Sistemas Computacionales',
    telefono: '441 234 5678',
    activo: true,
    creadoEn: diasAtras(380),
    ultimoAcceso: diasAtras(1),
  },
  {
    id: 'u-tutor-2',
    nombre: 'Lic. Jorge Salinas Peña',
    email: 'jorge.salinas@ejemplo.mx',
    rol: 'tutor',
    carrera: 'Gestión Empresarial',
    telefono: '441 345 6789',
    activo: true,
    creadoEn: diasAtras(380),
    ultimoAcceso: diasAtras(2),
  },
  {
    id: 'u-alumno-1',
    nombre: 'Bruno Cárdenas Pineda',
    email: 'alumno@ejemplo.mx',
    rol: 'alumno',
    matricula: '21300045',
    carrera: 'Sistemas Computacionales',
    semestre: 5,
    tutorId: 'u-tutor-1',
    telefono: '441 456 7890',
    activo: true,
    creadoEn: diasAtras(340),
    ultimoAcceso: diasAtras(0),
  },
  {
    id: 'u-alumno-2',
    nombre: 'Ana Sofía Trejo Márquez',
    email: 'ana.trejo@ejemplo.mx',
    rol: 'alumno',
    matricula: '20300112',
    carrera: 'Sistemas Computacionales',
    semestre: 7,
    tutorId: 'u-tutor-1',
    activo: true,
    creadoEn: diasAtras(700),
    ultimoAcceso: diasAtras(5),
  },
  {
    id: 'u-alumno-3',
    nombre: 'Luis Fernando Ortega Cruz',
    email: 'luis.ortega@ejemplo.mx',
    rol: 'alumno',
    matricula: '22300078',
    carrera: 'Sistemas Computacionales',
    semestre: 3,
    tutorId: 'u-tutor-1',
    activo: true,
    creadoEn: diasAtras(180),
    ultimoAcceso: diasAtras(3),
  },
  {
    id: 'u-alumno-4',
    nombre: 'Valeria Jiménez Rangel',
    email: 'valeria.jimenez@ejemplo.mx',
    rol: 'alumno',
    matricula: '21300052',
    carrera: 'Gestión Empresarial',
    semestre: 5,
    tutorId: 'u-tutor-1',
    activo: true,
    creadoEn: diasAtras(340),
    ultimoAcceso: diasAtras(1),
  },
  {
    id: 'u-alumno-5',
    nombre: 'Diego Armando Pérez Luna',
    email: 'diego.perez@ejemplo.mx',
    rol: 'alumno',
    matricula: '20300091',
    carrera: 'Industrial',
    semestre: 7,
    tutorId: 'u-tutor-1',
    activo: true,
    creadoEn: diasAtras(700),
    ultimoAcceso: diasAtras(4),
  },
  {
    id: 'u-alumno-6',
    nombre: 'María Fernanda Ávila Soto',
    email: 'maria.avila@ejemplo.mx',
    rol: 'alumno',
    matricula: '22300033',
    carrera: 'Gestión Empresarial',
    semestre: 3,
    tutorId: 'u-tutor-2',
    activo: true,
    creadoEn: diasAtras(180),
    ultimoAcceso: diasAtras(2),
  },
  {
    id: 'u-alumno-7',
    nombre: 'Jorge Emiliano Castro Nava',
    email: 'jorge.castro@ejemplo.mx',
    rol: 'alumno',
    matricula: '21300067',
    carrera: 'Industrial',
    semestre: 5,
    tutorId: 'u-tutor-2',
    activo: true,
    creadoEn: diasAtras(340),
    ultimoAcceso: diasAtras(6),
  },
  {
    id: 'u-alumno-8',
    nombre: 'Paulina Reyes Domínguez',
    email: 'paulina.reyes@ejemplo.mx',
    rol: 'alumno',
    matricula: '20300105',
    carrera: 'Sistemas Computacionales',
    semestre: 7,
    tutorId: 'u-tutor-2',
    activo: true,
    creadoEn: diasAtras(700),
    ultimoAcceso: diasAtras(1),
  },
  {
    id: 'u-alumno-9',
    nombre: 'Ricardo Andrés Flores Maya',
    email: 'ricardo.flores@ejemplo.mx',
    rol: 'alumno',
    matricula: '22300019',
    carrera: 'Industrial',
    semestre: 1,
    tutorId: 'u-tutor-2',
    activo: true,
    creadoEn: diasAtras(80),
    ultimoAcceso: diasAtras(9),
  },
  {
    id: 'u-alumno-10',
    nombre: 'Ximena Guadalupe Torres Vidal',
    email: 'ximena.torres@ejemplo.mx',
    rol: 'alumno',
    matricula: '21300088',
    carrera: 'Gestión Empresarial',
    semestre: 5,
    tutorId: 'u-tutor-2',
    activo: true,
    creadoEn: diasAtras(340),
    ultimoAcceso: diasAtras(0),
  },
]

let folio = 0
const crearConstancia = (
  alumnoId: string,
  tipoActividad: Constancia['tipoActividad'],
  horas: number,
  estatus: EstatusConstancia,
  descripcion: string,
  opciones: Partial<Constancia> = {},
): Constancia => {
  folio += 1
  return {
    id: `c-demo-${folio}`,
    alumnoId,
    tipoActividad,
    descripcion,
    archivoNombre: `constancia-${folio}.pdf`,
    archivoTamano: 480_000 + folio * 21_000,
    estatus,
    creditosLiberados:
      estatus === 'aprobada' && tipoActividad !== 'laboratorio'
        ? [tipoActividad]
        : [],
    horasAcreditadas: estatus === 'aprobada' ? horas : undefined,
    fechaSubida: diasAtras(40 - folio * 2),
    fechaRevision: estatus === 'pendiente' ? undefined : diasAtras(35 - folio),
    revisadoPor: estatus === 'pendiente' ? undefined : 'u-coord-1',
    ...opciones,
  }
}

export const constanciasDemo: Constancia[] = [
  // Alumno demo principal (Marco) — 100/150 hrs, Lab 1 liberado
  crearConstancia('u-alumno-1', 'cultural', 20, 'aprobada', 'Festival Cultural TecNM 2026'),
  crearConstancia('u-alumno-1', 'deportiva', 30, 'aprobada', 'Torneo Estatal de Basquetbol'),
  crearConstancia('u-alumno-1', 'academica', 50, 'aprobada', 'Congreso Nacional de Innovación'),
  crearConstancia('u-alumno-1', 'cultural', 10, 'pendiente', 'Concierto de la Orquesta Juvenil'),
  crearConstancia('u-alumno-1', 'academica', 10, 'rechazada', 'Curso en línea externo', {
    motivoRechazo:
      'La constancia no está emitida por el TecNM ni contiene el sello institucional. Sube el documento oficial.',
  }),
  crearConstancia('u-alumno-1', 'laboratorio', 0, 'aprobada', 'InnovaTecNM 2026 — Etapa Local', {
    laboratorio: 'lab1',
    liberarLaboratorio1: true,
  }),

  // Ana Sofía — 0 hrs, en riesgo (semestre 7)
  crearConstancia('u-alumno-2', 'deportiva', 20, 'pendiente', 'Carrera Atlética Universitaria'),

  // Luis Fernando — 25 hrs, en riesgo (semestre 3)
  crearConstancia('u-alumno-3', 'cultural', 10, 'aprobada', 'Semana Cultural 2026'),
  crearConstancia('u-alumno-3', 'academica', 15, 'aprobada', 'Taller de Programación Competitiva'),

  // Valeria — 125 hrs, ambos laboratorios
  crearConstancia('u-alumno-4', 'cultural', 50, 'aprobada', 'Grupo de Danza Folclórica'),
  crearConstancia('u-alumno-4', 'deportiva', 50, 'aprobada', 'Selección de Voleibol'),
  crearConstancia('u-alumno-4', 'academica', 25, 'aprobada', 'Curso de Liderazgo Empresarial'),
  crearConstancia('u-alumno-4', 'laboratorio', 0, 'aprobada', 'InnovaTecNM 2026 — Etapa Local', {
    laboratorio: 'lab1',
    liberarLaboratorio1: true,
  }),
  crearConstancia('u-alumno-4', 'laboratorio', 0, 'aprobada', 'InnovaTecNM 2026 — Etapa Regional', {
    laboratorio: 'lab2',
    liberarLaboratorio1: true,
  }),

  // Diego — 100 hrs, en riesgo por mínimo de 7º semestre
  crearConstancia('u-alumno-5', 'cultural', 50, 'aprobada', 'Taller de Teatro Universitario'),
  crearConstancia('u-alumno-5', 'deportiva', 20, 'aprobada', 'Torneo de Futbol Rápido'),
  crearConstancia('u-alumno-5', 'academica', 30, 'aprobada', 'Congreso de Ingeniería Industrial'),

  // María Fernanda — 10 hrs, en riesgo (semestre 3)
  crearConstancia('u-alumno-6', 'cultural', 10, 'aprobada', 'Jornada de Limpieza Comunitaria'),

  // Jorge Emiliano — 90 hrs
  crearConstancia('u-alumno-7', 'cultural', 30, 'aprobada', 'Exposición de Arte Regional'),
  crearConstancia('u-alumno-7', 'deportiva', 30, 'aprobada', 'Torneo Interno de Basquetbol'),
  crearConstancia('u-alumno-7', 'academica', 30, 'aprobada', 'Curso de PLC Industrial'),

  // Paulina — 120 hrs
  crearConstancia('u-alumno-8', 'cultural', 40, 'aprobada', 'Coro Institucional'),
  crearConstancia('u-alumno-8', 'deportiva', 40, 'aprobada', 'Selección de Atletismo'),
  crearConstancia('u-alumno-8', 'academica', 40, 'aprobada', 'Hackathon TecNM'),

  // Ricardo — 10 hrs, apenas cumple el mínimo de 1er semestre
  crearConstancia('u-alumno-9', 'academica', 10, 'aprobada', 'Taller de Inducción a la Innovación'),

  // Ximena — 85 hrs
  crearConstancia('u-alumno-10', 'cultural', 25, 'aprobada', 'Festival Gastronómico'),
  crearConstancia('u-alumno-10', 'deportiva', 25, 'aprobada', 'Clase de Zumba Institucional'),
  crearConstancia('u-alumno-10', 'academica', 35, 'aprobada', 'Diplomado en Marketing Digital'),
  crearConstancia('u-alumno-10', 'cultural', 15, 'pendiente', 'Concurso de Altares'),
]

export const talleresDemo: Taller[] = [
  {
    id: 't-demo-1',
    nombre: 'Taller de Robótica Básica',
    descripcion:
      'Introducción al diseño de robots móviles con Arduino, sensores y programación en C++.',
    tipoCredito: 'academica',
    horas: 20,
    fechaInicio: fechaAtras(20),
    fechaFin: fechaAtras(-10),
    responsableId: 'u-tutor-1',
    estatus: 'abierto',
    creadoEn: diasAtras(30),
    participantes: [
      { alumnoId: 'u-alumno-1', asistio: false, entrego: false },
      { alumnoId: 'u-alumno-3', asistio: true, entrego: true },
      { alumnoId: 'u-alumno-9', asistio: true, entrego: false },
    ],
  },
  {
    id: 't-demo-2',
    nombre: 'Torneo Interno de Fútbol Rápido',
    descripcion:
      'Torneo deportivo intersemestral con duración de cuatro semanas y eliminatorias.',
    tipoCredito: 'deportiva',
    horas: 20,
    fechaInicio: fechaAtras(60),
    fechaFin: fechaAtras(20),
    responsableId: 'u-tutor-1',
    estatus: 'pendiente',
    creadoEn: diasAtras(70),
    participantes: [
      { alumnoId: 'u-alumno-1', asistio: true, entrego: true },
      { alumnoId: 'u-alumno-5', asistio: true, entrego: true },
      { alumnoId: 'u-alumno-7', asistio: true, entrego: false },
      { alumnoId: 'u-alumno-2', asistio: false, entrego: false },
    ],
  },
  {
    id: 't-demo-3',
    nombre: 'Taller de Danza Folclórica',
    descripcion:
      'Montaje de dos cuadros de danza folclórica mexicana con presentación final.',
    tipoCredito: 'cultural',
    horas: 30,
    fechaInicio: fechaAtras(120),
    fechaFin: fechaAtras(60),
    responsableId: 'u-tutor-2',
    estatus: 'aprobado',
    creadoEn: diasAtras(130),
    aprobadoPor: 'u-coord-1',
    fechaAprobacion: diasAtras(55),
    participantes: [
      { alumnoId: 'u-alumno-4', asistio: true, entrego: true, acreditado: true },
      { alumnoId: 'u-alumno-6', asistio: true, entrego: true, acreditado: true },
      { alumnoId: 'u-alumno-10', asistio: true, entrego: true, acreditado: true },
    ],
  },
  {
    id: 't-demo-4',
    nombre: 'Club de Emprendimiento e Innovación',
    descripcion:
      'Sesiones semanales de mentoría para desarrollar un modelo de negocio viable.',
    tipoCredito: 'academica',
    horas: 25,
    fechaInicio: fechaAtras(40),
    fechaFin: fechaAtras(-25),
    responsableId: 'u-tutor-2',
    estatus: 'abierto',
    creadoEn: diasAtras(45),
    participantes: [
      { alumnoId: 'u-alumno-6', asistio: true, entrego: false },
      { alumnoId: 'u-alumno-8', asistio: true, entrego: true },
      { alumnoId: 'u-alumno-10', asistio: false, entrego: false },
    ],
  },
  {
    id: 't-demo-5',
    nombre: 'Introducción a la Industria 4.0',
    descripcion:
      'Taller intensivo sobre automatización, IoT y gemelos digitales en procesos productivos.',
    tipoCredito: 'academica',
    horas: 15,
    fechaInicio: fechaAtras(15),
    fechaFin: fechaAtras(-5),
    responsableId: 'u-coord-1',
    estatus: 'abierto',
    creadoEn: diasAtras(18),
    participantes: [{ alumnoId: 'u-alumno-5', asistio: true, entrego: true }],
  },
]

export const configDemo: ReglaConfig = {
  horasPorCredito: 50,
  minimosPorSemestre: { 1: 10, 3: 30, 5: 50, 7: 70, 9: 90 },
  actualizadoEn: diasAtras(12),
  catalogoActividades: [
    { id: 'act-1', nombre: 'Conferencia de Innovación Tecnológica', tipo: 'academica', horas: 8, activa: true },
    { id: 'act-2', nombre: 'Torneo de Fútbol Rápido', tipo: 'deportiva', horas: 15, activa: true },
    { id: 'act-3', nombre: 'Taller de Danza Folclórica', tipo: 'cultural', horas: 20, activa: true },
    { id: 'act-4', nombre: 'Curso de Inglés Técnico', tipo: 'academica', horas: 20, activa: true },
    { id: 'act-5', nombre: 'Jornada de Limpieza Comunitaria', tipo: 'cultural', horas: 10, activa: true },
    { id: 'act-6', nombre: 'Proyecto Nodes', tipo: 'academica', horas: 40, activa: true },
  ],
}

export const catalogosDemo = {
  carreras: ['Sistemas Computacionales', 'Gestión Empresarial', 'Industrial'],
  creditos: ['cultural', 'deportiva', 'academica'] as TipoCredito[],
}
