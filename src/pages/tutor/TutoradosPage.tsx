import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Search,
  TriangleAlert,
  UserRound,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { AvanceAlumno, Usuario } from '@/types'
import { calcularAvances } from '@/services/avanceService'
import { listarTutorados } from '@/services/usuariosService'
import { CREDITOS } from '@/lib/constants'
import { etiquetaCredito, normalizarBusqueda } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { StatCard } from '@/components/ui/StatCard'
import { RiesgoBadge } from '@/components/ui/EstadoBadge'
import { cn } from '@/lib/utils'

type Filtro = 'todos' | 'riesgo' | 'corriente'

const FILTROS: { valor: Filtro; etiqueta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'riesgo', etiqueta: 'En riesgo' },
  { valor: 'corriente', etiqueta: 'Al corriente' },
]

export function TutorDashboard() {
  const { usuario } = useAuth()
  const [tutorados, setTutorados] = useState<Usuario[]>([])
  const [avances, setAvances] = useState<Record<string, AvanceAlumno>>({})
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [busqueda, setBusqueda] = useState('')

  const cargar = useCallback(async () => {
    if (!usuario) return
    setCargando(true)
    setError('')
    try {
      const datos = await listarTutorados(usuario.id)
      const calculados = await calcularAvances(datos)
      setTutorados(datos)
      setAvances(calculados)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar a tus tutorados.')
    } finally {
      setCargando(false)
    }
  }, [usuario])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const filtrados = useMemo(() => {
    const termino = normalizarBusqueda(busqueda.trim())
    return tutorados.filter((alumno) => {
      const avance = avances[alumno.id]
      if (filtro === 'riesgo' && !avance?.enRiesgo) return false
      if (filtro === 'corriente' && avance?.enRiesgo) return false
      if (!termino) return true
      return normalizarBusqueda(`${alumno.nombre} ${alumno.matricula}`).includes(termino)
    })
  }, [tutorados, avances, filtro, busqueda])

  const enRiesgo = Object.values(avances).filter((a) => a.enRiesgo).length
  const alCorriente = Object.values(avances).filter((a) => !a.enRiesgo).length

  if (!usuario) return null

  return (
    <>
      <PageHeader
        titulo="Mis tutorados"
        descripcion="Consulta el avance de tus alumnos y detecta a tiempo quiénes requieren acompañamiento."
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          titulo="Tutorados"
          valor={tutorados.length}
          detalle="Alumnos asignados"
          icono={<Users className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          titulo="En riesgo"
          valor={enRiesgo}
          detalle="Bajo el mínimo del semestre"
          icono={<TriangleAlert className="h-5 w-5" aria-hidden="true" />}
          tono="danger"
        />
        <StatCard
          titulo="Al corriente"
          valor={alCorriente}
          detalle="Cumplen el avance esperado"
          icono={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
          tono="success"
          className="col-span-2 sm:col-span-1"
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Filtrar tutorados"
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

        <div className="relative sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre o matrícula"
            aria-label="Buscar tutorados"
            className="input-base pl-9"
          />
        </div>
      </div>

      {error ? (
        <ErrorState mensaje={error} onReintentar={() => void cargar()} />
      ) : cargando ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, indice) => (
            <SkeletonCard key={indice} />
          ))}
        </div>
      ) : tutorados.length === 0 ? (
        <Card>
          <EmptyState
            icono={<UserRound className="h-12 w-12" aria-hidden="true" />}
            titulo="Aún no tienes tutorados asignados"
            descripcion="La coordinación académica asigna a los alumnos por tutor. Cuando te asignen alumnos aparecerán aquí."
          />
        </Card>
      ) : filtrados.length === 0 ? (
        <Card>
          <EmptyState
            icono={<Search className="h-12 w-12" aria-hidden="true" />}
            titulo="No encontramos tutorados"
            descripcion="Prueba con otro filtro o revisa el término de búsqueda."
            accion={
              <button
                type="button"
                onClick={() => {
                  setFiltro('todos')
                  setBusqueda('')
                }}
                className="text-sm font-medium text-accent hover:text-accent-hover"
              >
                Limpiar filtros
              </button>
            }
          />
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtrados.map((alumno) => {
            const avance = avances[alumno.id]
            if (!avance) return null
            return (
              <li key={alumno.id}>
                <Card className="flex h-full flex-col">
                  <div className="flex items-start gap-3 p-4">
                    <Avatar nombre={alumno.nombre} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {alumno.nombre}
                      </p>
                      <p className="mt-0.5 truncate text-2xs text-slate-500">
                        {alumno.matricula} · Semestre {alumno.semestre}
                      </p>
                      <p className="truncate text-2xs text-slate-400">{alumno.carrera}</p>
                    </div>
                    {avance.enRiesgo ? <RiesgoBadge /> : null}
                  </div>

                  <div className="flex-1 space-y-2.5 px-4 pb-4">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xs font-medium text-slate-500">Avance general</span>
                      <span className="tabular text-sm font-bold text-slate-900">
                        {avance.porcentajeTotal}%
                      </span>
                    </div>
                    <ProgressBar
                      valor={avance.porcentajeTotal}
                      color={avance.porcentajeTotal >= 100 ? 'bg-success' : 'bg-primary'}
                      etiqueta="Progreso general"
                      detalle={`${avance.totalHoras} / ${avance.totalRequeridas} hrs`}
                      tamano="sm"
                    />
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {CREDITOS.map((credito) => (
                        <div key={credito.tipo}>
                          <p className="truncate text-[10px] text-slate-400">
                            {etiquetaCredito(credito.tipo)}
                          </p>
                          <p className="tabular text-xs font-semibold text-slate-700">
                            {avance.creditos[credito.tipo].porcentaje}%
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 pt-1 text-2xs text-slate-500">
                      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Labs:{' '}
                        <span className={avance.laboratorios.lab1 ? 'text-success-dark' : ''}>
                          {avance.laboratorios.lab1 ? 'L1 ✓' : 'L1 pendiente'}
                        </span>{' '}
                        ·{' '}
                        <span className={avance.laboratorios.lab2 ? 'text-success-dark' : ''}>
                          {avance.laboratorios.lab2 ? 'L2 ✓' : 'L2 pendiente'}
                        </span>
                      </span>
                    </div>
                  </div>

                  <Link
                    to={`/tutor/tutorados/${alumno.id}`}
                    className="flex items-center justify-between border-t border-line px-4 py-3 text-xs font-medium text-accent transition-colors hover:bg-slate-50"
                  >
                    Ver expediente
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-4 flex items-start gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-2xs text-slate-500">
        <Badge tono="info">Solo lectura</Badge>
        <p className="leading-relaxed">
          Como tutor puedes consultar el expediente de tus alumnos, pero la validación de
          constancias corresponde únicamente al coordinador (RN-08).
        </p>
      </div>
    </>
  )
}
