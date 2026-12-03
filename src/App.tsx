import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { RUTA_INICIO } from '@/lib/constants'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { AppLayout } from '@/components/layout/AppLayout'
import { SplashScreen } from '@/components/layout/SplashScreen'
import { LoginPage } from '@/pages/auth/LoginPage'
import { AlumnoDashboard } from '@/pages/alumno/DashboardPage'
import { SubirConstanciaPage } from '@/pages/alumno/SubirConstanciaPage'
import { HistorialPage } from '@/pages/alumno/HistorialPage'
import { TutorDashboard } from '@/pages/tutor/TutoradosPage'
import { TutoradoDetallePage } from '@/pages/tutor/TutoradoDetallePage'
import { TalleresTutorPage } from '@/pages/tutor/TalleresPage'
import { TallerDetallePage } from '@/pages/tutor/TallerDetallePage'
import { CoordinadorDashboard } from '@/pages/coordinador/DashboardPage'
import { ValidacionesPage } from '@/pages/coordinador/ValidacionesPage'
import { UsuariosPage } from '@/pages/coordinador/UsuariosPage'
import { TalleresCoordinadorPage } from '@/pages/coordinador/TalleresPage'
import { ReglasPage } from '@/pages/coordinador/ReglasPage'
import { ReportesPage } from '@/pages/coordinador/ReportesPage'
import { PerfilPage } from '@/pages/PerfilPage'
import { ForbiddenPage, NotFoundPage } from '@/pages/errors/ErrorPages'

function RootRedirect() {
  const { usuario, cargando } = useAuth()

  if (cargando) return <SplashScreen />
  if (!usuario) return <Navigate to="/login" replace />
  return <Navigate to={RUTA_INICIO[usuario.rol]} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Alumno */}
      <Route element={<ProtectedRoute roles={['alumno']} />}>
        <Route path="/alumno" element={<AppLayout />}>
          <Route index element={<AlumnoDashboard />} />
          <Route path="constancias" element={<HistorialPage />} />
          <Route path="constancias/nueva" element={<SubirConstanciaPage />} />
          <Route path="perfil" element={<PerfilPage />} />
        </Route>
      </Route>

      {/* Tutor */}
      <Route element={<ProtectedRoute roles={['tutor']} />}>
        <Route path="/tutor" element={<AppLayout />}>
          <Route index element={<TutorDashboard />} />
          <Route path="tutorados/:id" element={<TutoradoDetallePage />} />
          <Route path="talleres" element={<TalleresTutorPage />} />
          <Route path="talleres/:id" element={<TallerDetallePage />} />
          <Route path="perfil" element={<PerfilPage />} />
        </Route>
      </Route>

      {/* Coordinador */}
      <Route element={<ProtectedRoute roles={['coordinador']} />}>
        <Route path="/coordinador" element={<AppLayout />}>
          <Route index element={<CoordinadorDashboard />} />
          <Route path="validaciones" element={<ValidacionesPage />} />
          <Route path="usuarios" element={<UsuariosPage />} />
          <Route path="talleres" element={<TalleresCoordinadorPage />} />
          <Route path="reglas" element={<ReglasPage />} />
          <Route path="reportes" element={<ReportesPage />} />
          <Route path="perfil" element={<PerfilPage />} />
        </Route>
      </Route>

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
