import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, SearchX, ShieldAlert } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { RUTA_INICIO } from '@/lib/constants'
import { Logo } from '@/components/layout/Logo'

function PantallaError({
  codigo,
  titulo,
  descripcion,
  icono,
}: {
  codigo: string
  titulo: string
  descripcion: string
  icono: ReactNode
}) {
  const { usuario } = useAuth()
  const destino = usuario ? RUTA_INICIO[usuario.rol] : '/login'

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-app px-4 py-12">
      <div className="w-full max-w-md text-center">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          {icono}
        </span>

        <p className="mt-5 text-2xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          Error {codigo}
        </p>
        <h1 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">{titulo}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
          {descripcion}
        </p>

        <Link
          to={destino}
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a mi panel principal
        </Link>

        <p className="mt-8 text-2xs text-slate-400">
          TecNM Campus Querétaro · Extensión Cadereyta de Montes
        </p>
      </div>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <PantallaError
      codigo="404"
      titulo="La página no existe"
      descripcion="El enlace que abriste no corresponde a ninguna sección del sistema o fue movido."
      icono={<SearchX className="h-8 w-8" aria-hidden="true" />}
    />
  )
}

export function ForbiddenPage() {
  return (
    <PantallaError
      codigo="403"
      titulo="No tienes permisos para ver esta sección"
      descripcion="Tu cuenta no tiene el rol necesario para acceder a esta página. Si crees que es un error, contacta al coordinador académico."
      icono={<ShieldAlert className="h-8 w-8" aria-hidden="true" />}
    />
  )
}
