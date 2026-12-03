import { NavLink } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'
import { NAVEGACION_MOVIL } from './navigation'

/** Barra de navegación inferior fija para alumnos (móvil, mobile-first). */
export function BottomNav() {
  const { usuario } = useAuth()
  if (!usuario || usuario.rol !== 'alumno') return null

  const items = NAVEGACION_MOVIL.alumno

  return (
    <nav
      aria-label="Navegación inferior"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-2 pt-1.5 backdrop-blur lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around">
        {items.map((item) => (
          <li key={item.ruta} className="flex-1">
            <NavLink
              to={item.ruta}
              end={item.exacta}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-[10px] font-medium transition-colors',
                  isActive ? 'text-primary' : 'text-slate-500 hover:text-slate-700',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-8 w-12 items-center justify-center rounded-full transition-colors',
                      isActive && 'bg-primary-50',
                    )}
                  >
                    <item.icono className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="leading-none">{item.etiqueta === 'Subir constancia' ? 'Subir' : item.etiqueta}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
