import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { INSTITUCION } from '@/lib/constants'
import { cn } from '@/lib/utils'
import { BottomNav } from './BottomNav'
import { Sidebar, SidebarMovil } from './Sidebar'
import { Topbar } from './Topbar'

export function AppLayout() {
  const { usuario } = useAuth()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    setMenuAbierto(false)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])

  const esAlumno = usuario?.rol === 'alumno'

  return (
    <div className="min-h-dvh bg-app">
      <Sidebar />
      <SidebarMovil abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />

      <div className="flex min-h-dvh flex-col lg:pl-64">
        <Topbar onAbrirMenu={() => setMenuAbierto(true)} />

        <main
          className={cn(
            'mx-auto w-full max-w-7xl flex-1 px-4 pt-5 sm:px-6 lg:px-8 lg:pb-10',
            esAlumno ? 'pb-28' : 'pb-10',
          )}
        >
          <Outlet />
        </main>

        <footer
          className={cn(
            'border-t border-line/70 px-4 py-4 text-center text-[10px] text-slate-400 sm:px-6',
            esAlumno ? 'pb-24 lg:pb-4' : 'pb-4',
          )}
        >
          {INSTITUCION} · Sistema de Seguimiento de Actividades Complementarias y Laboratorios
        </footer>
      </div>

      <BottomNav />
    </div>
  )
}
