import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { TipoToast } from '@/types'

export interface Toast {
  id: string
  tipo: TipoToast
  titulo: string
  descripcion?: string
}

interface ToastContextValue {
  toasts: Toast[]
  notificar: (toast: Omit<Toast, 'id'>) => void
  cerrar: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const temporizadores = useRef<Map<string, number>>(new Map())

  const cerrar = useCallback((id: string) => {
    setToasts((previos) => previos.filter((toast) => toast.id !== id))
    const temporizador = temporizadores.current.get(id)
    if (temporizador) {
      window.clearTimeout(temporizador)
      temporizadores.current.delete(id)
    }
  }, [])

  const notificar = useCallback(
    ({ tipo, titulo, descripcion }: Omit<Toast, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((previos) => [...previos.slice(-3), { id, tipo, titulo, descripcion }])

      // Éxito: 4 s. Los errores permanecen hasta que el usuario los cierre.
      if (tipo !== 'error') {
        const temporizador = window.setTimeout(() => cerrar(id), 4000)
        temporizadores.current.set(id, temporizador)
      }
    },
    [cerrar],
  )

  useEffect(() => {
    const pendientes = temporizadores.current
    return () => {
      pendientes.forEach((temporizador) => window.clearTimeout(temporizador))
      pendientes.clear()
    }
  }, [])

  const valor = useMemo(() => ({ toasts, notificar, cerrar }), [toasts, notificar, cerrar])

  return <ToastContext.Provider value={valor}>{children}</ToastContext.Provider>
}

export function useToast(): ToastContextValue {
  const contexto = useContext(ToastContext)
  if (!contexto) throw new Error('useToast debe usarse dentro de ToastProvider.')
  return contexto
}
