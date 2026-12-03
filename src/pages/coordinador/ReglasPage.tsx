import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  BookOpenCheck,
  Check,
  Info,
  Plus,
  Save,
  Settings2,
  ShieldCheck,
} from 'lucide-react'
import { useToast } from '@/context/ToastContext'
import type { ReglaConfig, TipoCredito } from '@/types'
import {
  actualizarReglas,
  alternarActividad,
  crearActividad,
  obtenerConfiguracion,
} from '@/services/configService'
import { CREDITOS, SEMESTRES } from '@/lib/constants'
import { etiquetaCredito, formatearFechaHora } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ErrorState } from '@/components/ui/ErrorState'
import { Field, Input, Select } from '@/components/ui/FormControls'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils'

export function ReglasPage() {
  const { notificar } = useToast()
  const [config, setConfig] = useState<ReglaConfig | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [horasPorCredito, setHorasPorCredito] = useState('50')
  const [minimos, setMinimos] = useState<Record<number, string>>({})
  const [modalActividad, setModalActividad] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const datos = await obtenerConfiguracion()
      setConfig(datos)
      setHorasPorCredito(String(datos.horasPorCredito))
      setMinimos(
        Object.fromEntries(
          SEMESTRES.map((semestre) => [
            semestre,
            String(datos.minimosPorSemestre[semestre] ?? 0),
          ]),
        ),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar las reglas.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const guardarReglas = async () => {
    const horas = Number(horasPorCredito)
    if (!Number.isFinite(horas) || horas <= 0) {
      notificar({
        tipo: 'error',
        titulo: 'Horas inválidas',
        descripcion: 'Define cuántas horas equivale un crédito complementario.',
      })
      return
    }

    const minimosNumero: Record<number, number> = {}
    for (const semestre of SEMESTRES) {
      const valor = Number(minimos[semestre])
      if (!Number.isFinite(valor) || valor < 0 || valor > 100) {
        notificar({
          tipo: 'error',
          titulo: 'Mínimo inválido',
          descripcion: `El mínimo del semestre ${semestre} debe estar entre 0 y 100%.`,
        })
        return
      }
      minimosNumero[semestre] = valor
    }

    setGuardando(true)
    try {
      const actualizada = await actualizarReglas({
        horasPorCredito: horas,
        minimosPorSemestre: minimosNumero,
      })
      setConfig(actualizada)
      notificar({
        tipo: 'success',
        titulo: 'Reglas actualizadas',
        descripcion: 'Aplican a nuevas validaciones sin alterar lo ya aprobado.',
      })
    } catch (err) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos guardar las reglas',
        descripcion: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setGuardando(false)
    }
  }

  const alternar = async (id: string, activa: boolean) => {
    try {
      await alternarActividad(id, activa)
      setConfig((previa) =>
        previa
          ? {
              ...previa,
              catalogoActividades: previa.catalogoActividades.map((actividad) =>
                actividad.id === id ? { ...actividad, activa } : actividad,
              ),
            }
          : previa,
      )
    } catch (err) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos actualizar la actividad',
        descripcion: err instanceof Error ? err.message : undefined,
      })
    }
  }

  if (error) {
    return (
      <>
        <PageHeader titulo="Reglas y catálogo" />
        <ErrorState mensaje={error} onReintentar={() => void cargar()} />
      </>
    )
  }

  return (
    <>
      <PageHeader
        titulo="Reglas y catálogo"
        descripcion="Define requisitos, mínimos por semestre y actividades reconocidas por la extensión."
        acciones={<Badge tono="neutral">Actualizado {config ? formatearFechaHora(config.actualizadoEn) : '—'}</Badge>}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            titulo="Créditos y mínimos"
            descripcion="Vigentes para el cálculo de avance y las alertas de riesgo"
            icono={<Settings2 className="h-5 w-5" aria-hidden="true" />}
          />

          {cargando || !config ? (
            <div className="space-y-4 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-2/3" />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {Array.from({ length: 5 }).map((_, indice) => (
                  <Skeleton key={indice} className="h-16 w-full" />
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-5 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Horas por crédito complementario"
                    htmlFor="horas-credito"
                    hint="Base para calcular el 100% de cada crédito."
                  >
                    <Input
                      id="horas-credito"
                      type="number"
                      min={1}
                      max={500}
                      value={horasPorCredito}
                      onChange={(e) => setHorasPorCredito(e.target.value)}
                      disabled={guardando}
                    />
                  </Field>
                  <div className="rounded-lg bg-primary-50 p-3.5 text-xs">
                    <p className="font-semibold text-primary">Requisito total del alumno</p>
                    <p className="tabular mt-1 text-lg font-bold text-primary">
                      {Number(horasPorCredito || 0) * 3} hrs
                    </p>
                    <p className="text-2xs text-slate-500">
                      3 créditos × {horasPorCredito || 0} horas cada uno
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">
                    Avance mínimo esperado por semestre
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {SEMESTRES.map((semestre) => (
                      <div key={semestre}>
                        <label
                          htmlFor={`minimo-${semestre}`}
                          className="mb-1 block text-2xs font-medium text-slate-500"
                        >
                          {semestre}° semestre
                        </label>
                        <div className="relative">
                          <Input
                            id={`minimo-${semestre}`}
                            type="number"
                            min={0}
                            max={100}
                            value={minimos[semestre] ?? '0'}
                            onChange={(e) =>
                              setMinimos((previos) => ({
                                ...previos,
                                [semestre]: e.target.value,
                              }))
                            }
                            className="pr-7"
                            disabled={guardando}
                          />
                          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                            %
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-2xs text-slate-400">
                    Un alumno con avance menor al mínimo de su semestre se marca "En riesgo".
                  </p>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-line bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-2xs text-slate-500">
                  Los cambios no modifican constancias ya aprobadas.
                </p>
                <Button
                  onClick={() => void guardarReglas()}
                  cargando={guardando}
                  iconoIzquierda={!guardando ? <Save className="h-4 w-4" aria-hidden="true" /> : undefined}
                >
                  {guardando ? 'Guardando…' : 'Guardar reglas'}
                </Button>
              </div>
            </>
          )}
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardHeader
              titulo="Cómo se calcula"
              icono={<Info className="h-5 w-5" aria-hidden="true" />}
            />
            <ul className="space-y-3 p-5 text-xs leading-relaxed text-slate-600">
              <li className="flex gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                Cada constancia aprobada suma sus horas al crédito asignado.
              </li>
              <li className="flex gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                Las barras se topan al 100%, aunque se acumulen más horas.
              </li>
              <li className="flex gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                Los talleres aprobados acreditan a quienes asistieron y entregaron.
              </li>
              <li className="flex gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                Los laboratorios se liberan con constancias de InnovaTecNM o Nodes.
              </li>
            </ul>
          </Card>

          <Card className="border-warning/20 bg-warning-soft/40">
            <div className="flex gap-3 p-4 text-xs leading-relaxed text-slate-700">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
              <div>
                <p className="font-semibold">Regla de continuidad</p>
                <p className="mt-1 text-slate-600">
                  Reasignar tutores o cambiar roles nunca elimina constancias, talleres ni avance
                  histórico (RN-11).
                </p>
              </div>
            </div>
          </Card>
        </aside>
      </div>

      <Card className="mt-4">
        <CardHeader
          titulo="Catálogo de actividades"
          descripcion="Actividades reconocidas fuera de los talleres; el coordinador define su valor."
          icono={<BookOpenCheck className="h-5 w-5" aria-hidden="true" />}
          accion={
            <Button
              variante="outline"
              tamano="sm"
              onClick={() => setModalActividad(true)}
              iconoIzquierda={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              Agregar actividad
            </Button>
          }
        />

        {cargando || !config ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, indice) => (
              <Skeleton key={indice} className="h-12 w-full" />
            ))}
          </div>
        ) : config.catalogoActividades.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Aún no hay actividades en el catálogo. Agrega la primera para que el coordinador pueda
            asignar horas a constancias fuera de taller.
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {config.catalogoActividades.map((actividad) => (
              <li
                key={actividad.id}
                className="flex flex-wrap items-center gap-3 px-5 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{actividad.nombre}</p>
                  <p className="text-2xs text-slate-500">
                    Crédito {etiquetaCredito(actividad.tipo)} · {actividad.horas} hrs
                  </p>
                </div>
                <Badge tono={actividad.activa ? 'success' : 'neutral'} punto>
                  {actividad.activa ? 'Activa' : 'Inactiva'}
                </Badge>
                <button
                  type="button"
                  role="switch"
                  aria-checked={actividad.activa}
                  aria-label={`${actividad.activa ? 'Desactivar' : 'Activar'} ${actividad.nombre}`}
                  onClick={() => void alternar(actividad.id, !actividad.activa)}
                  className={cn(
                    'relative h-6 w-11 shrink-0 rounded-full transition-colors',
                    actividad.activa ? 'bg-success' : 'bg-slate-300',
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all',
                      actividad.activa ? 'left-[22px]' : 'left-0.5',
                    )}
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <NuevaActividadModal
        abierto={modalActividad}
        onCerrar={() => setModalActividad(false)}
        onCreada={(actividad) => {
          setConfig((previa) =>
            previa
              ? { ...previa, catalogoActividades: [...previa.catalogoActividades, actividad] }
              : previa,
          )
          setModalActividad(false)
        }}
      />
    </>
  )
}

function NuevaActividadModal({
  abierto,
  onCerrar,
  onCreada,
}: {
  abierto: boolean
  onCerrar: () => void
  onCreada: (actividad: ReglaConfig['catalogoActividades'][number]) => void
}) {
  const { notificar } = useToast()
  const [nombre, setNombre] = useState('')
  const [tipo, setTipo] = useState<TipoCredito>('academica')
  const [horas, setHoras] = useState('10')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!abierto) return
    setNombre('')
    setTipo('academica')
    setHoras('10')
    setError('')
  }, [abierto])

  const guardar = async (evento: FormEvent) => {
    evento.preventDefault()
    const horasNumero = Number(horas)
    if (nombre.trim().length < 3) {
      setError('Escribe el nombre de la actividad.')
      return
    }
    if (!Number.isFinite(horasNumero) || horasNumero <= 0) {
      setError('Indica las horas que acredita la actividad.')
      return
    }

    setGuardando(true)
    try {
      const creada = await crearActividad({ nombre, tipo, horas: horasNumero })
      notificar({ tipo: 'success', titulo: 'Actividad agregada al catálogo' })
      onCreada(creada)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos crear la actividad.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Nueva actividad del catálogo"
      descripcion="Define el nombre, crédito y horas reconocidas."
      maxWidth="sm:max-w-md"
      bloqueado={guardando}
      footer={
        <>
          <Button variante="outline" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" form="form-actividad" cargando={guardando}>
            {guardando ? 'Guardando…' : 'Agregar'}
          </Button>
        </>
      }
    >
      <form id="form-actividad" onSubmit={guardar} className="space-y-4">
        <Field label="Nombre de la actividad" htmlFor="actividad-nombre" requerido>
          <Input
            id="actividad-nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Conferencia de Innovación Tecnológica"
            disabled={guardando}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Crédito" htmlFor="actividad-tipo" requerido>
            <Select
              id="actividad-tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoCredito)}
              disabled={guardando}
            >
              {CREDITOS.map((credito) => (
                <option key={credito.tipo} value={credito.tipo}>
                  {credito.nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Horas que acredita" htmlFor="actividad-horas" requerido>
            <Input
              id="actividad-horas"
              type="number"
              min={1}
              max={200}
              value={horas}
              onChange={(e) => setHoras(e.target.value)}
              disabled={guardando}
            />
          </Field>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-medium text-danger-dark">
            {error}
          </p>
        )}
      </form>
    </Modal>
  )
}
