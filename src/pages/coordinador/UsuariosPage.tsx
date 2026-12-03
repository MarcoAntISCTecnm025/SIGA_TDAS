import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import type { ReactNode } from 'react'
import {
  CheckCircle2,
  KeyRound,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  UserRound,
  UserX,
  Users,
  UsersRound,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import type { Carrera, Rol, Usuario } from '@/types'
import {
  actualizarUsuario,
  crearUsuario,
  darDeBaja,
  listarTutores,
  listarUsuarios,
  restablecerContrasena,
  type NuevoUsuario,
} from '@/services/usuariosService'
import { CARRERAS, ETIQUETA_ROL, SEMESTRES } from '@/lib/constants'
import { normalizarBusqueda } from '@/lib/utils'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorState } from '@/components/ui/ErrorState'
import { Field, Input, Select } from '@/components/ui/FormControls'
import { Modal } from '@/components/ui/Modal'
import { SkeletonTable } from '@/components/ui/Skeleton'
import { StatCard } from '@/components/ui/StatCard'
import { cn } from '@/lib/utils'

type FiltroRol = 'todos' | Rol

const FILTROS: { valor: FiltroRol; etiqueta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'alumno', etiqueta: 'Alumnos' },
  { valor: 'tutor', etiqueta: 'Tutores' },
  { valor: 'coordinador', etiqueta: 'Coordinadores' },
]

const TONO_ROL: Record<Rol, 'info' | 'primary' | 'neutral'> = {
  alumno: 'info',
  tutor: 'primary',
  coordinador: 'neutral',
}

