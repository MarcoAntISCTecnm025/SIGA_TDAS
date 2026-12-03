import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Presentation,
  TriangleAlert,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { AvanceAlumno, Constancia, Taller, Usuario } from '@/types'
import { listarUsuarios } from '@/services/usuariosService'
import { listarConstancias } from '@/services/constanciasService'
import { listarTodosTalleres } from '@/services/talleresService'
import { calcularAvances } from '@/services/avanceService'
import { ETIQUETA_ROL, SEMESTRES } from '@/lib/constants'
import { formatearFecha } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatCard } from '@/components/ui/StatCard'
import { Avatar } from '@/components/ui/Avatar'
import { RiesgoBadge, EstadoTallerBadge } from '@/components/ui/EstadoBadge'

export function CoordinadorDashboard() {
  const { usuario } = useAuth()
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [constancias, setConstancias] = useState<Constancia[]>([])
  const [talleres, setTalleres] = useState<Taller[]>([])
  const [avances, setAvances] = useState<Record<string, AvanceAlumno>>({})
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [usuariosData, constanciasData, talleresData] = await Promise.all([
        listarUsuarios(),
        listarConstancias(),
        listarTodosTalleres(),
      ])
      const alumnos = usuariosData.filter((u) => u.rol === 'alumno' && u.activo)
      const avancesData = await calcularAvances(alumnos)
      setUsuarios(usuariosData)
      setConstancias(constanciasData)
      setTalleres(talleresData)
      setAvances(avancesData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar el panel.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  if (!usuario) return null

  const alumnos = usuarios.filter((u) => u.rol === 'alumno' && u.activo)
  const pendientes = constancias.filter((c) => c.estatus === 'pendiente')
  const talleresPendientes = talleres.filter((t) => t.estatus === 'pendiente')
  const enRiesgo = alumnos
    .filter((alumno) => avances[alumno.id]?.enRiesgo)
    .sort((a, b) => (avances[a.id]?.porcentajeTotal ?? 0) - (avances[b.id]?.porcentajeTotal ?? 0))
    .slice(0, 5)
  const mapaUsuarios = new Map(usuarios.map((u) => [u.id, u]))
  const nombreAlumno = (id: string) => mapaUsuarios.get(id)?.nombre ?? 'Alumno'

  if (error) {
    return (
      <>
        <PageHeader titulo="Panel general" descripcion="Supervisión de la unidad académica." />
        <ErrorState mensaje={error} onReintentar={() => void cargar()} />
      </>
    )
  }

  return (
    <>
      <PageHeader
        titulo="Panel general"
        descripcion="Supervisa la unidad, valida constancias y acompaña a los alumnos en riesgo."
        acciones={
          <>
            <Link to="/coordinador/reportes">
              <Button
                variante="outline"
                iconoIzquierda={<FileSpreadsheet className="h-4 w-4" aria-hidden="true" />}
              >
                Reportes
              </Button>
            </Link>
            <Link to="/coordinador/validaciones">
              <Button iconoIzquierda={<ClipboardCheck className="h-4 w-4" aria-hidden="true" />}>
                Validar constancias
              </Button>
            </Link>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          titulo="Alumnos activos"
          valor={alumnos.length}
          detalle={`${usuarios.filter((u) => u.rol === 'tutor').length} tutores`}
          icono={<Users className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          titulo="Por validar"
          valor={pendientes.length}
          detalle="Constancias pendientes"
          icono={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
          tono="warning"
        />
        <StatCard
          titulo="Talleres por aprobar"
          valor={talleresPendientes.length}
          detalle="Cierres esperando revisión"
          icono={<Presentation className="h-5 w-5" aria-hidden="true" />}
          tono="accent"
        />
        <StatCard
          titulo="En riesgo"
          valor={Object.values(avances).filter((a) => a.enRiesgo).length}
          detalle="Bajo el mínimo por semestre"
          icono={<TriangleAlert className="h-5 w-5" aria-hidden="true" />}
          tono="danger"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            titulo="Constancias por validar"
            descripcion="Las más recientes esperando tu decisión"
            icono={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
            accion={
              <Link
                to="/coordinador/validaciones"
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
              >
                Ver bandeja
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />

          {cargando ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, indice) => (
                <div key={indice} className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : pendientes.length === 0 ? (
            <EmptyState
              icono={<CheckCircle2 className="h-12 w-12" aria-hidden="true" />}
              titulo="No hay constancias pendientes"
              descripcion="Toda la bandeja está al día. Las nuevas cargas de los alumnos aparecerán aquí."
            />
          ) : (
            <ul className="divide-y divide-line">
              {pendientes.slice(0, 4).map((constancia) => (
                <li key={constancia.id}>
                  <Link
                    to="/coordinador/validaciones"
                    className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50"
                  >
                    <Avatar nombre={nombreAlumno(constancia.alumnoId)} tamano="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {constancia.descripcion}
                      </p>
                      <p className="truncate text-2xs text-slate-500">
                        {nombreAlumno(constancia.alumnoId)} · {formatearFecha(constancia.fechaSubida)}
                      </p>
                    </div>
                    <Badge tono="warning" punto>
                      Pendiente
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            titulo="Alumnos en riesgo"
            descripcion="Menor avance respecto a su semestre"
            icono={<TriangleAlert className="h-5 w-5" aria-hidden="true" />}
            accion={
              <Link
                to="/coordinador/reportes"
                className="text-xs font-medium text-accent hover:text-accent-hover"
              >
                Reporte
              </Link>
            }
          />
          {cargando ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, indice) => (
                <Skeleton key={indice} className="h-10 w-full" />
              ))}
            </div>
          ) : enRiesgo.length === 0 ? (
            <EmptyState
              icono={<CheckCircle2 className="h-10 w-10" aria-hidden="true" />}
              titulo="Sin alumnos en riesgo"
              descripcion="Todos cumplen el avance mínimo configurado."
            />
          ) : (
            <ul className="divide-y divide-line">
              {enRiesgo.map((alumno) => {
                const avance = avances[alumno.id]
                return (
                  <li key={alumno.id} className="flex items-center gap-3 px-4 py-3">
                    <Avatar nombre={alumno.nombre} tamano="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-slate-900">{alumno.nombre}</p>
                      <p className="text-2xs text-slate-500">
                        Semestre {alumno.semestre} · {avance?.porcentajeTotal ?? 0}% (mín.{' '}
                        {avance?.minimoRequerido ?? 0}%)
                      </p>
                    </div>
                    <RiesgoBadge />
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          titulo="Talleres pendientes de aprobación"
          descripcion="Cierres enviados por tutores que requieren tu validación"
          icono={<Presentation className="h-5 w-5" aria-hidden="true" />}
          accion={
            <Link
              to="/coordinador/talleres"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
            >
              Gestionar talleres
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />
        {cargando ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : talleresPendientes.length === 0 ? (
          <EmptyState
            icono={<CheckCircle2 className="h-10 w-10" aria-hidden="true" />}
            titulo="No hay talleres por aprobar"
            descripcion="Cuando un tutor cierre un taller, aparecerá aquí para su validación."
          />
        ) : (
          <ul className="divide-y divide-line">
            {talleresPendientes.map((taller) => (
              <li
                key={taller.id}
                className="flex flex-wrap items-center gap-3 px-5 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{taller.nombre}</p>
                  <p className="text-2xs text-slate-500">
                    {taller.participantes.length} participantes · {taller.horas} hrs ·{' '}
                    {mapaUsuarios.get(taller.responsableId)?.nombre ?? 'Responsable'}
                  </p>
                </div>
                <EstadoTallerBadge estatus={taller.estatus} />
                <Link to="/coordinador/talleres">
                  <Button variante="outline" tamano="sm">
                    Revisar
                  </Button>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SEMESTRES.map((semestre) => {
          const delSemestre = alumnos.filter((a) => a.semestre === semestre)
          const riesgo = delSemestre.filter((a) => avances[a.id]?.enRiesgo).length
          return (
            <div key={semestre} className="app-card p-3.5">
              <p className="text-2xs font-medium text-slate-500">Semestre {semestre}</p>
              <p className="tabular mt-1 text-lg font-bold text-slate-900">{delSemestre.length}</p>
              <p className="text-2xs text-slate-400">
                {riesgo > 0 ? `${riesgo} en riesgo` : 'Sin alertas'}
              </p>
            </div>
          )
        })}
      </div>

      <p className="mt-4 text-2xs text-slate-400">
        {ETIQUETA_ROL.coordinador} · Los cambios en reglas y mínimos aplican a nuevas validaciones
        sin alterar lo ya aprobado.
      </p>
    </>
  )
}
