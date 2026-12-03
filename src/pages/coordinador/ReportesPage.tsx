import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Download,
  FileSpreadsheet,
  Filter,
  RefreshCw,
  Search,
  TriangleAlert,
  Users,
} from 'lucide-react'
import { useToast } from '@/context/ToastContext'
import type { Carrera } from '@/types'
import { obtenerReporteAvance, type FilaReporte } from '@/services/reportsService'
import { CARRERAS, SEMESTRES } from '@/lib/constants'
import { descargarCSV, formatearFechaHora } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Field, Select } from '@/components/ui/FormControls'
import { SkeletonTable } from '@/components/ui/Skeleton'
import { StatCard } from '@/components/ui/StatCard'
import { RiesgoBadge } from '@/components/ui/EstadoBadge'

export function ReportesPage() {
  const { notificar } = useToast()
  const [filas, setFilas] = useState<FilaReporte[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [carrera, setCarrera] = useState<Carrera | 'todas'>('todas')
  const [semestre, setSemestre] = useState<number | 'todos'>('todos')
  const [soloRiesgo, setSoloRiesgo] = useState(false)
  const [generadoEn, setGeneradoEn] = useState(new Date())

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const datos = await obtenerReporteAvance({ carrera, semestre, soloRiesgo })
      setFilas(datos)
      setGeneradoEn(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos generar el reporte.')
    } finally {
      setCargando(false)
    }
  }, [carrera, semestre, soloRiesgo])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const resumen = useMemo(() => {
    const enRiesgo = filas.filter((f) => f.avance.enRiesgo).length
    const promedio = filas.length
      ? Math.round(filas.reduce((total, f) => total + f.avance.porcentajeTotal, 0) / filas.length)
      : 0
    const ambosLabs = filas.filter(
      (f) => f.avance.laboratorios.lab1 && f.avance.laboratorios.lab2,
    ).length
    const totalHoras = filas.reduce((total, f) => total + f.avance.totalHoras, 0)
    return { enRiesgo, promedio, ambosLabs, totalHoras }
  }, [filas])

  const descargar = () => {
    if (!filas.length) {
      notificar({
        tipo: 'warning',
        titulo: 'No hay datos para exportar',
        descripcion: 'Ajusta los filtros para generar un reporte con resultados.',
      })
      return
    }

    const encabezados = [
      'Alumno',
      'Matrícula',
      'Carrera',
      'Semestre',
      'Tutor',
      'Horas cultural',
      'Horas deportiva',
      'Horas académica',
      'Horas totales',
      'Avance %',
      'Mínimo esperado %',
      'Laboratorio 1',
      'Laboratorio 2',
      'En riesgo',
    ]

    const filasCsv = filas.map(({ alumno, avance, tutorNombre }) => [
      alumno.nombre,
      alumno.matricula,
      alumno.carrera,
      alumno.semestre,
      tutorNombre,
      avance.creditos.cultural.horas,
      avance.creditos.deportiva.horas,
      avance.creditos.academica.horas,
      avance.totalHoras,
      avance.porcentajeTotal,
      avance.minimoRequerido,
      avance.laboratorios.lab1 ? 'Liberado' : 'Pendiente',
      avance.laboratorios.lab2 ? 'Liberado' : 'Pendiente',
      avance.enRiesgo ? 'Sí' : 'No',
    ])

    const totales = [
      'TOTALES',
      '',
      '',
      '',
      '',
      filas.reduce((t, f) => t + f.avance.creditos.cultural.horas, 0),
      filas.reduce((t, f) => t + f.avance.creditos.deportiva.horas, 0),
      filas.reduce((t, f) => t + f.avance.creditos.academica.horas, 0),
      resumen.totalHoras,
      resumen.promedio,
      '',
      '',
      '',
      `${resumen.enRiesgo} en riesgo`,
    ]

    const marca = new Date()
    const nombreArchivo = `reporte-avance-${marca.toISOString().slice(0, 10)}-${marca
      .toTimeString()
      .slice(0, 5)
      .replace(':', '')}.csv`

    descargarCSV(nombreArchivo, encabezados, [...filasCsv, totales], [
      ['Reporte de avance — Sistema de Actividades Complementarias y Laboratorios'],
      ['TecNM Campus Querétaro, Extensión Cadereyta de Montes'],
      [`Generado: ${formatearFechaHora(marca.toISOString())}`],
      [`Filtros: carrera ${carrera}, semestre ${semestre}, solo riesgo ${soloRiesgo ? 'sí' : 'no'}`],
      [],
    ])

    notificar({
      tipo: 'success',
      titulo: 'Reporte descargado',
      descripcion: `${filas.length} alumnos incluidos. El archivo contiene fecha y hora de generación.`,
    })
  }

  return (
    <>
      <PageHeader
        titulo="Reportes de avance"
        descripcion="Descarga el avance general por carrera o semestre. Los totales se calculan desde la base de datos."
        acciones={
          <>
            <Button
              variante="outline"
              onClick={() => void cargar()}
              disabled={cargando}
              iconoIzquierda={<RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} aria-hidden="true" />}
            >
              Actualizar
            </Button>
            <Button
              onClick={descargar}
              disabled={cargando || filas.length === 0}
              iconoIzquierda={<Download className="h-4 w-4" aria-hidden="true" />}
            >
              Descargar CSV
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          titulo="Alumnos incluidos"
          valor={filas.length}
          icono={<Users className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          titulo="Promedio de avance"
          valor={`${resumen.promedio}%`}
          icono={<FileSpreadsheet className="h-5 w-5" aria-hidden="true" />}
          tono="accent"
        />
        <StatCard
          titulo="En riesgo"
          valor={resumen.enRiesgo}
          icono={<TriangleAlert className="h-5 w-5" aria-hidden="true" />}
          tono="danger"
        />
        <StatCard
          titulo="Ambos laboratorios"
          valor={resumen.ambosLabs}
          detalle="Alumnos con L1 y L2 liberados"
          icono={<Search className="h-5 w-5" aria-hidden="true" />}
          tono="success"
        />
      </div>

      <Card className="mb-4">
        <CardHeader
          titulo="Filtros del reporte"
          descripcion="El CSV respeta exactamente los filtros seleccionados"
          icono={<Filter className="h-5 w-5" aria-hidden="true" />}
        />
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Carrera" htmlFor="reporte-carrera">
            <Select
              id="reporte-carrera"
              value={carrera}
              onChange={(e) => setCarrera(e.target.value as Carrera | 'todas')}
            >
              <option value="todas">Todas las carreras</option>
              {CARRERAS.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {opcion}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Semestre" htmlFor="reporte-semestre">
            <Select
              id="reporte-semestre"
              value={String(semestre)}
              onChange={(e) =>
                setSemestre(e.target.value === 'todos' ? 'todos' : Number(e.target.value))
              }
            >
              <option value="todos">Todos los semestres</option>
              {SEMESTRES.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {opcion}° semestre
                </option>
              ))}
            </Select>
          </Field>

          <div className="flex items-end">
            <label className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 text-sm text-slate-700 hover:bg-slate-50">
              <input
                type="checkbox"
                checked={soloRiesgo}
                onChange={(e) => setSoloRiesgo(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-accent"
              />
              Solo alumnos en riesgo
            </label>
          </div>

          <div className="flex items-end">
            <p className="w-full rounded-lg bg-slate-50 px-3 py-2.5 text-2xs text-slate-500">
              Generado: {formatearFechaHora(generadoEn.toISOString())}
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          titulo="Vista previa"
          descripcion={`${filas.length} alumnos · ${resumen.totalHoras} horas acumuladas en el filtro`}
          icono={<FileSpreadsheet className="h-5 w-5" aria-hidden="true" />}
        />

        {cargando ? (
          <SkeletonTable filas={6} />
        ) : error ? (
          <div className="p-5">
            <ErrorState mensaje={error} onReintentar={() => void cargar()} />
          </div>
        ) : filas.length === 0 ? (
          <EmptyState
            icono={<Search className="h-12 w-12" aria-hidden="true" />}
            titulo="Sin resultados para estos filtros"
            descripcion="Prueba con otra carrera, semestre o desactiva el filtro de riesgo."
            accion={
              <Button
                variante="outline"
                onClick={() => {
                  setCarrera('todas')
                  setSemestre('todos')
                  setSoloRiesgo(false)
                }}
              >
                Limpiar filtros
              </Button>
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-line">
                <thead className="table-head">
                  <tr>
                    <th scope="col" className="px-5 py-3">Alumno</th>
                    <th scope="col" className="px-5 py-3">Carrera / Semestre</th>
                    <th scope="col" className="px-5 py-3">Tutor</th>
                    <th scope="col" className="px-5 py-3 text-center">C</th>
                    <th scope="col" className="px-5 py-3 text-center">D</th>
                    <th scope="col" className="px-5 py-3 text-center">A</th>
                    <th scope="col" className="px-5 py-3 text-right">Avance</th>
                    <th scope="col" className="px-5 py-3 text-center">Labs</th>
                    <th scope="col" className="px-5 py-3 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filas.map(({ alumno, avance, tutorNombre }) => (
                    <tr key={alumno.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar nombre={alumno.nombre} tamano="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {alumno.nombre}
                            </p>
                            <p className="text-2xs text-slate-500">{alumno.matricula}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">
                        <p>{alumno.carrera}</p>
                        <p className="text-2xs text-slate-400">Semestre {alumno.semestre}</p>
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600">{tutorNombre}</td>
                      <td className="tabular px-3 py-3 text-center text-xs text-slate-600">
                        {avance.creditos.cultural.horas}
                      </td>
                      <td className="tabular px-3 py-3 text-center text-xs text-slate-600">
                        {avance.creditos.deportiva.horas}
                      </td>
                      <td className="tabular px-3 py-3 text-center text-xs text-slate-600">
                        {avance.creditos.academica.horas}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span className="tabular text-sm font-semibold text-slate-900">
                          {avance.porcentajeTotal}%
                        </span>
                        <p className="text-2xs text-slate-400">mín. {avance.minimoRequerido}%</p>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="inline-flex gap-1">
                          <Badge tono={avance.laboratorios.lab1 ? 'success' : 'neutral'}>L1</Badge>
                          <Badge tono={avance.laboratorios.lab2 ? 'success' : 'neutral'}>L2</Badge>
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {avance.enRiesgo ? (
                          <RiesgoBadge />
                        ) : (
                          <Badge tono="success" punto>
                            Al corriente
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line md:hidden">
              {filas.map(({ alumno, avance, tutorNombre }) => (
                <li key={alumno.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar nombre={alumno.nombre} tamano="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{alumno.nombre}</p>
                      <p className="text-2xs text-slate-500">
                        {alumno.matricula} · {alumno.carrera} · Sem {alumno.semestre}
                      </p>
                      <p className="text-2xs text-slate-400">Tutor: {tutorNombre}</p>
                    </div>
                    <div className="text-right">
                      <p className="tabular text-sm font-bold text-slate-900">
                        {avance.porcentajeTotal}%
                      </p>
                      {avance.enRiesgo ? <RiesgoBadge /> : null}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tono="neutral">C: {avance.creditos.cultural.horas} hrs</Badge>
                    <Badge tono="neutral">D: {avance.creditos.deportiva.horas} hrs</Badge>
                    <Badge tono="neutral">A: {avance.creditos.academica.horas} hrs</Badge>
                    <Badge tono={avance.laboratorios.lab1 ? 'success' : 'neutral'}>L1</Badge>
                    <Badge tono={avance.laboratorios.lab2 ? 'success' : 'neutral'}>L2</Badge>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <p className="mt-3 px-1 text-2xs text-slate-400">
        C = Cultural, D = Deportiva, A = Académica. El archivo incluye fecha y hora de generación,
        filtros aplicados y una fila de totales. La exportación a PDF queda como mejora opcional.
      </p>
    </>
  )
}