export function UsuariosPage() {
  const { usuario } = useAuth()
  const { notificar } = useToast()

  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [tutores, setTutores] = useState<Usuario[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<FiltroRol>('todos')
  const [busqueda, setBusqueda] = useState('')

  const [formAbierto, setFormAbierto] = useState(false)
  const [usuarioEdicion, setUsuarioEdicion] = useState<Usuario | null>(null)
  const [passwordUsuario, setPasswordUsuario] = useState<Usuario | null>(null)
  const [bajaUsuario, setBajaUsuario] = useState<Usuario | null>(null)
  const [procesandoBaja, setProcesandoBaja] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError('')
    try {
      const [usuariosData, tutoresData] = await Promise.all([listarUsuarios(), listarTutores()])
      setUsuarios(usuariosData)
      setTutores(tutoresData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar los usuarios.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  const mapaUsuarios = useMemo(() => new Map(usuarios.map((u) => [u.id, u])), [usuarios])

  const filtrados = useMemo(() => {
    const termino = normalizarBusqueda(busqueda.trim())
    return usuarios.filter((u) => {
      if (filtro !== 'todos' && u.rol !== filtro) return false
      if (!termino) return true
      return normalizarBusqueda(
        `${u.nombre} ${u.email} ${u.matricula ?? ''} ${u.carrera ?? ''}`,
      ).includes(termino)
    })
  }, [usuarios, filtro, busqueda])

  const conteos = useMemo(
    () => ({
      todos: usuarios.length,
      alumno: usuarios.filter((u) => u.rol === 'alumno').length,
      tutor: usuarios.filter((u) => u.rol === 'tutor').length,
      coordinador: usuarios.filter((u) => u.rol === 'coordinador').length,
      inactivos: usuarios.filter((u) => !u.activo).length,
    }),
    [usuarios],
  )

  if (!usuario) return null

  const alGuardar = (guardado: Usuario) => {
    setUsuarios((previos) => {
      const existe = previos.some((u) => u.id === guardado.id)
      return existe ? previos.map((u) => (u.id === guardado.id ? guardado : u)) : [...previos, guardado]
    })
    if (guardado.rol === 'tutor' && !tutores.some((t) => t.id === guardado.id)) {
      setTutores((previos) => [...previos, guardado])
    }
  }

  const cambiarEstado = async () => {
    if (!bajaUsuario) return
    const activar = !bajaUsuario.activo
    setProcesandoBaja(true)
    try {
      const actualizado = await darDeBaja(bajaUsuario.id, activar)
      alGuardar(actualizado)
      notificar({
        tipo: 'success',
        titulo: activar ? 'Cuenta reactivada' : 'Cuenta dada de baja',
        descripcion: activar
          ? 'El usuario puede volver a iniciar sesión.'
          : 'El historial académico se conserva íntegro (RN-11).',
      })
      setBajaUsuario(null)
    } catch (err) {
      notificar({
        tipo: 'error',
        titulo: 'No pudimos actualizar la cuenta',
        descripcion: err instanceof Error ? err.message : undefined,
      })
    } finally {
      setProcesandoBaja(false)
    }
  }

  return (
    <>
      <PageHeader
        titulo="Usuarios y tutores"
        descripcion="Administra cuentas, roles y asignaciones. Las bajas son lógicas y conservan el historial."
        acciones={
          <Button
            onClick={() => {
              setUsuarioEdicion(null)
              setFormAbierto(true)
            }}
            iconoIzquierda={<Plus className="h-4 w-4" aria-hidden="true" />}
          >
            Nuevo usuario
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          titulo="Cuentas totales"
          valor={conteos.todos}
          icono={<UsersRound className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          titulo="Alumnos"
          valor={conteos.alumno}
          icono={<UserRound className="h-5 w-5" aria-hidden="true" />}
          tono="accent"
        />
        <StatCard
          titulo="Tutores"
          valor={conteos.tutor}
          icono={<Users className="h-5 w-5" aria-hidden="true" />}
          tono="success"
        />
        <StatCard
          titulo="Cuentas inactivas"
          valor={conteos.inactivos}
          detalle="Baja lógica"
          icono={<UserX className="h-5 w-5" aria-hidden="true" />}
          tono="warning"
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filtrar por rol">
          {FILTROS.map((opcion) => (
            <button
              key={opcion.valor}
              type="button"
              role="tab"
              aria-selected={filtro === opcion.valor}
              onClick={() => setFiltro(opcion.valor)}
              className={cn(
                'flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors',
                filtro === opcion.valor
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-surface text-slate-600 hover:border-slate-300',
              )}
            >
              {opcion.etiqueta}
              <span
                className={cn(
                  'tabular rounded-full px-1.5 py-0.5 text-2xs',
                  filtro === opcion.valor ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500',
                )}
              >
                {conteos[opcion.valor]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, correo o matrícula"
            aria-label="Buscar usuarios"
            className="input-base pl-9"
          />
        </div>
      </div>

      <Card>
        {cargando ? (
          <SkeletonTable filas={6} />
        ) : error ? (
          <div className="p-5">
            <ErrorState mensaje={error} onReintentar={() => void cargar()} />
          </div>
        ) : filtrados.length === 0 ? (
          <EmptyState
            icono={<Search className="h-12 w-12" aria-hidden="true" />}
            titulo="No encontramos usuarios"
            descripcion="Prueba con otro rol o cambia el término de búsqueda."
            accion={
              <Button
                variante="outline"
                onClick={() => {
                  setFiltro('todos')
                  setBusqueda('')
                }}
              >
                Limpiar filtros
              </Button>
            }
          />
        ) : (
          <>
            {/* Escritorio */}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-line">
                <thead className="table-head">
                  <tr>
                    <th scope="col" className="px-5 py-3">Usuario</th>
                    <th scope="col" className="px-5 py-3">Rol</th>
                    <th scope="col" className="px-5 py-3">Información académica</th>
                    <th scope="col" className="px-5 py-3">Estado</th>
                    <th scope="col" className="px-5 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtrados.map((cuenta) => (
                    <tr key={cuenta.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar nombre={cuenta.nombre} tamano="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-900">
                              {cuenta.nombre}
                            </p>
                            <p className="truncate text-2xs text-slate-500">{cuenta.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tono={TONO_ROL[cuenta.rol]}>{ETIQUETA_ROL[cuenta.rol]}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {cuenta.rol === 'alumno' ? (
                          <>
                            <p className="font-medium text-slate-700">{cuenta.matricula}</p>
                            <p className="text-2xs text-slate-500">
                              {cuenta.carrera} · Semestre {cuenta.semestre}
                            </p>
                            <p className="text-2xs text-slate-400">
                              Tutor: {mapaUsuarios.get(cuenta.tutorId ?? '')?.nombre ?? 'Sin asignar'}
                            </p>
                          </>
                        ) : cuenta.rol === 'tutor' ? (
                          <p>{cuenta.carrera ?? 'Sin área registrada'}</p>
                        ) : (
                          <p>Coordinación académica</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge tono={cuenta.activo ? 'success' : 'danger'} punto>
                          {cuenta.activo ? 'Activa' : 'Inactiva'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <AccionIcono
                            etiqueta={`Editar a ${cuenta.nombre}`}
                            onClick={() => {
                              setUsuarioEdicion(cuenta)
                              setFormAbierto(true)
                            }}
                            icono={<Pencil className="h-4 w-4" />}
                          />
                          <AccionIcono
                            etiqueta={`Restablecer contraseña de ${cuenta.nombre}`}
                            onClick={() => setPasswordUsuario(cuenta)}
                            icono={<KeyRound className="h-4 w-4" />}
                          />
                          <AccionIcono
                            etiqueta={
                              cuenta.activo
                                ? `Dar de baja a ${cuenta.nombre}`
                                : `Reactivar a ${cuenta.nombre}`
                            }
                            onClick={() => setBajaUsuario(cuenta)}
                            icono={
                              cuenta.activo ? (
                                <UserX className="h-4 w-4" />
                              ) : (
                                <UserCheck className="h-4 w-4" />
                              )
                            }
                            peligro={cuenta.activo}
                            deshabilitado={cuenta.id === usuario.id}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Móvil: tarjetas apiladas */}
            <ul className="divide-y divide-line md:hidden">
              {filtrados.map((cuenta) => (
                <li key={cuenta.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar nombre={cuenta.nombre} tamano="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{cuenta.nombre}</p>
                      <p className="truncate text-2xs text-slate-500">{cuenta.email}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge tono={TONO_ROL[cuenta.rol]}>{ETIQUETA_ROL[cuenta.rol]}</Badge>
                        <Badge tono={cuenta.activo ? 'success' : 'danger'} punto>
                          {cuenta.activo ? 'Activa' : 'Inactiva'}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-2xs text-slate-500">
                        {cuenta.rol === 'alumno'
                          ? `${cuenta.matricula} · ${cuenta.carrera} · Sem ${cuenta.semestre}`
                          : cuenta.rol === 'tutor'
                            ? (cuenta.carrera ?? 'Sin área registrada')
                            : 'Coordinación académica'}
                      </p>
                      {cuenta.rol === 'alumno' && (
                        <p className="text-2xs text-slate-400">
                          Tutor: {mapaUsuarios.get(cuenta.tutorId ?? '')?.nombre ?? 'Sin asignar'}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <Button
                      variante="outline"
                      tamano="sm"
                      onClick={() => {
                        setUsuarioEdicion(cuenta)
                        setFormAbierto(true)
                      }}
                      iconoIzquierda={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Editar
                    </Button>
                    <Button
                      variante="outline"
                      tamano="sm"
                      onClick={() => setPasswordUsuario(cuenta)}
                      iconoIzquierda={<KeyRound className="h-3.5 w-3.5" aria-hidden="true" />}
                    >
                      Contraseña
                    </Button>
                    <Button
                      variante="ghost"
                      tamano="sm"
                      onClick={() => setBajaUsuario(cuenta)}
                      disabled={cuenta.id === usuario.id}
                      className={cuenta.activo ? 'text-danger' : 'text-success'}
                    >
                      {cuenta.activo ? 'Baja' : 'Reactivar'}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <p className="mt-3 px-1 text-2xs text-slate-400">
        {filtrados.length} de {usuarios.length} cuentas. El correo institucional no puede modificarse
        desde aquí; si cambió, crea una cuenta nueva y da de baja la anterior.
      </p>

      <UsuarioFormModal
        abierto={formAbierto}
        onCerrar={() => setFormAbierto(false)}
        onGuardado={alGuardar}
        tutores={tutores}
        usuario={usuarioEdicion}
      />

      <PasswordModal
        usuario={passwordUsuario}
        onCerrar={() => setPasswordUsuario(null)}
      />

      <ConfirmDialog
        abierto={Boolean(bajaUsuario)}
        titulo={bajaUsuario?.activo ? 'Dar de baja la cuenta' : 'Reactivar la cuenta'}
        mensaje={
          bajaUsuario?.activo ? (
            <p>
              <strong>{bajaUsuario?.nombre}</strong> ya no podrá iniciar sesión. Su historial
              académico, constancias y talleres se conservan intactos. Podrás reactivar la cuenta
              más adelante.
            </p>
          ) : (
            <p>
              <strong>{bajaUsuario?.nombre}</strong> podrá iniciar sesión nuevamente con sus mismas
              credenciales y conservará todo su historial.
            </p>
          )
        }
        textoConfirmar={bajaUsuario?.activo ? 'Sí, dar de baja' : 'Reactivar cuenta'}
        variante={bajaUsuario?.activo ? 'danger' : 'success'}
        cargando={procesandoBaja}
        onConfirmar={() => void cambiarEstado()}
        onCerrar={() => setBajaUsuario(null)}
      />
    </>
  )
}

function AccionIcono({
  etiqueta,
  onClick,
  icono,
  peligro = false,
  deshabilitado = false,
}: {
  etiqueta: string
  onClick: () => void
  icono: ReactNode
  peligro?: boolean
  deshabilitado?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={deshabilitado}
      title={etiqueta}
      aria-label={etiqueta}
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors disabled:cursor-not-allowed disabled:opacity-30',
        peligro ? 'hover:bg-danger-soft hover:text-danger' : 'hover:bg-slate-100 hover:text-primary',
      )}
    >
      {icono}
    </button>
  )
}

function UsuarioFormModal({
  abierto,
  onCerrar,
  onGuardado,
  tutores,
  usuario,
}: {
  abierto: boolean
  onCerrar: () => void
  onGuardado: (usuario: Usuario) => void
  tutores: Usuario[]
  usuario: Usuario | null
}) {
  const { notificar } = useToast()
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rol, setRol] = useState<Rol>('alumno')
  const [matricula, setMatricula] = useState('')
  const [carrera, setCarrera] = useState<Carrera>('Sistemas Computacionales')
  const [semestre, setSemestre] = useState('1')
  const [tutorId, setTutorId] = useState('')
  const [telefono, setTelefono] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!abierto) return
    setNombre(usuario?.nombre ?? '')
    setEmail(usuario?.email ?? '')
    setPassword('')
    setRol(usuario?.rol ?? 'alumno')
    setMatricula(usuario?.matricula ?? '')
    setCarrera(usuario?.carrera ?? 'Sistemas Computacionales')
    setSemestre(String(usuario?.semestre ?? 1))
    setTutorId(usuario?.tutorId ?? '')
    setTelefono(usuario?.telefono ?? '')
    setError('')
  }, [abierto, usuario])

  const guardar = async (evento: FormEvent) => {
    evento.preventDefault()
    setError('')

    if (nombre.trim().length < 3) {
      setError('Escribe el nombre completo del usuario.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Escribe un correo electrónico válido.')
      return
    }
    if (!usuario && password.length < 8) {
      setError('La contraseña inicial debe tener al menos 8 caracteres.')
      return
    }
    if (rol === 'alumno' && (!matricula.trim() || !tutorId)) {
      setError('Para un alumno, la matrícula y el tutor asignado son obligatorios.')
      return
    }

    setGuardando(true)
    try {
      if (usuario) {
        const actualizado = await actualizarUsuario(usuario.id, {
          nombre: nombre.trim(),
          rol,
          telefono: telefono.trim(),
          matricula: rol === 'alumno' ? matricula.trim() : '',
          carrera: rol === 'coordinador' ? undefined : carrera,
          semestre: rol === 'alumno' ? Number(semestre) : undefined,
          tutorId: rol === 'alumno' ? tutorId : '',
        })
        notificar({ tipo: 'success', titulo: 'Usuario actualizado' })
        onGuardado(actualizado)
      } else {
        const datos: NuevoUsuario = {
          nombre: nombre.trim(),
          email: email.trim(),
          password,
          rol,
          telefono: telefono.trim() || undefined,
          matricula: rol === 'alumno' ? matricula.trim() : undefined,
          carrera: rol === 'coordinador' ? undefined : carrera,
          semestre: rol === 'alumno' ? Number(semestre) : undefined,
          tutorId: rol === 'alumno' ? tutorId : null,
        }
        const creado = await crearUsuario(datos)
        notificar({
          tipo: 'success',
          titulo: 'Cuenta creada',
          descripcion: 'Comparte la contraseña inicial con el usuario por un medio seguro.',
        })
        onGuardado(creado)
      }
      onCerrar()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar la cuenta.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={usuario ? 'Editar usuario' : 'Nuevo usuario'}
      descripcion={
        usuario
          ? 'Actualiza datos, rol o tutor asignado. El historial se conserva.'
          : 'La cuenta se crea con correo institucional y contraseña temporal.'
      }
      maxWidth="sm:max-w-2xl"
      bloqueado={guardando}
      footer={
        <>
          <Button variante="outline" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" form="form-usuario" cargando={guardando}>
            {guardando ? 'Guardando…' : usuario ? 'Guardar cambios' : 'Crear cuenta'}
          </Button>
        </>
      }
    >
      <form id="form-usuario" onSubmit={guardar} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre completo" htmlFor="usuario-nombre" requerido>
            <Input
              id="usuario-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Nombre y apellidos"
              disabled={guardando}
            />
          </Field>
          <Field label="Correo institucional" htmlFor="usuario-email" requerido>
            <Input
              id="usuario-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@ejemplo.mx"
              disabled={guardando || Boolean(usuario)}
            />
          </Field>
        </div>

        {!usuario && (
          <Field
            label="Contraseña inicial"
            htmlFor="usuario-password"
            hint="Mínimo 8 caracteres. El usuario no puede cambiarla por su cuenta."
            requerido
          >
            <Input
              id="usuario-password"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña temporal"
              disabled={guardando}
            />
          </Field>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Rol" htmlFor="usuario-rol" requerido>
            <Select
              id="usuario-rol"
              value={rol}
              onChange={(e) => setRol(e.target.value as Rol)}
              disabled={guardando}
            >
              <option value="alumno">Alumno</option>
              <option value="tutor">Tutor</option>
              <option value="coordinador">Coordinador</option>
            </Select>
          </Field>
          <Field label="Teléfono" htmlFor="usuario-telefono">
            <Input
              id="usuario-telefono"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="441 000 0000"
              disabled={guardando}
            />
          </Field>
        </div>

        {rol !== 'coordinador' && (
          <Field label="Carrera / área" htmlFor="usuario-carrera">
            <Select
              id="usuario-carrera"
              value={carrera}
              onChange={(e) => setCarrera(e.target.value as Carrera)}
              disabled={guardando}
            >
              {CARRERAS.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {opcion}
                </option>
              ))}
            </Select>
          </Field>
        )}

        {rol === 'alumno' && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Matrícula" htmlFor="usuario-matricula" requerido>
              <Input
                id="usuario-matricula"
                value={matricula}
                onChange={(e) => setMatricula(e.target.value)}
                placeholder="21300045"
                inputMode="numeric"
                disabled={guardando}
              />
            </Field>
            <Field label="Semestre" htmlFor="usuario-semestre" requerido>
              <Select
                id="usuario-semestre"
                value={semestre}
                onChange={(e) => setSemestre(e.target.value)}
                disabled={guardando}
              >
                {SEMESTRES.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {opcion}° semestre
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Tutor asignado" htmlFor="usuario-tutor" requerido>
              <Select
                id="usuario-tutor"
                value={tutorId}
                onChange={(e) => setTutorId(e.target.value)}
                disabled={guardando}
              >
                <option value="">Selecciona…</option>
                {tutores.map((tutor) => (
                  <option key={tutor.id} value={tutor.id}>
                    {tutor.nombre}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-medium text-danger-dark">
            {error}
          </p>
        )}

        {usuario && (
          <div className="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-2xs leading-relaxed text-slate-500">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Al cambiar el rol se actualizan los permisos de acceso, pero se conserva íntegro el
            historial académico (HU-02).
          </div>
        )}
      </form>
    </Modal>
  )
}

function PasswordModal({
  usuario,
  onCerrar,
}: {
  usuario: Usuario | null
  onCerrar: () => void
}) {
  const { notificar } = useToast()
  const [password, setPassword] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!usuario) return
    setPassword('')
    setConfirmacion('')
    setError('')
  }, [usuario])

  const guardar = async (evento: FormEvent) => {
    evento.preventDefault()
    if (!usuario) return
    setError('')

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (password !== confirmacion) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setGuardando(true)
    try {
      await restablecerContrasena(usuario.id, password)
      notificar({
        tipo: 'success',
        titulo: 'Contraseña restablecida',
        descripcion: `Comparte la nueva contraseña con ${usuario.nombre} por un medio seguro.`,
      })
      onCerrar()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos restablecer la contraseña.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Modal
      abierto={Boolean(usuario)}
      onCerrar={onCerrar}
      titulo="Restablecer contraseña"
      descripcion={usuario ? `Nueva contraseña temporal para ${usuario.nombre}.` : undefined}
      maxWidth="sm:max-w-md"
      bloqueado={guardando}
      footer={
        <>
          <Button variante="outline" onClick={onCerrar} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" form="form-password" cargando={guardando}>
            {guardando ? 'Guardando…' : 'Restablecer'}
          </Button>
        </>
      }
    >
      <form id="form-password" onSubmit={guardar} className="space-y-4">
        <Field label="Nueva contraseña" htmlFor="nueva-password" requerido>
          <Input
            id="nueva-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mínimo 8 caracteres"
            autoComplete="new-password"
            disabled={guardando}
          />
        </Field>
        <Field label="Confirmar contraseña" htmlFor="confirmar-password" requerido>
          <Input
            id="confirmar-password"
            type="password"
            value={confirmacion}
            onChange={(e) => setConfirmacion(e.target.value)}
            placeholder="Repite la contraseña"
            autoComplete="new-password"
            disabled={guardando}
          />
        </Field>

        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-medium text-danger-dark">
            {error}
          </p>
        )}

        <p className="flex items-start gap-2 rounded-lg bg-info-soft px-3 py-2.5 text-2xs leading-relaxed text-slate-600">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
          No existe recuperación autónoma: solo el coordinador puede restablecer contraseñas
          (RN-10).
        </p>
      </form>
    </Modal>
  )
}
