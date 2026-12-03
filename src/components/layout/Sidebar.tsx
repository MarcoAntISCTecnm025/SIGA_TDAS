import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { ETIQUETA_ROL, INSTITUCION } from '@/lib/constants'
import { isDemoMode } from '@/lib/supabaseClient'
import { cn } from '@/lib/utils'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from './Logo'
import { NAVEGACION } from './navigation'

function ContenidoSidebar({ onNavegar }: { onNavegar?: () => void }) {
  const { usuario, cerrarSesion } = useAuth()
  const { notificar } = useToast()
  const navigate = useNavigate()

  if (!usuario) return null

  const items = NAVEGACION[usuario.rol]

  const salir = async () => {
    await cerrarSesion()
    notificar({ tipo: 'info', titulo: 'Sesión cerrada', descripcion: 'Hasta pronto.' })
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-full flex-col bg-primary text-primary-100">
      <div className="flex items-center justify-between px-5 pb-5 pt-5">
        <Logo variante="claro" />
        {onNavegar && (
          <button
            type="button"
            onClick={onNavegar}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-primary-100 hover:bg-white/10"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav className="scrollbar-slim flex-1 overflow-y-auto px-3" aria-label="Navegación principal">
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.ruta}>
              <NavLink
                to={item.ruta}
                end={item.exacta}
                onClick={onNavegar}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-white/15 text-white shadow-sm'
                      : 'text-primary-100/85 hover:bg-white/10 hover:text-white',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icono
                      className={cn('h-[18px] w-[18px] shrink-0', isActive && 'text-white')}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.etiqueta}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-auto border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/5 p-3">
          <Avatar nombre={usuario.nombre} tamano="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{usuario.nombre}</p>
            <p className="text-2xs text-primary-200">
              {ETIQUETA_ROL[usuario.rol]}
              {usuario.matricula ? ` · ${usuario.matricula}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={salir}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-primary-200 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {isDemoMode && (
          <p className="mt-2 px-1 text-center text-2xs text-primary-200/70">
            Modo demostración · datos locales
          </p>
        )}
        <p className="mt-1 truncate px-1 text-center text-[10px] text-primary-200/50">{INSTITUCION}</p>
      </div>
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
      <ContenidoSidebar />
    </aside>
  )
}

export function SidebarMovil({
  abierto,
  onCerrar,
}: {
  abierto: boolean
  onCerrar: () => void
}) {
  if (!abierto) return null

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="absolute inset-0 animate-fade-in bg-slate-900/50"
        onClick={onCerrar}
        aria-hidden="true"
      />
      <div className="absolute inset-y-0 left-0 w-[min(85vw,288px)] animate-slide-up shadow-float">
        <ContenidoSidebar onNavegar={onCerrar} />
      </div>
    </div>
  )
}
