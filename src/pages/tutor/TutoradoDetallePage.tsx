import { useCallback, useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import {
  BookOpen,
  FileText,
  FlaskConical,
  Mail,
  ShieldCheck,
  Target,
  TriangleAlert,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { AvanceAlumno, Constancia, Usuario } from '@/types'
import { obtenerUsuario } from '@/services/usuariosService'
import { obtenerAvanceAlumno } from '@/services/avanceService'
import { listarConstanciasAlumno } from '@/services/constanciasService'
import { CREDITOS, LABORATORIOS } from '@/lib/constants'
import { etiquetaCredito, formatearHoras } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { SkeletonTable, Skeleton } from '@/components/ui/Skeleton'
import { ConstanciaItem } from '@/components/constancias/ConstanciaItem'
import { EstadoLaboratorioBadge, RiesgoBadge } from '@/components/ui/EstadoBadge'

export function TutoradoDetallePage() {
  const { id } = useParams<{ id: string }>()
  const { usuario } = useAuth()
  const [alumno, setAlumno] = useState<Usuario | null>(null)
  const [avance, setAvance] = useState<AvanceAlumno | null>(null)
  const [constancias, setConstancias] = useState<Constancia[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [noEncontrado, setNoEncontrado] = useState(false)

  const cargar = useCallback(async () => {
    if (!id) return
    setCargando(true)
    setError('')
    try {
      const dato = await obtenerUsuario(id)
      if (!dato) {
        setNoEncontrado(true)
        return
      }
      setAlumno(dato)
      const [avanceData, constanciasData] = await Promise.all([
        obtenerAvanceAlumno(id),
        listarConstanciasAlumno(id),
      ])
      setAvance(avanceData)
      setConstancias(constanciasData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar el expediente.')
    } finally {
      setCargando(false)
    }
  }, [id])

  useEffect(() => {
    void cargar()
  }, [cargar])

  if (!usuario) return null
  if (noEncontrado) {
    return <Navigate to="/403" replace />
  }

  // Solo el tutor asignado puede consultar el expediente (RN-08).
  if (alumno && alumno.tutorId !== usuario.id) {
    return <Navigate to="/403" replace />
  }

  return (
    <>
      <PageHeader
        titulo="Expediente del alumno"
        descripcion="Consulta de solo lectura: créditos, laboratorios y constancias."
        volverA="/tutor"
        volverTexto="Volver a tutorados"
        acciones={<Badge tono="info">Solo lectura</Badge>}
      />

      {error ? (
        <ErrorState mensaje={error} onReintentar={() => void cargar()} />
      ) : cargando || !alumno || !avance ? (
        <div className="space-y-4">
          <div className="app-card flex items-center gap-4 p-5">
            <Skeleton className="h-14 w-14 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
          <div className="app-card">
            <SkeletonTable filas={4} />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <Card>
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <Avatar nombre={alumno.nombre} tamano="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-slate-900">{alumno.nombre}</h2>
                  {avance.enRiesgo && <RiesgoBadge />}
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Matrícula {alumno.matricula} · {alumno.carrera} · Semestre {alumno.semestre}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-2xs text-slate-500">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  {alumno.email}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 px-4 py-3 text-center">
                <p className="tabular text-2xl font-bold text-primary">{avance.porcentajeTotal}%</p>
                <p className="text-2xs text-slate-500">avance general</p>
              </div>
            </div>
            {avance.enRiesgo && (
              <div className="flex items-start gap-2.5 border-t border-danger/15 bg-danger-soft/50 px-5 py-3 text-xs text-danger-dark">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  Está por debajo del mínimo esperado para su semestre ({avance.minimoRequerido}%).
                  Considera agendar una tutoría de acompañamiento.
                </p>
              </div>
            )}
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader
                titulo="Avance de créditos"
                descripcion="Horas acreditadas por tipo de crédito complementario"
                icono={<Target className="h-5 w-5" aria-hidden="true" />}
                accion={
                  <span className="tabular text-xs font-medium text-slate-500">
                    {formatearHoras(avance.totalHoras)} / {formatearHoras(avance.totalRequeridas)}
                  </span>
                }
              />
              <div className="grid gap-4 p-5 sm:grid-cols-3">
                {CREDITOS.map((credito) => {
                  const datos = avance.creditos[credito.tipo]
                  return (
                    <div key={credito.tipo}>
                      <ProgressBar
                        valor={datos.porcentaje}
                        color={datos.porcentaje >= 100 ? 'bg-success' : 'bg-accent'}
                        etiqueta={etiquetaCredito(credito.tipo)}
                        detalle={`${datos.horas}/${datos.requeridas} hrs`}
                        tamano="sm"
                      />
                      <p className="mt-1.5 text-2xs text-slate-400">{datos.porcentaje}%</p>
                    </div>
                  )
                })}
              </div>
            </Card>

            <Card>
              <CardHeader
                titulo="Laboratorios"
                descripcion="InnovaTecNM y Nodes"
                icono={<FlaskConical className="h-5 w-5" aria-hidden="true" />}
              />
              <div className="divide-y divide-line">
                {LABORATORIOS.map((laboratorio) => {
                  const liberado = avance.laboratorios[laboratorio.id]
                  return (
                    <div key={laboratorio.id} className="flex items-start justify-between gap-3 p-4">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800">{laboratorio.nombre}</p>
                        <p className="mt-0.5 text-2xs leading-relaxed text-slate-500">
                          {laboratorio.descripcion}
                        </p>
                      </div>
                      <EstadoLaboratorioBadge liberado={liberado} />
                    </div>
                  )
                })}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              titulo="Constancias del alumno"
              descripcion={`${constancias.length} comprobantes registrados`}
              icono={<FileText className="h-5 w-5" aria-hidden="true" />}
            />
            {constancias.length === 0 ? (
              <EmptyState
                icono={<BookOpen className="h-12 w-12" aria-hidden="true" />}
                titulo="Sin constancias registradas"
                descripcion="El alumno todavía no ha subido comprobantes. Puedes invitarlo a hacerlo en su próxima tutoría."
              />
            ) : (
              <div className="divide-y divide-line">
                {constancias.map((constancia) => (
                  <ConstanciaItem key={constancia.id} constancia={constancia} />
                ))}
              </div>
            )}
          </Card>

          <div className="flex items-start gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-2xs text-slate-500">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
            <p className="leading-relaxed">
              Los tutores tienen acceso de consulta; aprobar o rechazar constancias es facultad
              exclusiva del coordinador académico (RN-08).
            </p>
          </div>
        </div>
      )}
    </>
  )
}
