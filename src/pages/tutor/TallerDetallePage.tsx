import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  FlaskConical,
  Lock,
  Trash2,
  TriangleAlert,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import type { Taller, Usuario } from '@/types'
import {
  actualizarParticipante,
  agregarParticipante,
  cerrarTaller,
  obtenerTaller,
  quitarParticipante,
} from '@/services/talleresService'
import { listarAlumnosActivos } from '@/services/usuariosService'
import { etiquetaCredito, formatearFecha } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Select } from '@/components/ui/FormControls'
import { Skeleton } from '@/components/ui/Skeleton'
import { EstadoTallerBadge } from '@/components/ui/EstadoBadge'
import { TallerFormModal } from '@/components/talleres/TallerFormModal'
import { cn } from '@/lib/utils'

export function TallerDetallePage() {
  const { id } = useParams<{ id: string }>()
  const { usuario } = useAuth()
  const { notificar } = useToast()

  const [taller, setTaller] = useState<Taller | null>(null)
  const [alumnos, setAlumnos] = useState<Usuario[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [noEncontrado, setNoEncontrado] = useState(false)
  const [seleccionado, setSeleccionado] = useState('')
  const [agregando, setAgregando] = useState(false)
  const [actualizando, setActualizando] = useState<string | null>(null)
  const [porQuitar, setPorQuitar] = useState<string | null>(null)
  const [confirmarCierre, setConfirmarCierre] = useState(false)
  const [cerrando, setCerrando] = useState(false)
  const [modalEdicion, setModalEdicion] = useState(false)

  const cargar = useCallback(async () => {
    if (!id) return
    setCargando(true)
    setError('')
    try {
      const [tallerData, alumnosData] = await Promise.all([
        obtenerTaller(id),
        listarAlumnosActivos(),
      ])
      if (!tallerData) {
        setNoEncontrado(true)
        return
      }
      setTaller(tallerData)
      setAlumnos(alumnosData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar el taller.')
    } finally {
      setCargando(false)
    }
  }, [id])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const mapaAlumnos = useMemo(
    () => new Map(alumnos.map((alumno) => [alumno.id, alumno])),
    [alumnos],
  )

  const disponibles = useMemo(() => {
    if (!taller) return []
    const registrados = new Set(taller.participantes.map((p) => p.alumnoId))
    return alumnos.filter((alumno) => !registrados.has(alumno.id))
  }, [alumnos, taller])

  if (!usuario) return null
  if (noEncontrado) return <Navigate to="/403" replace />
  if (taller && taller.responsableId !== usuario.id && usuario.rol !== 'coordinador') {
    return <Navigate to="/403" replace />
  }

  const editable = taller?.estatus === 'abierto' || taller?.estatus === 'devuelto'

  const agregar = async () => {
    if (!taller || !seleccionado) return
    setAgregando(true)
    try {
      const actualizado = await agregarParticipante(taller.id, seleccionado)
      setTaller(actualizado)
      setSeleccionado('')
      notificar({ tipo: 'success', titulo: 'Participante agregado al taller.' })
    } catch (err) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos agregar al participante',
        descripcion: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setAgregando(false)
    }
  }

  const alternar = async (alumnoId: string, campo: 'asistio' | 'entrego') => {
    if (!taller) return
    const participante = taller.participantes.find((p) => p.alumnoId === alumnoId)
    if (!participante) return

    setActualizando(alumnoId)
    try {
      const actualizado = await actualizarParticipante(taller.id, alumnoId, {
        asistio: campo === 'asistio' ? !participante.asistio : participante.asistio,
        entrego: campo === 'entrego' ? !participante.entrego : participante.entrego,
      })
      setTaller(actualizado)
    } catch (err) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos guardar el registro',
        descripcion: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setActualizando(null)
    }
  }

  const quitar = async () => {
    if (!taller || !porQuitar) return
    setActualizando(porQuitar)
    try {
      setTaller(await quitarParticipante(taller.id, porQuitar))
      notificar({ tipo: 'info', titulo: 'Participante retirado del taller.' })
    } catch (err) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos retirar al participante',
        descripcion: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setActualizando(null)
      setPorQuitar(null)
    }
  }

  const cerrar = async () => {
    if (!taller) return
    setCerrando(true)
    try {
      const actualizado = await cerrarTaller(taller.id)
      setTaller(actualizado)
      setConfirmarCierre(false)
      notificar({
        tipo: 'success',
        titulo: 'Taller cerrado y enviado a revisión',
        descripcion: 'El coordinador validará el cierre y acreditará a quienes cumplieron.',
      })
    } catch (err) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos cerrar el taller',
        descripcion: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setCerrando(false)
    }
  }

  const acreditados = taller?.participantes.filter((p) => p.acreditado).length ?? 0
  const rutaVolver = usuario.rol === 'coordinador' ? '/coordinador/talleres' : '/tutor/talleres'

  return (
    <>
      <PageHeader
        titulo={taller?.nombre ?? 'Detalle del taller'}
        descripcion={taller ? `Taller de crédito ${etiquetaCredito(taller.tipoCredito)}` : undefined}
        volverA={rutaVolver}
        volverTexto="Volver a talleres"
        acciones={
          taller && (
            <>
              {editable && (
                <Button
                  variante="outline"
                  onClick={() => setModalEdicion(true)}
                  tamano="sm"
                >
                  Editar
                </Button>
              )}
              {taller.estatus === 'pendiente' && (
                <Badge tono="warning" icono={<Lock className="h-3.5 w-3.5" aria-hidden="true" />}>
                  Bloqueado
                </Badge>
              )}
            </>
          )
        }
      />

      {error ? (
        <ErrorState mensaje={error} onReintentar={() => void cargar()} />
      ) : cargando || !taller ? (
        <div className="space-y-4">
          <div className="app-card space-y-3 p-5">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-24 w-full" />
          </div>
          <div className="app-card space-y-3 p-5">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <EstadoTallerBadge estatus={taller.estatus} />
                  <Badge tono="primary">{etiquetaCredito(taller.tipoCredito)}</Badge>
                  <Badge tono="neutral">{taller.horas} hrs</Badge>
                </div>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">
                  {taller.descripcion}
                </p>
              </div>
              <div className="text-right">
                <p className="tabular text-2xl font-bold text-primary">
                  {taller.participantes.length}
                </p>
                <p className="text-2xs text-slate-500">participantes</p>
              </div>
            </div>

            <dl className="mt-4 grid gap-3 border-t border-line pt-4 text-xs sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <div>
                  <dt className="text-slate-400">Periodo</dt>
                  <dd className="font-medium text-slate-700">
                    {formatearFecha(taller.fechaInicio)} — {formatearFecha(taller.fechaFin)}
                  </dd>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <div>
                  <dt className="text-slate-400">Responsable</dt>
                  <dd className="font-medium text-slate-700">
                    {usuario.rol === 'tutor' ? 'Tú' : 'Tutor asignado'}
                  </dd>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <div>
                  <dt className="text-slate-400">Acreditación</dt>
                  <dd className="font-medium text-slate-700">
                    Asistencia + entregable
                  </dd>
                </div>
              </div>
            </dl>

            {taller.estatus === 'pendiente' && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-warning-soft/60 px-3 py-2.5 text-xs text-warning-dark">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  El taller está en revisión. Mientras el coordinador lo valida, la edición está
                  bloqueada.
                </p>
              </div>
            )}
            {taller.estatus === 'devuelto' && taller.observaciones && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-danger-soft/60 px-3 py-2.5 text-xs text-danger-dark">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Devuelto con observaciones</p>
                  <p className="mt-0.5 text-slate-600">{taller.observaciones}</p>
                </div>
              </div>
            )}
            {taller.estatus === 'aprobado' && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-success-soft/70 px-3 py-2.5 text-xs text-success-dark">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  Taller aprobado. Se acreditaron {acreditados}{' '}
                  {acreditados === 1 ? 'alumno' : 'alumnos'} y ya aparece en su historial.
                </p>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              titulo="Participantes y asistencia"
              descripcion="Marca asistencia y entrega del entregable para acreditar el taller"
              icono={<Users className="h-5 w-5" aria-hidden="true" />}
              accion={
                editable && (
                  <Button
                    variante="outline"
                    tamano="sm"
                    onClick={() => setConfirmarCierre(true)}
                    disabled={taller.participantes.length === 0}
                  >
                    Cerrar taller
                  </Button>
                )
              }
            />

            {editable && (
              <div className="flex flex-col gap-2 border-b border-line bg-slate-50/60 p-4 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label htmlFor="participante" className="label-base">
                    Agregar participante
                  </label>
                  <Select
                    id="participante"
                    value={seleccionado}
                    onChange={(e) => setSeleccionado(e.target.value)}
                    disabled={agregando}
                  >
                    <option value="">Selecciona un alumno…</option>
                    {disponibles.map((alumno) => (
                      <option key={alumno.id} value={alumno.id}>
                        {alumno.nombre} · {alumno.matricula} · {alumno.carrera}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button
                  onClick={agregar}
                  disabled={!seleccionado}
                  cargando={agregando}
                  iconoIzquierda={!agregando ? <UserPlus className="h-4 w-4" aria-hidden="true" /> : undefined}
                >
                  Agregar
                </Button>
              </div>
            )}

            {taller.participantes.length === 0 ? (
              <EmptyState
                icono={<Users className="h-12 w-12" aria-hidden="true" />}
                titulo="Sin participantes registrados"
                descripcion="Agrega alumnos de cualquier carrera o semestre para comenzar a registrar su asistencia."
              />
            ) : (
              <ul className="divide-y divide-line">
                {taller.participantes.map((participante) => {
                  const alumno = mapaAlumnos.get(participante.alumnoId)
                  const ocupado = actualizando === participante.alumnoId
                  return (
                    <li
                      key={participante.alumnoId}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <Avatar nombre={alumno?.nombre ?? 'Alumno'} tamano="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {alumno?.nombre ?? 'Alumno'}
                          </p>
                          <p className="truncate text-2xs text-slate-500">
                            {alumno?.matricula ?? '—'} · {alumno?.carrera ?? 'Sin carrera'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {editable ? (
                          <>
                            <BotonToggle
                              activo={participante.asistio}
                              etiqueta="Asistencia"
                              onClick={() => void alternar(participante.alumnoId, 'asistio')}
                              disabled={ocupado}
                            />
                            <BotonToggle
                              activo={participante.entrego}
                              etiqueta="Entregable"
                              onClick={() => void alternar(participante.alumnoId, 'entrego')}
                              disabled={ocupado}
                            />
                            <button
                              type="button"
                              onClick={() => setPorQuitar(participante.alumnoId)}
                              disabled={ocupado}
                              aria-label={`Retirar a ${alumno?.nombre ?? 'alumno'}`}
                              className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-danger-soft hover:text-danger disabled:opacity-40"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <>
                            <Badge tono={participante.asistio ? 'success' : 'neutral'}>
                              {participante.asistio ? 'Asistió' : 'Sin asistencia'}
                            </Badge>
                            <Badge tono={participante.entrego ? 'success' : 'neutral'}>
                              {participante.entrego ? 'Entregó' : 'Sin entregable'}
                            </Badge>
                            {participante.acreditado && <Badge tono="primary">Acreditado</Badge>}
                          </>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}

            {editable && (
              <div className="flex items-start gap-2 border-t border-line bg-slate-50/60 px-4 py-3 text-2xs text-slate-500">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <p>
                  Al cerrar el taller se envía al coordinador. Solo se acreditarán los alumnos con
                  asistencia y entregable marcados.
                </p>
              </div>
            )}
          </Card>
        </div>
      )}

      <TallerFormModal
        abierto={modalEdicion}
        onCerrar={() => setModalEdicion(false)}
        onGuardado={setTaller}
        responsableId={taller?.responsableId ?? usuario.id}
        taller={taller}
      />

      <ConfirmDialog
        abierto={confirmarCierre}
        titulo="Cerrar taller"
        mensaje={
          <p>
            Se enviará <strong>{taller?.nombre}</strong> al coordinador para su aprobación y la
            edición quedará bloqueada. Solo se acreditará a quienes tengan asistencia y entregable
            marcados.
          </p>
        }
        textoConfirmar="Sí, cerrar taller"
        cargando={cerrando}
        onConfirmar={() => void cerrar()}
        onCerrar={() => setConfirmarCierre(false)}
      />

      <ConfirmDialog
        abierto={Boolean(porQuitar)}
        titulo="Retirar participante"
        mensaje="El alumno dejará de formar parte de este taller. Esta acción no afecta constancias ya aprobadas."
        textoConfirmar="Retirar"
        variante="danger"
        cargando={Boolean(actualizando)}
        onConfirmar={() => void quitar()}
        onCerrar={() => setPorQuitar(null)}
      />
    </>
  )
}

function BotonToggle({
  activo,
  etiqueta,
  onClick,
  disabled,
}: {
  activo: boolean
  etiqueta: string
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={activo}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors disabled:opacity-50 sm:min-h-0 sm:h-9',
        activo
          ? 'border-success/30 bg-success-soft text-success-dark'
          : 'border-line bg-surface text-slate-500 hover:bg-slate-50',
      )}
    >
      {activo ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      {etiqueta}
    </button>
  )
}
