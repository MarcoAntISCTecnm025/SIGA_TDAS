import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderOpen, Search, Upload } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { Constancia, EstatusConstancia } from '@/types'
import { listarConstanciasAlumno } from '@/services/constanciasService'
import { normalizarBusqueda } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { SkeletonTable } from '@/components/ui/Skeleton'
import { ConstanciaItem } from '@/components/constancias/ConstanciaItem'
import { cn } from '@/lib/utils'

type Filtro = 'todas' | EstatusConstancia

const FILTROS: { valor: Filtro; etiqueta: string }[] = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'pendiente', etiqueta: 'Pendientes' },
  { valor: 'aprobada', etiqueta: 'Aprobadas' },
  { valor: 'rechazada', etiqueta: 'Rechazadas' },
]

export function HistorialPage() {
  const { usuario } = useAuth()
  const [constancias, setConstancias] = useState<Constancia[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [busqueda, setBusqueda] = useState('')

  const cargar = useCallback(async () => {
    if (!usuario) return
    setCargando(true)
    setError('')
    try {
      setConstancias(await listarConstanciasAlumno(usuario.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar tu historial.')
    } finally {
      setCargando(false)
    }
  }, [usuario])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const conteos = useMemo(
    () => ({
      todas: constancias.length,
      pendiente: constancias.filter((c) => c.estatus === 'pendiente').length,
      aprobada: constancias.filter((c) => c.estatus === 'aprobada').length,
      rechazada: constancias.filter((c) => c.estatus === 'rechazada').length,
    }),
    [constancias],
  )

  const filtradas = useMemo(() => {
    const termino = normalizarBusqueda(busqueda.trim())
    return constancias.filter((constancia) => {
      if (filtro !== 'todas' && constancia.estatus !== filtro) return false
      if (!termino) return true
      return normalizarBusqueda(
        `${constancia.descripcion} ${constancia.archivoNombre}`,
      ).includes(termino)
    })
  }, [constancias, filtro, busqueda])

  if (!usuario) return null

  return (
    <>
      <PageHeader
        titulo="Historial de constancias"
        descripcion="Consulta el estatus de cada comprobante y los motivos de rechazo."
        acciones={
          <Link to="/alumno/constancias/nueva">
            <Button iconoIzquierda={<Upload className="h-4 w-4" aria-hidden="true" />}>
              Subir constancia
            </Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="scrollbar-slim -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
          role="tablist"
          aria-label="Filtrar constancias por estatus"
        >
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
                  : 'border-line bg-surface text-slate-600 hover:border-slate-300 hover:bg-slate-50',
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
            placeholder="Buscar por actividad o archivo"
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
        ) : constancias.length === 0 ? (
          <EmptyState
            icono={<FolderOpen className="h-12 w-12" aria-hidden="true" />}
            titulo="Aún no has subido constancias"
            descripcion="Sube tus comprobantes en PDF o foto para comenzar a sumar tus créditos complementarios."
            accion={
              <Link to="/alumno/constancias/nueva">
                <Button iconoIzquierda={<Upload className="h-4 w-4" aria-hidden="true" />}>
                  Subir mi primera constancia
                </Button>
              </Link>
            }
          />
        ) : filtradas.length === 0 ? (
          <EmptyState
            icono={<Search className="h-12 w-12" aria-hidden="true" />}
            titulo="No encontramos constancias"
            descripcion="Prueba con otro estatus o cambia el término de búsqueda."
            accion={
              <Button
                variante="outline"
                onClick={() => {
                  setFiltro('todas')
                  setBusqueda('')
                }}
              >
                Limpiar filtros
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-line">
            {filtradas.map((constancia) => (
              <ConstanciaItem key={constancia.id} constancia={constancia} />
            ))}
          </div>
        )}
      </Card>

      <p className="mt-3 px-1 text-2xs text-slate-400">
        {filtradas.length} de {constancias.length} constancias · Los comprobantes aprobados no
        pueden modificarse; si requieres corregir uno rechazado, sube una nueva constancia.
      </p>
    </>
  )
}
