import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Search,
  ShieldCheck,
  TriangleAlert,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import type {
  Constancia,
  EstatusConstancia,
  LaboratorioId,
  ReglaConfig,
  TipoCredito,
  Usuario,
} from '@/types'
import { listarConstancias, obtenerUrlConstancia, revisarConstancia } from '@/services/constanciasService'
import { listarUsuarios } from '@/services/usuariosService'
import { obtenerConfiguracion } from '@/services/configService'
import { LABORATORIOS, TIPOS_ACTIVIDAD } from '@/lib/constants'
import {
  etiquetaCredito,
  etiquetaTipoActividad,
  formatearFechaHora,
  formatearTamano,
  normalizarBusqueda,
} from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Field, Input, Select, Textarea } from '@/components/ui/FormControls'
import { Modal } from '@/components/ui/Modal'
import { SkeletonTable, Skeleton } from '@/components/ui/Skeleton'
import { EstadoConstanciaBadge } from '@/components/ui/EstadoBadge'
import { cn } from '@/lib/utils'

type Filtro = EstatusConstancia

const FILTROS: { valor: Filtro; etiqueta: string }[] = [
  { valor: 'pendiente', etiqueta: 'Pendientes' },
  { valor: 'aprobada', etiqueta: 'Aprobadas' },
  { valor: 'rechazada', etiqueta: 'Rechazadas' },
]

function sugerirHoras(constancia: Constancia, config: ReglaConfig | null): number {
  if (constancia.tipoActividad === 'laboratorio') return 0
  if (!config) return 20
  const descripcion = normalizarBusqueda(constancia.descripcion)
  const coincidencia = config.catalogoActividades.find((actividad) => {
    const nombre = normalizarBusqueda(actividad.nombre)
    return descripcion.includes(nombre) || nombre.includes(descripcion)
  })
  return coincidencia?.horas ?? 20
}

