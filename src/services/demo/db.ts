import {
  configDemo,
  constanciasDemo,
  talleresDemo,
  usuariosDemo,
} from './demoStore'
import type { Constancia, ReglaConfig, Taller, Usuario } from '@/types'

/** Simula la latencia de red para poder mostrar los estados de carga (Skeletons). */
export const delay = (ms = 320): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms)
  })

export const clonar = <T,>(valor: T): T => structuredClone(valor)

/**
 * "Base de datos" en memoria del modo demostración.
 * Las mutaciones se conservan durante la sesión del navegador.
 */
export const store = {
  usuarios: clonar<Usuario[]>(usuariosDemo),
  constancias: clonar<Constancia[]>(constanciasDemo),
  talleres: clonar<Taller[]>(talleresDemo),
  config: clonar<ReglaConfig>(configDemo),
}

export function restablecerDemo(): void {
  store.usuarios = clonar<Usuario[]>(usuariosDemo)
  store.constancias = clonar<Constancia[]>(constanciasDemo)
  store.talleres = clonar<Taller[]>(talleresDemo)
  store.config = clonar<ReglaConfig>(configDemo)
}

export function nombreUsuario(id?: string | null): string {
  if (!id) return 'Sin asignar'
  return store.usuarios.find((u) => u.id === id)?.nombre ?? 'Usuario eliminado'
}

export function alumnoPorId(id: string): Usuario | undefined {
  return store.usuarios.find((u) => u.id === id)
}
