import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  ChevronRight,
  Clock,
  FlaskConical,
  FolderOpen,
  ShieldCheck,
  Target,
  TriangleAlert,
  Upload,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { AvanceAlumno, Constancia } from '@/types'
import { CREDITOS, LABORATORIOS } from '@/lib/constants'
import { obtenerAvanceAlumno } from '@/services/avanceService'
import { listarConstanciasAlumno } from '@/services/constanciasService'
import { etiquetaCredito, formatearHoras } from '@/lib/utils'
import { Card, CardHeader } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { RiesgoBadge, EstadoLaboratorioBadge } from '@/components/ui/EstadoBadge'
import { SkeletonCard, Skeleton } from '@/components/ui/Skeleton'
import { ConstanciaItem } from '@/components/constancias/ConstanciaItem'

function saludo(): string {
  const hora = new Date().getHours()
  if (hora < 12) return 'Buenos días'
  if (hora < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

export function AlumnoDashboard() {
  const { usuario } = useAuth()
  const [avance, setAvance] = useState<AvanceAlumno | null>(null)
  const [constancias, setConstancias] = useState<Constancia[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    if (!usuario) return
    setCargando(true)
    setError('')
    try {
      const [avanceData, constanciasData] = await Promise.all([
        obtenerAvanceAlumno(usuario.id),
        listarConstanciasAlumno(usuario.id),
      ])
      setAvance(avanceData)
      setConstancias(constanciasData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar tu información.')
    } finally {
      setCargando(false)
    }
  }, [usuario])

  useEffect(() => {
    void cargar()
  }, [cargar])

  if (!usuario) return null

  const pendientes = constancias.filter((c) => c.estatus === 'pendiente').length
  const primerNombre = usuario.nombre.split(' ')[0]

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-2xs font-medium uppercase tracking-wide text-slate-400">
            {new Date().toLocaleDateString('es-MX', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
          <h1 className="mt-0.5 text-[1.25rem] font-bold text-slate-900 sm:text-2xl">
            {saludo()}, {primerNombre}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Semestre {usuario.semestre} · {usuario.carrera}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {avance?.enRiesgo ? (
            <RiesgoBadge />
          ) : (
            <Badge tono="success" punto>
              Al corriente
            </Badge>
          )}
          <Link to="/alumno/constancias/nueva" className="hidden sm:block">
            <Button
              iconoIzquierda={<Upload className="h-4 w-4" aria-hidden="true" />}
              tamano="md"
            >
              Subir constancia
            </Button>
          </Link>
        </div>
      </div>

      {error ? (
        <ErrorState mensaje={error} onReintentar={() => void cargar()} />
      ) : cargando || !avance ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <SkeletonCard className="lg:col-span-2" />
          <div className="app-card space-y-4 p-5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Créditos */}
          <Card className="lg:col-span-2">
            <CardHeader
              titulo="Avance de créditos"
              descripcion="3 créditos complementarios × 50 horas cada uno"
              icono={<Target className="h-5 w-5" aria-hidden="true" />}
              accion={
                <div className="text-right">
                  <p className="tabular text-2xl font-bold leading-none text-primary">
                    {avance.porcentajeTotal}%
                  </p>
                  <p className="tabular mt-1 text-2xs text-slate-500">
                    {formatearHoras(avance.totalHoras)} de {formatearHoras(avance.totalRequeridas)}
                  </p>
                </div>
              }
            />
            <div className="p-5">
              <ProgressBar
                valor={avance.porcentajeTotal}
                color={avance.porcentajeTotal >= 100 ? 'bg-success' : 'bg-primary'}
                etiqueta="Progreso general"
                detalle={`${avance.porcentajeTotal}%`}
                className="mb-5"
              />

              <div className="grid gap-4 sm:grid-cols-3">
                {CREDITOS.map((credito) => {
                  const datos = avance.creditos[credito.tipo]
                  return (
                    <div key={credito.tipo}>
                      <ProgressBar
                        valor={datos.porcentaje}
                        color={datos.porcentaje >= 100 ? 'bg-success' : 'bg-accent'}
                        etiqueta={etiquetaCredito(credito.tipo)}
                        detalle={`${datos.horas} / ${datos.requeridas} hrs — ${datos.porcentaje}%`}
                        tamano="sm"
                      />
                      <p className="mt-1.5 text-2xs text-slate-400">{credito.descripcion}</p>
                    </div>
                  )
                })}
              </div>

              <div className="mt-5 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-2xs leading-relaxed text-slate-500">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <p>
                  Las constancias en revisión aún no suman horas. Tu mínimo esperado para
                  semestre {usuario.semestre} es {avance.minimoRequerido}% de avance.
                </p>
              </div>
            </div>
          </Card>

          {/* Laboratorios */}
          <Card>
            <CardHeader
              titulo="Laboratorios"
              descripcion="InnovaTecNM y Proyectos Nodes"
              icono={<FlaskConical className="h-5 w-5" aria-hidden="true" />}
            />
            <div className="divide-y divide-line">
              {LABORATORIOS.map((laboratorio) => (
                <div key={laboratorio.id} className="flex items-start gap-3 p-4">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      avance.laboratorios[laboratorio.id]
                        ? 'bg-success-soft text-success'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {avance.laboratorios[laboratorio.id] ? (
                      <ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />
                    ) : (
                      <FlaskConical className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <p className="text-sm font-semibold text-slate-900">{laboratorio.nombre}</p>
                      <EstadoLaboratorioBadge
                        liberado={avance.laboratorios[laboratorio.id]}
                      />
                    </div>
                    <p className="mt-1 text-2xs leading-relaxed text-slate-500">
                      {laboratorio.descripcion}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-line p-4">
              <Link
                to="/alumno/constancias/nueva"
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
              >
                Subir constancia de laboratorio
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </div>
      )}

      {/* Constancias recientes */}
      <Card className="mt-4">
        <CardHeader
          titulo="Constancias recientes"
          descripcion="Tus últimos comprobantes y su estatus de revisión"
          icono={<FolderOpen className="h-5 w-5" aria-hidden="true" />}
          accion={
            <Link
              to="/alumno/constancias"
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
            >
              Ver historial
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />

        {cargando ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : error ? (
          <div className="p-5">
            <ErrorState compacto onReintentar={() => void cargar()} />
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
        ) : (
          <div className="divide-y divide-line">
            {constancias.slice(0, 3).map((constancia) => (
              <ConstanciaItem key={constancia.id} constancia={constancia} />
            ))}
          </div>
        )}

        {pendientes > 0 && (
          <div className="flex items-center gap-2 border-t border-line bg-warning-soft/40 px-5 py-3 text-xs text-warning-dark">
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            {pendientes === 1
              ? 'Tienes 1 constancia en revisión.'
              : `Tienes ${pendientes} constancias en revisión.`}
          </div>
        )}
      </Card>

      {avance?.enRiesgo && (
        <div className="mt-4 flex items-start gap-3 rounded-xl border border-danger/20 bg-danger-soft/50 p-4">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
          <div className="text-sm">
            <p className="font-semibold text-danger-dark">
              Tu avance está por debajo del mínimo esperado
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              Llevas {avance.porcentajeTotal}% y para tu semestre se espera al menos{' '}
              {avance.minimoRequerido}%. Sube nuevas constancias o inscríbete a un taller y acércate
              con tu tutor.
            </p>
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-2xs text-slate-500">
        <Award className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        Las constancias deben ser emitidas por el TecNM. Documentos externos pueden ser rechazados
        por el coordinador.
      </div>
    </>
  )
}