export function ValidacionesPage() {
  const { usuario } = useAuth()
  const { notificar } = useToast()

  const [constancias, setConstancias] = useState<Constancia[]>([])
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [config, setConfig] = useState<ReglaConfig | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('pendiente')
  const [busqueda, setBusqueda] = useState('')
  const [seleccionada, setSeleccionada] = useState<Constancia | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [constanciasData, usuariosData, configData] = await Promise.all([
        listarConstancias(),
        listarUsuarios(),
        obtenerConfiguracion(),
      ])
      setConstancias(constanciasData)
      setUsuarios(usuariosData)
      setConfig(configData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar la bandeja.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const alumnos = useMemo(() => new Map(usuarios.map((u) => [u.id, u])), [usuarios])

  const conteos = useMemo(
    () => ({
      pendiente: constancias.filter((c) => c.estatus === 'pendiente').length,
      aprobada: constancias.filter((c) => c.estatus === 'aprobada').length,
      rechazada: constancias.filter((c) => c.estatus === 'rechazada').length,
    }),
    [constancias],
  )

  const filtradas = useMemo(() => {
    const termino = normalizarBusqueda(busqueda.trim())
    return constancias.filter((constancia) => {
      if (constancia.estatus !== filtro) return false
      if (!termino) return true
      const alumno = alumnos.get(constancia.alumnoId)
      return normalizarBusqueda(
        `${constancia.descripcion} ${alumno?.nombre ?? ''} ${alumno?.matricula ?? ''}`,
      ).includes(termino)
    })
  }, [constancias, filtro, busqueda, alumnos])

  const alRevisar = (actualizada: Constancia) => {
    setConstancias((previas) =>
      previas.map((c) => (c.id === actualizada.id ? actualizada : c)),
    )
    setSeleccionada(null)
  }

  if (!usuario) return null

  return (
    <>
      <PageHeader
        titulo="Validación de constancias"
        descripcion="Revisa cada evidencia, ajusta los créditos sugeridos y decide con trazabilidad."
        acciones={
          <Badge tono="warning" punto>
            {conteos.pendiente} por revisar
          </Badge>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filtrar por estatus">
          {FILTROS.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              role="tab"
              aria-selected={filtro === opcion.valor}
              onClick={() => setFiltro(opcion.valor)}
              className={cn(
                'flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors',
                filtro === opcion.valor
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-surface text-slate-600 hover:border-slate-300',
              )}
            >
              {opcion.etiqueta}
              <span
                className={cn(
                  'tabular rounded-full px-1.5 py-0.5 text-2xs',
                  filtro === opcion.valor ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500',
                )}
              >
                {conteos[opcion.valor]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por alumno o actividad"
            aria-label="Buscar constancias"
            className="input-base pl-9"
          />
        </div>
      </div>

      <Card>
        {cargando ? (
          <SkeletonTable filas={5} />
        ) : error ? (
          <div className="p-5">
            <ErrorState mensaje={error} onReintentar={() => void cargar()} />
          </div>
        ) : filtradas.length === 0 ? (
          <EmptyState
            icono={
              filtro === 'pendiente' ? (
                <CheckCircle2 className="h-12 w-12" aria-hidden="true" />
              ) : (
                <FileText className="h-12 w-12" aria-hidden="true" />
              )
            }
            titulo={
              filtro === 'pendiente'
                ? 'No hay constancias pendientes'
                : 'Sin constancias en este estatus'
            }
            descripcion={
              filtro === 'pendiente'
                ? 'Toda la bandeja está al día. Las nuevas cargas de los alumnos aparecerán aquí.'
                : 'Cambia el filtro o el término de búsqueda para consultar otros registros.'
            }
          />
        ) : (
          <ul className="divide-y divide-line">
            {filtradas.map((constancia) => {
              const alumno = alumnos.get(constancia.alumnoId)
              return (
                <li key={constancia.id}>
                  <button
                    type="button"
                    onClick={() => setSeleccionada(constancia)}
                    className="flex w-full items-start gap-3 px-4 py-4 text-left transition-colors hover:bg-slate-50 sm:items-center sm:px-5"
                  >
                    <Avatar nombre={alumno?.nombre ?? 'Alumno'} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="text-sm font-semibold text-slate-900">
                          {alumno?.nombre ?? 'Alumno'}
                        </p>
                        <span className="text-2xs text-slate-400">
                          {alumno?.matricula} · Semestre {alumno?.semestre}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-600">
                        {constancia.descripcion}
                      </p>
                      <p className="mt-0.5 text-2xs text-slate-400">
                        {etiquetaTipoActividad(constancia.tipoActividad, constancia.laboratorio)} ·{' '}
                        {formatearFechaHora(constancia.fechaSubida)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center">
                      <EstadoConstanciaBadge estatus={constancia.estatus} />
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-slate-500">
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <ModalRevision
        constancia={seleccionada}
        alumno={seleccionada ? alumnos.get(seleccionada.alumnoId) : undefined}
        config={config}
        revisorId={usuario.id}
        onCerrar={() => setSeleccionada(null)}
        onRevisada={(actualizada, aprobada) => {
          alRevisar(actualizada)
          notificar(
            aprobada
              ? {
                  tipo: 'success',
                  titulo: 'Constancia aprobada',
                  descripcion: 'El avance del alumno se actualizó inmediatamente.',
                }
              : {
                  tipo: 'warning',
                  titulo: 'Constancia rechazada',
                  descripcion: 'El alumno podrá consultar el motivo y subir una nueva.',
                },
          )
        }}
      />
    </>
  )
}

function ModalRevision({
  constancia,
  alumno,
  config,
  revisorId,
  onCerrar,
  onRevisada,
}: {
  constancia: Constancia | null
  alumno?: Usuario
  config: ReglaConfig | null
  revisorId: string
  onCerrar: () => void
  onRevisada: (constancia: Constancia, aprobada: boolean) => void
}) {
  const { notificar } = useToast()
  const [credito, setCredito] = useState<TipoCredito>('academica')
  const [horas, setHoras] = useState('20')
  const [laboratorio, setLaboratorio] = useState<LaboratorioId>('lab1')
  const [liberarLab1, setLiberarLab1] = useState(true)
  const [motivo, setMotivo] = useState('')
  const [errorDecision, setErrorDecision] = useState('')
  const [procesando, setProcesando] = useState<'aprobar' | 'rechazar' | null>(null)
  const [urlArchivo, setUrlArchivo] = useState<string | null>(null)
  const [cargandoUrl, setCargandoUrl] = useState(false)

  useEffect(() => {
    if (!constancia) return
    setCredito(
      constancia.creditosLiberados[0] ??
        (constancia.tipoActividad === 'laboratorio' ? 'academica' : constancia.tipoActividad),
    )
    setHoras(String(sugerirHoras(constancia, config)))
    setLaboratorio(constancia.laboratorio ?? 'lab1')
    setLiberarLab1(true)
    setMotivo('')
    setErrorDecision('')
    setProcesando(null)

    let activo = true
    setCargandoUrl(true)
    obtenerUrlConstancia(constancia)
      .then((url) => {
        if (activo) setUrlArchivo(url)
      })
      .finally(() => {
        if (activo) setCargandoUrl(false)
      })

    return () => {
      activo = false
    }
  }, [constancia, config])

  if (!constancia) return null

  const esLaboratorio = constancia.tipoActividad === 'laboratorio'
  const soloLectura = constancia.estatus !== 'pendiente'

  const decidir = async (aprobar: boolean) => {
    setErrorDecision('')

    if (!aprobar && motivo.trim().length < 5) {
      setErrorDecision('Escribe el motivo del rechazo (mínimo 5 caracteres).')
      return
    }
    const horasNumero = Number(horas)
    if (aprobar && !esLaboratorio && (!Number.isFinite(horasNumero) || horasNumero < 0)) {
      setErrorDecision('Indica las horas que acredita la constancia.')
      return
    }

    setProcesando(aprobar ? 'aprobar' : 'rechazar')
    try {
      const actualizada = await revisarConstancia(constancia.id, {
        aprobar,
        revisadoPor: revisorId,
        motivoRechazo: aprobar ? undefined : motivo,
        horasAcreditadas: esLaboratorio ? 0 : horasNumero,
        creditosLiberados: esLaboratorio ? [] : [credito],
        laboratorio: esLaboratorio ? laboratorio : undefined,
        liberarLaboratorio1: esLaboratorio && laboratorio === 'lab2' ? liberarLab1 : false,
      })
      onRevisada(actualizada, aprobar)
    } catch (err) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos guardar la revisión',
        descripcion: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setProcesando(null)
    }
  }

  const esPdf = constancia.archivoNombre.toLowerCase().endsWith('.pdf')

  return (
    <Modal
      abierto={Boolean(constancia)}
      onCerrar={onCerrar}
      titulo="Revisión de constancia"
      descripcion={soloLectura ? 'Consulta el registro histórico de esta revisión.' : 'Verifica la evidencia y define los créditos que libera.'}
      maxWidth="sm:max-w-5xl"
      bloqueado={Boolean(procesando)}
      footer={
        soloLectura ? (
          <Button variante="outline" onClick={onCerrar}>
            Cerrar
          </Button>
        ) : (
          <>
            <Button
              variante="outline"
              onClick={() => void decidir(false)}
              cargando={procesando === 'rechazar'}
              disabled={Boolean(procesando)}
              className="text-danger hover:border-danger/30 hover:bg-danger-soft/40"
              iconoIzquierda={<XCircle className="h-4 w-4" aria-hidden="true" />}
            >
              Rechazar
            </Button>
            <Button
              variante="success"
              onClick={() => void decidir(true)}
              cargando={procesando === 'aprobar'}
              disabled={Boolean(procesando) || constancia.estatus !== 'pendiente'}
              iconoIzquierda={
                !procesando ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : undefined
              }
            >
              Aprobar constancia
            </Button>
          </>
        )
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr]">
        {/* Visor del documento */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-700">Evidencia adjunta</p>
            <span className="text-2xs text-slate-400">{formatearTamano(constancia.archivoTamano)}</span>
          </div>
          <div className="flex min-h-[280px] flex-col overflow-hidden rounded-xl border border-line bg-slate-50">
            {cargandoUrl ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8">
                <Skeleton className="h-10 w-10 rounded" />
                <Skeleton className="h-3 w-32" />
              </div>
            ) : urlArchivo ? (
              esPdf ? (
                <iframe
                  src={urlArchivo}
                  title={`Vista previa de ${constancia.archivoNombre}`}
                  className="h-[420px] w-full"
                />
              ) : (
                <img
                  src={urlArchivo}
                  alt={`Evidencia ${constancia.archivoNombre}`}
                  className="max-h-[420px] w-full object-contain"
                />
              )
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
                  <FileText className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="mt-3 max-w-[220px] break-words text-sm font-medium text-slate-700">
                  {constancia.archivoNombre}
                </p>
                <p className="mt-1 text-2xs text-slate-400">
                  {formatearTamano(constancia.archivoTamano)}
                </p>
                <p className="mt-4 max-w-[260px] rounded-lg bg-white px-3 py-2 text-2xs leading-relaxed text-slate-500">
                  {urlArchivo === null
                    ? 'La vista previa del archivo estará disponible al conectar Supabase Storage (bucket privado).'
                    : 'No pudimos generar la vista previa. Puedes descargar el archivo desde el expediente.'}
                </p>
              </div>
            )}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-2xs text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Archivo privado, acceso mediante URL firmada temporal.
          </p>
        </div>

        {/* Formulario de decisión */}
        <div className="space-y-4">
          <div className="rounded-xl border border-line p-4">
            <div className="flex items-center gap-3">
              <Avatar nombre={alumno?.nombre ?? 'Alumno'} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {alumno?.nombre ?? 'Alumno'}
                </p>
                <p className="text-2xs text-slate-500">
                  {alumno?.matricula} · {alumno?.carrera} · Semestre {alumno?.semestre}
                </p>
              </div>
            </div>
            <div className="mt-3 border-t border-line pt-3">
              <p className="text-xs font-medium text-slate-800">{constancia.descripcion}</p>
              <p className="mt-1 text-2xs text-slate-500">
                {etiquetaTipoActividad(constancia.tipoActividad, constancia.laboratorio)} ·
                Enviada el {formatearFechaHora(constancia.fechaSubida)}
              </p>
            </div>
          </div>

          {soloLectura ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                <span className="text-xs text-slate-500">Estatus</span>
                <EstadoConstanciaBadge estatus={constancia.estatus} />
              </div>
              {constancia.estatus === 'aprobada' && !esLaboratorio && (
                <>
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                    <span className="text-xs text-slate-500">Crédito liberado</span>
                    <span className="text-xs font-medium text-slate-800">
                      {constancia.creditosLiberados.map((c) => etiquetaCredito(c)).join(', ') || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                    <span className="text-xs text-slate-500">Horas acreditadas</span>
                    <span className="tabular text-xs font-medium text-slate-800">
                      {constancia.horasAcreditadas ?? 0} hrs
                    </span>
                  </div>
                </>
              )}
              {constancia.estatus === 'rechazada' && constancia.motivoRechazo && (
                <div className="rounded-lg bg-danger-soft/60 p-3">
                  <p className="text-2xs font-semibold text-danger-dark">Motivo del rechazo</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {constancia.motivoRechazo}
                  </p>
                </div>
              )}
              <p className="text-2xs text-slate-400">
                Revisada el {formatearFechaHora(constancia.fechaRevision)}.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-info/20 bg-info-soft/40 px-3 py-2.5 text-2xs leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-800">Sugerencia del sistema: </span>
                {esLaboratorio
                  ? 'Libera el laboratorio seleccionado al aprobar.'
                  : `Crédito ${etiquetaCredito(credito)} con ${horas} hrs sugeridas. Puedes ajustarlo antes de aprobar.`}
              </div>

              {esLaboratorio ? (
                <div className="space-y-3">
                  <Field label="Laboratorio que libera" htmlFor="revision-lab">
                    <Select
                      id="revision-lab"
                      value={laboratorio}
                      onChange={(e) => setLaboratorio(e.target.value as LaboratorioId)}
                      disabled={Boolean(procesando)}
                    >
                      {LABORATORIOS.map((lab) => (
                        <option key={lab.id} value={lab.id}>
                          {lab.nombre}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  {laboratorio === 'lab2' && (
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line p-3">
                      <input
                        type="checkbox"
                        checked={liberarLab1}
                        onChange={(e) => setLiberarLab1(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary focus:ring-accent"
                      />
                      <span className="text-xs leading-relaxed text-slate-600">
                        También liberar el <strong>Laboratorio 1</strong> (el alumno participó en la
                        etapa local de InnovaTecNM).
                      </span>
                    </label>
                  )}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Crédito a liberar" htmlFor="revision-credito">
                    <Select
                      id="revision-credito"
                      value={credito}
                      onChange={(e) => setCredito(e.target.value as TipoCredito)}
                      disabled={Boolean(procesando)}
                    >
                      {TIPOS_ACTIVIDAD.filter((t) => t.value !== 'laboratorio').map((tipo) => (
                        <option key={tipo.value} value={tipo.value}>
                          {tipo.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Horas acreditadas" htmlFor="revision-horas">
                    <Input
                      id="revision-horas"
                      type="number"
                      min={0}
                      max={500}
                      value={horas}
                      onChange={(e) => setHoras(e.target.value)}
                      disabled={Boolean(procesando)}
                    />
                  </Field>
                </div>
              )}

              <Field
                label="Motivo de rechazo"
                htmlFor="revision-motivo"
                hint="Obligatorio solo si rechazas. El alumno lo verá en su historial."
              >
                <Textarea
                  id="revision-motivo"
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Ej. El documento no contiene sello institucional…"
                  maxLength={300}
                  disabled={Boolean(procesando)}
                  invalido={Boolean(errorDecision && !motivo)}
                />
              </Field>

              {errorDecision && (
                <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-danger">
                  <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  {errorDecision}
                </p>
              )}

              <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-2xs leading-relaxed text-slate-500">
                <Clock className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                Las decisiones son definitivas y quedan registradas con fecha, hora y revisor.
              </div>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
