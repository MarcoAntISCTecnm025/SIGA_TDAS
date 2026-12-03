import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  Presentation,
  Plus,
  Search,
  Users,
  XCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import type { EstatusTaller, Taller, Usuario } from '@/types'
import {
  aprobarTaller,
  devolverTaller,
  listarTodosTalleres,
} from '@/services/talleresService'
import { listarUsuarios } from '@/services/usuariosService'
import { etiquetaCredito, formatearFecha, formatearFechaHora } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Modal } from '@/components/ui/Modal'
import { SkeletonLista } from '@/components/ui/Skeleton'
import { StatCard } from '@/components/ui/StatCard'
import { EstadoTallerBadge } from '@/components/ui/EstadoBadge'
import { TallerFormModal } from '@/components/talleres/TallerFormModal'
import { cn } from '@/lib/utils'

type Filtro = 'todos' | EstatusTaller

const FILTROS: { valor: Filtro; etiqueta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'pendiente', etiqueta: 'Por aprobar' },
  { valor: 'abierto', etiqueta: 'Abiertos' },
  { valor: 'aprobado', etiqueta: 'Aprobados' },
  { valor: 'devuelto', etiqueta: 'Devueltos' },
]

export function TalleresCoordinadorPage() {
  const { usuario } = useAuth()
  const { notificar } = useToast()
  const [talleres, setTalleres] = useState<Taller[]>([])
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [busqueda, setBusqueda] = useState('')
  const [seleccionado, setSeleccionado] = useState<Taller | null>(null)
  const [confirmarAprobacion, setConfirmarAprobacion] = useState(false)
  const [procesando, setProcesando] = useState<'aprobar' | 'devolver' | null>(null)
  const [observaciones, setObservaciones] = useState('')
  const [errorDevolucion, setErrorDevolucion] = useState('')
  const [modalCrear, setModalCrear] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [talleresData, usuariosData] = await Promise.all([
        listarTodosTalleres(),
        listarUsuarios(),
      ])
      setTalleres(talleresData)
      setUsuarios(usuariosData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar los talleres.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const mapaUsuarios = useMemo(() => new Map(usuarios.map((u) => [u.id, u])), [usuarios])

  const filtrados = useMemo(() => {
    const termino = busqueda.trim().toLowerCase()
    return talleres.filter((taller) => {
      if (filtro !== 'todos' && taller.estatus !== filtro) return false
      if (!termino) return true
      return taller.nombre.toLowerCase().includes(termino)
    })
  }, [talleres, filtro, busqueda])

  const conteos = useMemo(
    () => ({
      todos: talleres.length,
      pendiente: talleres.filter((t) => t.estatus === 'pendiente').length,
      abierto: talleres.filter((t) => t.estatus === 'abierto').length,
      aprobado: talleres.filter((t) => t.estatus === 'aprobado').length,
      devuelto: talleres.filter((t) => t.estatus === 'devuelto').length,
    }),
    [talleres],
  )

  if (!usuario) return null

  const actualizarLocal = (actualizado: Taller) => {
    setTalleres((previos) => previos.map((t) => (t.id === actualizado.id ? actualizado : t)))
    setSeleccionado(actualizado)
  }

  const aprobar = async () => {
    if (!seleccionado) return
    setProcesando('aprobar')
    try {
      const actualizado = await aprobarTaller(seleccionado.id, usuario.id)
      actualizarLocal(actualizado)
      setConfirmarAprobacion(false)
      notificar({
        tipo: 'success',
        titulo: 'Taller aprobado',
        descripcion: 'Los alumnos que cumplieron ya tienen los créditos en su historial.',
      })
    } catch (err) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos aprobar el taller',
        descripcion: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setProcesando(null)
    }
  }

  const devolver = async () => {
    if (!seleccionado) return
    setErrorDevolucion('')
    if (observaciones.trim().length < 5) {
      setErrorDevolucion('Escribe las observaciones para devolver el taller (mínimo 5 caracteres).')
      return
    }
    setProcesando('devolver')
    try {
      const actualizado = await devolverTaller(seleccionado.id, observaciones)
      actualizarLocal(actualizado)
      setObservaciones('')
      notificar({
        tipo: 'warning',
        titulo: 'Taller devuelto al tutor',
        descripcion: 'El responsable podrá corregir y volver a cerrarlo.',
      })
    } catch (err) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos devolver el taller',
        descripcion: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setProcesando(null)
    }
  }

  const acreditables = seleccionado
    ? seleccionado.participantes.filter((p) => p.asistio && p.entrego)
    : []

  return (
    <>
      <PageHeader
        titulo="Talleres"
        descripcion="Supervisa todos los talleres de la extensión y valida los cierres enviados por los tutores."
        acciones={
          <Button
            onClick={() => setModalCrear(true)}
            iconoIzquierda={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Nuevo taller
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          titulo="Talleres"
          valor={talleres.length}
          icono={<Presentation className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          titulo="Por aprobar"
          valor={conteos.pendiente}
          icono={<Clock className="h-5 w-5" aria-hidden="true" />}
          tono="warning"
        />
        <StatCard
          titulo="Abiertos"
          valor={conteos.abierto}
          icono={<Users className="h-5 w-5" aria-hidden="true" />}
          tono="accent"
        />
        <StatCard
          titulo="Aprobados"
          valor={conteos.aprobado}
          icono={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
          tono="success"
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filtrar talleres">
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

        <div className="relative sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar taller"
            aria-label="Buscar talleres"
            className="input-base pl-9"
          />
        </div>
      </div>

      {error ? (
        <ErrorState mensaje={error} onReintentar={() => void cargar()} />
      ) : cargando ? (
        <SkeletonLista filas={3} />
      ) : filtrados.length === 0 ? (
        <Card>
          <EmptyState
            icono={<Presentation className="h-12 w-12" aria-hidden="true" />}
            titulo="Sin talleres en esta vista"
            descripcion="Cambia el filtro o el término de búsqueda para consultar otros talleres."
          />
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtrados.map((taller) => (
            <li key={taller.id}>
              <Card className="flex h-full flex-col">
                <div className="flex-1 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <EstadoTallerBadge estatus={taller.estatus} />
                    <span className="tabular text-2xs font-medium text-slate-500">
                      {taller.horas} hrs
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold leading-snug text-slate-900">
                    {taller.nombre}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                    {taller.descripcion}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge tono="primary">{etiquetaCredito(taller.tipoCredito)}</Badge>
                    <Badge tono="neutral" icono={<Users className="h-3.5 w-3.5" aria-hidden="true" />}>
                      {taller.participantes.length}
                    </Badge>
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-2xs text-slate-500">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {formatearFecha(taller.fechaInicio)} — {formatearFecha(taller.fechaFin)}
                  </p>
                  <p className="mt-1 text-2xs text-slate-400">
                    Responsable: {mapaUsuarios.get(taller.responsableId)?.nombre ?? '—'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSeleccionado(taller)
                    setObservaciones(taller.observaciones ?? '')
                    setErrorDevolucion('')
                  }}
                  className="flex items-center justify-between border-t border-line px-5 py-3 text-xs font-medium text-accent transition-colors hover:bg-slate-50"
                >
                  {taller.estatus === 'pendiente' ? 'Revisar cierre' : 'Ver detalle'}
                  <Eye className="h-4 w-4" aria-hidden="true" />
                </button>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Modal
        abierto={Boolean(seleccionado)}
        onCerrar={() => setSeleccionado(null)}
        titulo={seleccionado?.nombre ?? 'Detalle del taller'}
        descripcion={seleccionado ? `Responsable: ${mapaUsuarios.get(seleccionado.responsableId)?.nombre ?? '—'}` : undefined}
        maxWidth="sm:max-w-2xl"
        bloqueado={Boolean(procesando) || confirmarAprobacion}
        footer={
          seleccionado?.estatus === 'pendiente' ? (
            <>
              <Button
                variante="outline"
                onClick={() => void devolver()}
                cargando={procesando === 'devolver'}
                disabled={Boolean(procesando)}
                className="text-danger hover:border-danger/30 hover:bg-danger-soft/40"
                iconoIzquierda={<XCircle className="h-4 w-4" aria-hidden="true" />}
              >
                Devolver
              </Button>
              <Button
                variante="success"
                onClick={() => setConfirmarAprobacion(true)}
                disabled={Boolean(procesando)}
                iconoIzquierda={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              >
                Aprobar cierre
              </Button>
            </>
          ) : (
            <Button variante="outline" onClick={() => setSeleccionado(null)}>
              Cerrar
            </Button>
          )
        }
      >
        {seleccionado && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <EstadoTallerBadge estatus={seleccionado.estatus} />
              <Badge tono="primary">{etiquetaCredito(seleccionado.tipoCredito)}</Badge>
              <Badge tono="neutral">{seleccionado.horas} hrs</Badge>
              <Badge tono="neutral">{seleccionado.participantes.length} participantes</Badge>
            </div>

            <p className="text-sm leading-relaxed text-slate-600">{seleccionado.descripcion}</p>

            <p className="text-2xs text-slate-500">
              Periodo: {formatearFecha(seleccionado.fechaInicio)} —{' '}
              {formatearFecha(seleccionado.fechaFin)}
              {seleccionado.fechaAprobacion
                ? ` · Aprobado el ${formatearFechaHora(seleccionado.fechaAprobacion)}`
                : ''}
            </p>

            {seleccionado.estatus === 'abierto' && (
              <div className="flex items-start gap-2.5 rounded-lg bg-info-soft px-3 py-2.5 text-xs text-slate-600">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
                El taller sigue abierto. El tutor debe registrar asistencia y cerrarlo para enviarlo a
                validación.
              </div>
            )}

            {seleccionado.estatus === 'aprobado' && (
              <div className="flex items-start gap-2.5 rounded-lg bg-success-soft px-3 py-2.5 text-xs text-success-dark">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                Cierre aprobado. Los créditos ya se reflejan sin duplicados en el historial de los
                alumnos acreditados.
              </div>
            )}

            {seleccionado.estatus === 'devuelto' && seleccionado.observaciones && (
              <div className="rounded-lg bg-danger-soft/60 px-3 py-2.5 text-xs text-danger-dark">
                <p className="font-semibold">Observaciones enviadas al tutor</p>
                <p className="mt-0.5 text-slate-600">{seleccionado.observaciones}</p>
              </div>
            )}

            <div className="overflow-hidden rounded-lg border border-line">
              <div className="flex items-center justify-between bg-slate-50 px-3 py-2 text-2xs font-semibold uppercase tracking-wide text-slate-500">
                <span>Participantes</span>
                <span className="tabular normal-case">
                  {acreditables.length} de {seleccionado.participantes.length} cumplen
                </span>
              </div>
              <ul className="divide-y divide-line">
                {seleccionado.participantes.map((participante) => {
                  const alumno = mapaUsuarios.get(participante.alumnoId)
                  return (
                    <li
                      key={participante.alumnoId}
                      className="flex flex-wrap items-center gap-2 px-3 py-2.5"
                    >
                      <Avatar nombre={alumno?.nombre ?? 'Alumno'} tamano="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-slate-800">
                          {alumno?.nombre ?? 'Alumno'}
                        </p>
                        <p className="text-2xs text-slate-400">
                          {alumno?.matricula} · Semestre {alumno?.semestre}
                        </p>
                      </div>
                      <Badge tono={participante.asistio ? 'success' : 'neutral'}>
                        {participante.asistio ? 'Asistió' : 'Faltó'}
                      </Badge>
                      <Badge tono={participante.entrego ? 'success' : 'neutral'}>
                        {participante.entrego ? 'Entregó' : 'Sin entregable'}
                      </Badge>
                    </li>
                  )
                })}
              </ul>
            </div>

            {seleccionado.estatus === 'pendiente' && (
              <div>
                <label htmlFor="observaciones-taller" className="label-base">
                  Observaciones para devolver (opcional si apruebas)
                </label>
                <textarea
                  id="observaciones-taller"
                  value={observaciones}
                  onChange={(e) => {
                    setObservaciones(e.target.value)
                    if (errorDevolucion) setErrorDevolucion('')
                  }}
                  placeholder="Ej. Falta registrar el entregable de dos participantes…"
                  maxLength={300}
                  rows={3}
                  className="input-base min-h-[80px] resize-y"
                />
                {errorDevolucion && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
                    {errorDevolucion}
                  </p>
                )}
                <p className="mt-2 text-2xs text-slate-400">
                  Al aprobar se acreditarán {acreditables.length}{' '}
                  {acreditables.length === 1 ? 'alumno' : 'alumnos'} ({seleccionado.horas} hrs de
                  crédito {etiquetaCredito(seleccionado.tipoCredito)}).
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        abierto={confirmarAprobacion}
        titulo="Aprobar cierre de taller"
        mensaje={
          <p>
            Se acreditarán <strong>{acreditables.length} alumnos</strong> con{' '}
            {seleccionado?.horas} hrs de crédito {seleccionado ? etiquetaCredito(seleccionado.tipoCredito) : ''}{' '}
            y aparecerá en su historial. Esta acción es definitiva y no puede revertirse.
          </p>
        }
        textoConfirmar="Sí, aprobar y acreditar"
        variante="success"
        cargando={procesando === 'aprobar'}
        onConfirmar={() => void aprobar()}
        onCerrar={() => setConfirmarAprobacion(false)}
      />

      <TallerFormModal
        abierto={modalCrear}
        onCerrar={() => setModalCrear(false)}
        onGuardado={(taller) => setTalleres((previos) => [taller, ...previos])}
        responsableId={usuario.id}
      />
    </>
  )
}
