import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  BookOpen,
  LogOut,
  Mail,
  Phone,
  School,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { ETIQUETA_ROL, INSTITUCION } from '@/lib/constants'
import { isDemoMode } from '@/lib/supabaseClient'
import { obtenerUsuario } from '@/services/usuariosService'
import type { Usuario } from '@/types'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/layout/PageHeader'
import { Skeleton } from '@/components/ui/Skeleton'

function Dato({
  icono,
  etiqueta,
  valor,
}: {
  icono: ReactNode
  etiqueta: string
  valor: string
}) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
        {icono}
      </span>
      <div className="min-w-0">
        <p className="text-2xs font-medium uppercase tracking-wide text-slate-400">{etiqueta}</p>
        <p className="mt-0.5 break-words text-sm font-medium text-slate-800">{valor}</p>
      </div>
    </div>
  )
}

export function PerfilPage() {
  const { usuario, cerrarSesion } = useAuth()
  const { notificar } = useToast()
  const navigate = useNavigate()
  const [tutor, setTutor] = useState<Usuario | null>(null)
  const [cargandoTutor, setCargandoTutor] = useState(false)

  useEffect(() => {
    if (!usuario?.tutorId) return
    setCargandoTutor(true)
    obtenerUsuario(usuario.tutorId)
      .then(setTutor)
      .catch(() => setTutor(null))
      .finally(() => setCargandoTutor(false))
  }, [usuario?.tutorId])

  if (!usuario) return null

  const salir = async () => {
    await cerrarSesion()
    notificar({ tipo: 'info', titulo: 'Cerraste sesión correctamente.' })
    navigate('/login', { replace: true })
  }

  return (
    <>
      <PageHeader
        titulo="Mi perfil"
        descripcion="Datos de tu cuenta institucional y asignación académica."
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Card>
          <div className="flex flex-col items-start gap-4 border-b border-line p-5 sm:flex-row sm:items-center">
            <Avatar nombre={usuario.nombre} tamano="lg" />
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold text-slate-900">{usuario.nombre}</h2>
              <p className="mt-0.5 text-sm text-slate-500">{usuario.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tono="primary" icono={<BadgeCheck className="h-3.5 w-3.5" />}>
                  {ETIQUETA_ROL[usuario.rol]}
                </Badge>
                <Badge tono={usuario.activo ? 'success' : 'danger'} punto>
                  {usuario.activo ? 'Cuenta activa' : 'Cuenta inactiva'}
                </Badge>
              </div>
            </div>
          </div>

          <div className="grid gap-x-8 px-5 py-2 sm:grid-cols-2">
            <Dato
              icono={<Mail className="h-4 w-4" aria-hidden="true" />}
              etiqueta="Correo institucional"
              valor={usuario.email}
            />
            <Dato
              icono={<Phone className="h-4 w-4" aria-hidden="true" />}
              etiqueta="Teléfono"
              valor={usuario.telefono ?? 'No registrado'}
            />
            {usuario.rol === 'alumno' && (
              <>
                <Dato
                  icono={<School className="h-4 w-4" aria-hidden="true" />}
                  etiqueta="Matrícula"
                  valor={usuario.matricula ?? '—'}
                />
                <Dato
                  icono={<BookOpen className="h-4 w-4" aria-hidden="true" />}
                  etiqueta="Carrera y semestre"
                  valor={`${usuario.carrera ?? '—'} · Semestre ${usuario.semestre ?? '—'}`}
                />
                <Dato
                  icono={<UserRound className="h-4 w-4" aria-hidden="true" />}
                  etiqueta="Tutor asignado"
                  valor={
                    cargandoTutor
                      ? 'Cargando…'
                      : (tutor?.nombre ?? 'Sin tutor asignado')
                  }
                />
              </>
            )}
            {usuario.rol === 'tutor' && (
              <Dato
                icono={<School className="h-4 w-4" aria-hidden="true" />}
                etiqueta="Área académica"
                valor={usuario.carrera ?? 'Sin área registrada'}
              />
            )}
            {usuario.rol === 'coordinador' && (
              <Dato
                icono={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
                etiqueta="Rol administrativo"
                valor="Coordinación académica de la extensión"
              />
            )}
          </div>

          <div className="border-t border-line p-5">
            <Button
              variante="outline"
              onClick={salir}
              iconoIzquierda={<LogOut className="h-4 w-4" aria-hidden="true" />}
              className="text-danger hover:border-danger/30 hover:bg-danger-soft/40"
            >
              Cerrar sesión
            </Button>
          </div>
        </Card>

        <aside className="space-y-4">
          <Card>
            <CardHeader titulo="Cuenta institucional" icono={<ShieldCheck className="h-5 w-5" />} />
            <div className="space-y-3 p-5 text-xs leading-relaxed text-slate-600">
              <p>
                Tu cuenta fue creada por el coordinador académico. No existe registro público ni
                recuperación autónoma de contraseña.
              </p>
              <p>
                Si necesitas actualizar tus datos o restablecer tu contraseña, acude con la
                coordinación de la extensión.
              </p>
              {!isDemoMode && (
                <p className="rounded-lg bg-slate-50 p-3 text-2xs text-slate-500">
                  Las contraseñas se administran de forma cifrada en Supabase Auth. Nadie del
                  sistema puede consultarlas.
                </p>
              )}
            </div>
          </Card>

          {cargandoTutor && (
            <div className="app-card space-y-2 p-5">
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          )}

          <p className="px-1 text-center text-2xs text-slate-400">{INSTITUCION}</p>
        </aside>
      </div>
    </>
  )
}
