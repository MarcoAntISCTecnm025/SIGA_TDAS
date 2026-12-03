import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Usuario } from '@/types'
import * as authService from '@/services/authService'
import { obtenerUsuario } from '@/services/usuariosService'

interface AuthContextValue {
  usuario: Usuario | null
  cargando: boolean
  iniciarSesion: (email: string, password: string) => Promise<Usuario>
  cerrarSesion: () => Promise<void>
  refrescarPerfil: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let montado = true

    authService
      .obtenerSesionActual()
      .then((perfil) => {
        if (montado) setUsuario(perfil)
      })
      .catch(() => {
        if (montado) setUsuario(null)
      })
      .finally(() => {
        if (montado) setCargando(false)
      })

    return () => {
      montado = false
    }
  }, [])

  const iniciarSesion = useCallback(async (email: string, password: string) => {
    const perfil = await authService.iniciarSesion({ email, password })
    setUsuario(perfil)
    return perfil
  }, [])

  const cerrarSesion = useCallback(async () => {
    await authService.cerrarSesion()
    setUsuario(null)
  }, [])

  const refrescarPerfil = useCallback(async () => {
    if (!usuario) return
    const actualizado = await obtenerUsuario(usuario.id)
    if (actualizado) setUsuario(actualizado)
  }, [usuario])

  const valor = useMemo(
    () => ({ usuario, cargando, iniciarSesion, cerrarSesion, refrescarPerfil }),
    [usuario, cargando, iniciarSesion, cerrarSesion, refrescarPerfil],
  )

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth debe usarse dentro de AuthProvider.')
  return contexto
}
