import { Link, useNavigate } from 'react-router-dom'
import { LogOut, Menu } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { ETIQUETA_ROL, RUTA_INICIO } from '@/lib/constants'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from './Logo'

export function Topbar({ onAbrirMenu }: { onAbrirMenu: () => void }) {
  const { usuario, cerrarSesion } = useAuth()
  const navigate = useNavigate()

  if (!usuario) return null

  const esAlumno = usuario.rol === 'alumno'

  const salir = async () => {
    await cerrarSesion()
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur support-[backdrop-filter]:bg-surface/80 lg:hidden">
      <div className="flex items-center gap-1">
        {!esAlumno && (
          <button
            type="button"
            onClick={onAbrirMenu}
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Abrir menú de navegación"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <Logo compacto />
      </div>

      <div className="flex items-center gap-1">
        <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-2xs font-medium text-slate-600 sm:inline">
          {ETIQUETA_ROL[usuario.rol]}
        </span>
        <Link
          to={`${RUTA_INICIO[usuario.rol]}/perfil`}
          className="flex h-11 w-11 items-center justify-center rounded-full"
          aria-label="Ir a mi perfil"
        >
          <Avatar nombre={usuario.nombre} tamano="sm" />
        </Link>
        <button
          type="button"
          onClick={salir}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          aria-label="Cerrar sesión"
        >
          <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>
    </header>
  )
}
