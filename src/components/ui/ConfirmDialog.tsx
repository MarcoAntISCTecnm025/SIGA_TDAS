import type { ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from './Button'
import { Modal } from './Modal'

export interface ConfirmDialogProps {
  abierto: boolean
  titulo: string
  mensaje: ReactNode
  textoConfirmar?: string
  textoCancelar?: string
  variante?: 'primary' | 'danger' | 'success'
  cargando?: boolean
  onConfirmar: () => void
  onCerrar: () => void
}

/** Confirmación explícita para acciones destructivas o definitivas. */
export function ConfirmDialog({
  abierto,
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  variante = 'primary',
  cargando = false,
  onConfirmar,
  onCerrar,
}: ConfirmDialogProps) {
  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={titulo}
      maxWidth="sm:max-w-md"
      bloqueado={cargando}
      footer={
        <>
          <Button variante="outline" onClick={onCerrar} disabled={cargando}>
            {textoCancelar}
          </Button>
          <Button
            variante={variante === 'danger' ? 'danger' : variante === 'success' ? 'success' : 'primary'}
            onClick={onConfirmar}
            cargando={cargando}
          >
            {textoConfirmar}
          </Button>
        </>
      }
    >
      <div className="flex gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="text-sm leading-relaxed text-slate-600">{mensaje}</div>
      </div>
    </Modal>
  )
}
