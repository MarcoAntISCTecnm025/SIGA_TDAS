import { Loader2 } from 'lucide-react'
import { APP_NAME } from '@/lib/constants'

/** Carga global únicamente durante la verificación inicial de sesión. */
export function SplashScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-app px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-xl font-extrabold text-white">
          S
        </span>
        <div>
          <p className="text-lg font-bold text-primary">{APP_NAME}</p>
          <p className="text-xs text-slate-500">Actividades Complementarias</p>
        </div>
      </div>
      <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin text-accent" aria-hidden="true" />
        Verificando tu sesión…
      </div>
      <p className="mt-10 max-w-xs text-center text-2xs text-slate-400">
        TecNM Campus Querétaro · Extensión Cadereyta de Montes
      </p>
    </div>
  )
}
