import { useRef, useState, type DragEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Camera,
  CheckCircle2,
  FileText,
  Info,
  Trash2,
  UploadCloud,
  FlaskConical,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import type { LaboratorioId, TipoActividad } from '@/types'
import {
  LABORATORIOS,
  TAMANO_MAXIMO_MB,
  TIPOS_ARCHIVO_LABEL,
  TIPOS_ACTIVIDAD,
} from '@/lib/constants'
import { crearConstancia } from '@/services/constanciasService'
import { formatearTamano, validarArchivo } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Card, CardHeader } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Field, Select, Textarea } from '@/components/ui/FormControls'
import { cn } from '@/lib/utils'

const MENSAJE_AYUDA: Record<LaboratorioId, string> = {
  lab1: 'Participación en la etapa local de InnovaTecNM.',
  lab2:
    'Aprobar la etapa regional o participar en Proyectos Nodes. Si participaste en la etapa local, libera también el Laboratorio 1.',
}

export function SubirConstanciaPage() {
  const { usuario } = useAuth()
  const { notificar } = useToast()
  const navigate = useNavigate()

  const inputArchivo = useRef<HTMLInputElement>(null)
  const inputCamara = useRef<HTMLInputElement>(null)

  const [tipoActividad, setTipoActividad] = useState<TipoActividad>('cultural')
  const [laboratorio, setLaboratorio] = useState<LaboratorioId>('lab1')
  const [descripcion, setDescripcion] = useState('')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [errorArchivo, setErrorArchivo] = useState('')
  const [errorDescripcion, setErrorDescripcion] = useState('')
  const [arrastrando, setArrastrando] = useState(false)
  const [enviando, setEnviando] = useState(false)

  if (!usuario) return null

  const seleccionarArchivo = (seleccionado: File | undefined) => {
    if (!seleccionado) return
    const resultado = validarArchivo(seleccionado)
    if (!resultado.valido) {
      setArchivo(null)
      setErrorArchivo(resultado.mensaje ?? 'El archivo no es válido.')
      return
    }
    setArchivo(seleccionado)
    setErrorArchivo('')
  }

  const alSoltar = (evento: DragEvent<HTMLDivElement>) => {
    evento.preventDefault()
    setArrastrando(false)
    seleccionarArchivo(evento.dataTransfer.files?.[0])
  }

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()

    let valido = true
    if (!archivo) {
      setErrorArchivo(`Adjunta tu comprobante en ${TIPOS_ARCHIVO_LABEL}.`)
      valido = false
    }
    if (descripcion.trim().length < 5) {
      setErrorDescripcion('Describe brevemente la actividad (mínimo 5 caracteres).')
      valido = false
    }
    if (!valido || !archivo) return

    setEnviando(true)
    try {
      await crearConstancia({
        alumnoId: usuario.id,
        tipoActividad,
        laboratorio: tipoActividad === 'laboratorio' ? laboratorio : undefined,
        descripcion,
        archivo,
      })
      notificar({
        tipo: 'success',
        titulo: 'Constancia enviada',
        descripcion: 'Tu documento quedó en estatus Pendiente de revisión.',
      })
      navigate('/alumno/constancias')
    } catch (error) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos enviar tu constancia',
        descripcion:
          error instanceof Error ? error.message : 'Revisa tu conexión e intenta de nuevo.',
      })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <PageHeader
        titulo="Subir constancia"
        descripcion="Adjunta el comprobante emitido por el TecNM. Quedará pendiente hasta que el coordinador lo valide."
        volverA="/alumno"
        volverTexto="Volver al inicio"
      />

      <form onSubmit={enviar} className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <CardHeader
              titulo="Datos de la actividad"
              descripcion="Indica qué requisito acredita tu comprobante"
              icono={<FileText className="h-5 w-5" aria-hidden="true" />}
            />
            <div className="space-y-4 p-5">
              <Field label="Tipo de actividad" htmlFor="tipo" requerido>
                <Select
                  id="tipo"
                  value={tipoActividad}
                  onChange={(e) => setTipoActividad(e.target.value as TipoActividad)}
                  disabled={enviando}
                >
                  {TIPOS_ACTIVIDAD.map((tipo) => (
                    <option key={tipo.value} value={tipo.value}>
                      {tipo.label}
                    </option>
                  ))}
                </Select>
              </Field>

              {tipoActividad === 'laboratorio' && (
                <Field
                  label="Laboratorio a liberar"
                  htmlFor="laboratorio"
                  hint={MENSAJE_AYUDA[laboratorio]}
                  requerido
                >
                  <Select
                    id="laboratorio"
                    value={laboratorio}
                    onChange={(e) => setLaboratorio(e.target.value as LaboratorioId)}
                    disabled={enviando}
                  >
                    {LABORATORIOS.map((lab) => (
                      <option key={lab.id} value={lab.id}>
                        {lab.nombre}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              <Field
                label="Descripción de la actividad"
                htmlFor="descripcion"
                error={errorDescripcion}
                hint="Ej. Festival Cultural TecNM 2026, 20 hrs."
                requerido
              >
                <Textarea
                  id="descripcion"
                  value={descripcion}
                  onChange={(e) => {
                    setDescripcion(e.target.value)
                    if (errorDescripcion) setErrorDescripcion('')
                  }}
                  placeholder="Nombre de la actividad, institución emisora y fecha…"
                  maxLength={180}
                  disabled={enviando}
                  invalido={Boolean(errorDescripcion)}
                />
                <p className="mt-1 text-right text-2xs text-slate-400">
                  {descripcion.length}/180
                </p>
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader
              titulo="Comprobante"
              descripcion={`${TIPOS_ARCHIVO_LABEL} · máximo ${TAMANO_MAXIMO_MB} MB`}
              icono={<UploadCloud className="h-5 w-5" aria-hidden="true" />}
            />
            <div className="p-5">
              {!archivo ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault()
                    setArrastrando(true)
                  }}
                  onDragLeave={() => setArrastrando(false)}
                  onDrop={alSoltar}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-9 text-center transition-colors',
                    arrastrando
                      ? 'border-accent bg-accent-soft/50'
                      : errorArchivo
                        ? 'border-danger/50 bg-danger-soft/30'
                        : 'border-line bg-slate-50/60 hover:border-accent/50',
                  )}
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-accent shadow-sm">
                    <UploadCloud className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-medium text-slate-700">
                    Arrastra tu archivo o selecciónalo
                  </p>
                  <p className="mt-1 text-2xs text-slate-500">
                    PDF, JPG o PNG · hasta {TAMANO_MAXIMO_MB} MB
                  </p>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <Button
                      variante="outline"
                      tamano="sm"
                      onClick={() => inputArchivo.current?.click()}
                      disabled={enviando}
                      iconoIzquierda={<FileText className="h-4 w-4" aria-hidden="true" />}
                    >
                      Elegir archivo
                    </Button>
                    <Button
                      variante="outline"
                      tamano="sm"
                      onClick={() => inputCamara.current?.click()}
                      disabled={enviando}
                      iconoIzquierda={<Camera className="h-4 w-4" aria-hidden="true" />}
                    >
                      Tomar foto
                    </Button>
                  </div>

                  <input
                    ref={inputArchivo}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    className="sr-only"
                    onChange={(e) => seleccionarArchivo(e.target.files?.[0])}
                    tabIndex={-1}
                  />
                  <input
                    ref={inputCamara}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => seleccionarArchivo(e.target.files?.[0])}
                    tabIndex={-1}
                  />
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-accent/30 bg-accent-soft/40 p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-accent">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">{archivo.name}</p>
                    <p className="text-2xs text-slate-500">
                      {formatearTamano(archivo.size)} · listo para enviar
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setArchivo(null)
                      if (inputArchivo.current) inputArchivo.current.value = ''
                      if (inputCamara.current) inputCamara.current.value = ''
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white hover:text-danger"
                    aria-label="Quitar archivo"
                    disabled={enviando}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {errorArchivo && (
                <p role="alert" className="mt-2 text-xs font-medium text-danger">
                  {errorArchivo}
                </p>
              )}
            </div>
          </Card>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Link to="/alumno" className="sm:w-auto">
              <Button variante="outline" bloque disabled={enviando}>
                Cancelar
              </Button>
            </Link>
            <Button
              type="submit"
              bloque
              cargando={enviando}
              className="sm:w-auto"
              iconoIzquierda={!enviando ? <UploadCloud className="h-4 w-4" aria-hidden="true" /> : undefined}
            >
              {enviando ? 'Subiendo archivo…' : 'Enviar a revisión'}
            </Button>
          </div>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader
              titulo="Antes de enviar"
              icono={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />}
            />
            <ul className="space-y-3 p-5 text-xs leading-relaxed text-slate-600">
              {[
                'El documento debe estar emitido por el TecNM y ser legible.',
                'Verifica que aparezca tu nombre completo y la actividad.',
                'Una constancia por actividad; evita archivos duplicados.',
                'El coordinador puede rechazarla y pedirte una corrección.',
              ].map((texto) => (
                <li key={texto} className="flex gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  <span>{texto}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="border-info/20 bg-info-soft/40">
            <div className="flex gap-3 p-4">
              <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-info" aria-hidden="true" />
              <div className="text-xs leading-relaxed text-slate-600">
                <p className="font-semibold text-slate-800">Sobre los laboratorios</p>
                <p className="mt-1">
                  El Laboratorio 1 se libera con la etapa local de InnovaTecNM. El Laboratorio 2, al
                  aprobar la etapa regional o participar en Proyectos Nodes.
                </p>
              </div>
            </div>
          </Card>

          <div className="flex gap-2.5 rounded-lg bg-slate-100/70 p-3 text-2xs leading-relaxed text-slate-500">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Tu archivo se guarda en un almacenamiento privado. Solo tú y el personal autorizado
            pueden consultarlo.
          </div>
        </aside>
      </form>
    </>
  )
}
