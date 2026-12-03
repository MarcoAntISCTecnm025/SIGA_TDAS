import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { RUTA_INICIO } from '@/lib/constants'
import { isDemoMode } from '@/lib/supabaseClient'
import { cn } from '@/lib/utils'
import { cuentasDemo } from '@/services/authService'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/FormControls'
import { Logo } from '@/components/layout/Logo'
import { SplashScreen } from '@/components/layout/SplashScreen'

const BENEFICIOS = [
  {
    icono: Smartphone,
    titulo: 'Sube tus constancias desde el celular',
    detalle: 'PDF, JPG o PNG de hasta 5 MB, sin filas ni papelería.',
  },
  {
    icono: ShieldCheck,
    titulo: 'Validación centralizada',
    detalle: 'El coordinador aprueba o rechaza con motivo, los tutores acompañan.',
  },
  {
    icono: GraduationCap,
    titulo: 'Tu avance siempre visible',
    detalle: 'Créditos cultural, deportivo y académico, más tus laboratorios.',
  },
]

export function LoginPage() {
  const { usuario, cargando, iniciarSesion } = useAuth()
  const { notificar } = useToast()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [verPassword, setVerPassword] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  if (cargando) return <SplashScreen />
  if (usuario) return <Navigate to={RUTA_INICIO[usuario.rol]} replace />

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Escribe tu correo y contraseña para continuar.')
      return
    }

    setEnviando(true)
    try {
      const perfil = await iniciarSesion(email, password)
      notificar({
        tipo: 'success',
        titulo: `Bienvenido, ${perfil.nombre.split(' ').slice(0, 2).join(' ')}`,
        descripcion: 'Tu panel se cargó correctamente.',
      })
      navigate(RUTA_INICIO[perfil.rol], { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos iniciar sesión.')
    } finally {
      setEnviando(false)
    }
  }

  const usarCuentaDemo = (correo: string) => {
    setEmail(correo)
    setPassword('demo1234')
    setError('')
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Panel institucional (escritorio) */}
      <aside className="relative hidden overflow-hidden bg-primary px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-accent/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-primary-700/60 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <Logo variante="claro" />
          <p className="mt-14 max-w-lg text-3xl font-bold leading-tight text-balance">
            Seguimiento de Actividades Complementarias y Laboratorios
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-primary-200">
            Un solo lugar para registrar evidencias, calcular créditos y dar certidumbre a tu
            trayectoria en el TecNM.
          </p>

          <ul className="mt-10 space-y-5">
            {BENEFICIOS.map((beneficio) => (
              <li key={beneficio.titulo} className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <beneficio.icono className="h-5 w-5 text-white" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{beneficio.titulo}</p>
                  <p className="mt-0.5 max-w-xs text-xs leading-relaxed text-primary-200">
                    {beneficio.detalle}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-2xs text-primary-200/80">
          TecNM Campus Querétaro · Extensión Cadereyta de Montes
          <br />
          Sistema de Gestión Académica · 2026
        </p>
      </aside>

      {/* Formulario */}
      <main className="flex min-h-dvh flex-col items-center justify-center bg-app px-4 py-8 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Logo />
            <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-2xs font-medium text-slate-500">
              Acceso institucional
            </span>
          </div>

          <div className="app-card p-6 sm:p-8">
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Inicia sesión</h1>
            <p className="mt-1 text-sm text-slate-500">
              Usa el correo y la contraseña asignados por tu coordinador académico.
            </p>

            <form onSubmit={enviar} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="correo" className="label-base">
                  Correo institucional
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="correo"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="nombre@ejemplo.mx"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    invalido={Boolean(error)}
                    disabled={enviando}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="label-base">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <Input
                    id="password"
                    type={verPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 pr-11"
                    invalido={Boolean(error)}
                    disabled={enviando}
                  />
                  <button
                    type="button"
                    onClick={() => setVerPassword((valor) => !valor)}
                    className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {verPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger-soft/60 p-3"
                >
                  <TriangleAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-danger"
                    aria-hidden="true"
                  />
                  <p className="text-xs leading-relaxed text-danger-dark">{error}</p>
                </div>
              )}

              <Button
                type="submit"
                bloque
                tamano="lg"
                cargando={enviando}
                iconoDerecha={!enviando ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : undefined}
              >
                {enviando ? 'Verificando credenciales…' : 'Entrar al sistema'}
              </Button>
            </form>

            <p className="mt-6 text-center text-2xs leading-relaxed text-slate-400">
              No existe registro público. Si no tienes cuenta o olvidaste tu contraseña,
              solicítala al coordinador académico.
            </p>
          </div>

          {isDemoMode && (
            <div className="mt-4 rounded-xl border border-dashed border-accent/40 bg-accent-soft/40 p-4">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">
                  D
                </span>
                <p className="text-xs font-semibold text-slate-700">Acceso rápido de demostración</p>
              </div>
              <p className="mt-1 text-2xs text-slate-500">
                Contraseña para las tres cuentas: <span className="font-semibold">demo1234</span>
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {cuentasDemo.map((cuenta) => {
                  const activa = email === cuenta.email
                  return (
                    <button
                      key={cuenta.email}
                      type="button"
                      onClick={() => usarCuentaDemo(cuenta.email)}
                      className={cn(
                        'min-h-[44px] rounded-lg border px-2 py-2 text-left text-2xs transition-colors',
                        activa
                          ? 'border-accent bg-white text-primary shadow-sm'
                          : 'border-line bg-white/70 text-slate-600 hover:border-accent/50 hover:bg-white',
                      )}
                    >
                      <span className="block font-semibold">{cuenta.rol}</span>
                      <span className="block truncate text-slate-400">{cuenta.email}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-2xs text-slate-400">
            TecNM Campus Querétaro · Extensión Cadereyta de Montes
          </p>
        </div>
      </main>
    </div>
  )
}
