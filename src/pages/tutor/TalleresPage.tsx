import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  Clock,
  Plus,
  Presentation,
  Search,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { EstatusTaller, Taller } from '@/types'
import { listarTalleresPorResponsable } from '@/services/talleresService'
import { etiquetaCredito, formatearFecha } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { SkeletonLista } from '@/components/ui/Skeleton'
import { StatCard } from '@/components/ui/StatCard'
import { EstadoTallerBadge } from '@/components/ui/EstadoBadge'
import { TallerFormModal } from '@/components/talleres/TallerFormModal'
import { cn } from '@/lib/utils'

type Filtro = 'todos' | EstatusTaller

const FILTROS: { valor: Filtro; etiqueta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'abierto', etiqueta: 'Abiertos' },
  { valor: 'pendiente', etiqueta: 'Por aprobar' },
  { valor: 'aprobado', etiqueta: 'Aprobados' },
  { valor: 'devuelto', etiqueta: 'Devueltos' },
]

export function TalleresTutorPage() {
  const { usuario } = useAuth()
  const [talleres, setTalleres] = useState<Taller[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [modalAbierto, setModalAbierto] = useState(false)
  const [tallerEdicion, setTallerEdicion] = useState<Taller | null>(null)

  const cargar = useCallback(async () => {
    if (!usuario) return
    setCargando(true)
    setError('')
    try {
      setTalleres(await listarTalleresPorResponsable(usuario.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar tus talleres.')
    } finally {
      setCargando(false)
    }
  }, [usuario])

  useEffect(() => {
    void cargar()
  }, [cargar])

  if (!usuario) return null

  const filtrados = filtro === 'todos' ? talleres : talleres.filter((t) => t.estatus === filtro)
  const abiertos = talleres.filter((t) => t.estatus === 'abierto' || t.estatus === 'devuelto').length
  const pendientes = talleres.filter((t) => t.estatus === 'pendiente').length
  const aprobados = talleres.filter((t) => t.estatus === 'aprobado').length

  const alGuardar = (taller: Taller) => {
    setTalleres((previos) => {
      const existe = previos.some((t) => t.id === taller.id)
      return existe ? previos.map((t) => (t.id === taller.id ? taller : t)) : [taller, ...previos]
    })
  }

  return (
    <>
      <PageHeader
        titulo="Talleres"
        descripcion="Crea talleres, registra participantes y envíalos a validación cuando terminen."
        acciones={
          <Button
            onClick={() => {
              setTallerEdicion(null)
              setModalAbierto(true)
            }}
            iconoIzquierda={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Nuevo taller
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          titulo="Total"
          valor={talleres.length}
          icono={<Presentation className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          titulo="Editables"
          valor={abiertos}
          detalle="Abiertos o devueltos"
          icono={<Clock className="h-5 w-5" aria-hidden="true" />}
          tono="accent"
        />
        <StatCard
          titulo="Por aprobar"
          valor={pendientes}
          icono={<Users className="h-5 w-5" aria-hidden="true" />}
          tono="warning"
        />
        <StatCard
          titulo="Aprobados"
          valor={aprobados}
          icono={<Presentation className="h-5 w-5" aria-hidden="true" />}
          tono="success"
        />
      </div>

      <div
        className="scrollbar-slim -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1"
        role="tablist"
        aria-label="Filtrar talleres"
      >
        {FILTROS.map((opcion) => (
          <button
            key={opcion.valor}
            type="button"
            role="tab"
            aria-selected={filtro === opcion.valor}
            onClick={() => setFiltro(opcion.valor)}
            className={cn(
              'min-h-[44px] shrink-0 rounded-full border px-3.5 text-xs font-medium transition-colors',
              filtro === opcion.valor
                ? 'border-primary bg-primary text-white'
                : 'border-line bg-surface text-slate-600 hover:border-slate-300',
            )}
          >
            {opcion.etiqueta}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState mensaje={error} onReintentar={() => void cargar()} />
      ) : cargando ? (
        <SkeletonLista filas={3} />
      ) : talleres.length === 0 ? (
        <Card>
          <EmptyState
            icono={<Presentation className="h-12 w-12" aria-hidden="true" />}
            titulo="Aún no has creado talleres"
            descripcion="Crea tu primer taller para ofrecer una actividad acreditable a los alumnos de cualquier carrera y semestre."
            accion={
              <Button
                onClick={() => {
                  setTallerEdicion(null)
                  setModalAbierto(true)
                }}
                iconoIzquierda={<Plus className="h-4 w-4" aria-hidden="true" />}
              >
                Crear mi primer taller
              </Button>
            }
          />
        </Card>
      ) : filtrados.length === 0 ? (
        <Card>
          <EmptyState
            icono={<Search className="h-12 w-12" aria-hidden="true" />}
            titulo="Sin talleres en este estatus"
            descripcion="Cambia el filtro para consultar el resto de tus talleres."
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

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge tono="primary">{etiquetaCredito(taller.tipoCredito)}</Badge>
                    <Badge tono="neutral" icono={<Users className="h-3.5 w-3.5" aria-hidden="true" />}>
                      {taller.participantes.length} participantes
                    </Badge>
                  </div>

                  <p className="mt-3 flex items-center gap-1.5 text-2xs text-slate-500">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {formatearFecha(taller.fechaInicio)} — {formatearFecha(taller.fechaFin)}
                  </p>

                  {taller.estatus === 'devuelto' && taller.observaciones && (
                    <p className="mt-3 rounded-lg bg-danger-soft/60 px-3 py-2 text-2xs text-danger-dark">
                      <span className="font-semibold">Observaciones: </span>
                      {taller.observaciones}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3">
                  <Link
                    to={`/tutor/talleres/${taller.id}`}
                    className="text-xs font-medium text-accent hover:text-accent-hover"
                  >
                    Gestionar taller
                  </Link>
                  {(taller.estatus === 'abierto' || taller.estatus === 'devuelto') && (
                    <button
                      type="button"
                      onClick={() => {
                        setTallerEdicion(taller)
                        setModalAbierto(true)
                      }}
                      className="text-2xs font-medium text-slate-500 hover:text-primary"
                    >
                      Editar datos
                    </button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <TallerFormModal
        abierto={modalAbierto}
        onCerrar={() => setModalAbierto(false)}
        onGuardado={alGuardar}
        responsableId={usuario.id}
        taller={tallerEdicion}
      />
    </>
  )
}
