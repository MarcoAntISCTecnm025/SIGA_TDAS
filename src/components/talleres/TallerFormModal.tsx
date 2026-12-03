import { useEffect, useState, type FormEvent } from 'react'
import type { Taller, TipoCredito } from '@/types'
import { CREDITOS } from '@/lib/constants'
import { actualizarTaller, crearTaller } from '@/services/talleresService'
import { useToast } from '@/context/ToastContext'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/FormControls'
import { Modal } from '@/components/ui/Modal'

export interface TallerFormModalProps {
  abierto: boolean
  onCerrar: () => void
  onGuardado: (taller: Taller) => void
  responsableId: string
  taller?: Taller | null
}

const hoyISO = () => new Date().toISOString().slice(0, 10)
const enDiasISO = (dias: number) =>
  new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10)

export function TallerFormModal({
  abierto,
  onCerrar,
  onGuardado,
  responsableId,
  taller,
}: TallerFormModalProps) {
  const { notificar } = useToast()
  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [tipoCredito, setTipoCredito] = useState<TipoCredito>('academica')
  const [horas, setHoras] = useState('20')
  const [fechaInicio, setFechaInicio] = useState(hoyISO())
  const [fechaFin, setFechaFin] = useState(enDiasISO(30))
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!abierto) return
    setNombre(taller?.nombre ?? '')
    setDescripcion(taller?.descripcion ?? '')
    setTipoCredito(taller?.tipoCredito ?? 'academica')
    setHoras(String(taller?.horas ?? 20))
    setFechaInicio(taller?.fechaInicio ?? hoyISO())
    setFechaFin(taller?.fechaFin ?? enDiasISO(30))
    setError('')
  }, [abierto, taller])

  const guardar = async (evento: FormEvent) => {
    evento.preventDefault()
    setError('')

    const horasNumero = Number(horas)
    if (!nombre.trim() || !descripcion.trim()) {
      setError('Completa el nombre y la descripción del taller.')
      return
    }
    if (!Number.isFinite(horasNumero) || horasNumero <= 0) {
      setError('Indica cuántas horas acredita el taller.')
      return
    }
    if (fechaFin < fechaInicio) {
      setError('La fecha de fin no puede ser anterior a la fecha de inicio.')
      return
    }

    setGuardando(true)
    try {
      const datos = {
        nombre,
        descripcion,
        tipoCredito,
        horas: horasNumero,
        fechaInicio,
        fechaFin,
        responsableId,
      }
      const resultado = taller
        ? await actualizarTaller(taller.id, datos)
        : await crearTaller(datos)

      notificar({
        tipo: 'success',
        titulo: taller ? 'Taller actualizado' : 'Taller creado',
        descripcion: taller
          ? 'Los cambios se guardaron correctamente.'
          : 'El taller quedó Abierto y ya puedes registrar participantes.',
      })
      onGuardado(resultado)
      onCerrar()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar el taller.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={taller ? 'Editar taller' : 'Nuevo taller'}
      descripcion={
        taller
          ? 'Solo puedes editar talleres abiertos o devueltos con observaciones.'
          : 'Define la actividad, el requisito que libera y su valor en horas.'
      }
      bloqueado={guardando}
      footer={
        <>
          <Button variante="outline" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" form="form-taller" cargando={guardando}>
            {guardando ? 'Guardando…' : taller ? 'Guardar cambios' : 'Crear taller'}
          </Button>
        </>
      }
    >
      <form id="form-taller" onSubmit={guardar} className="space-y-4">
        <Field label="Nombre del taller" htmlFor="taller-nombre" requerido>
          <Input
            id="taller-nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Taller de Robótica Básica"
            maxLength={120}
            disabled={guardando}
          />
        </Field>

        <Field label="Descripción" htmlFor="taller-descripcion" requerido>
          <Textarea
            id="taller-descripcion"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Temario, dinámica y entregables esperados…"
            maxLength={400}
            disabled={guardando}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Crédito que libera" htmlFor="taller-credito" requerido>
            <Select
              id="taller-credito"
              value={tipoCredito}
              onChange={(e) => setTipoCredito(e.target.value as TipoCredito)}
              disabled={guardando}
            >
              {CREDITOS.map((credito) => (
                <option key={credito.tipo} value={credito.tipo}>
                  Crédito {credito.nombre}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Horas que acredita" htmlFor="taller-horas" requerido>
            <Input
              id="taller-horas"
              type="number"
              min={1}
              max={200}
              value={horas}
              onChange={(e) => setHoras(e.target.value)}
              disabled={guardando}
            />
          </Field>

          <Field label="Fecha de inicio" htmlFor="taller-inicio" requerido>
            <Input
              id="taller-inicio"
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              disabled={guardando}
            />
          </Field>

          <Field label="Fecha de fin" htmlFor="taller-fin" requerido>
            <Input
              id="taller-fin"
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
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
