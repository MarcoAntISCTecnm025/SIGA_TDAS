import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

interface Estado {
  tieneError: boolean
}

/** Captura fallos de renderizado para evitar la "pantalla blanca". */
export class ErrorBoundary extends Component<{ children: ReactNode }, Estado> {
  state: Estado = { tieneError: false }

  static getDerivedStateFromError(): Estado {
    return { tieneError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error no controlado en la interfaz:', error, info.componentStack)
  }

  render() {
    if (!this.state.tieneError) return this.props.children

    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-app px-6 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-warning-soft text-warning">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-xl font-bold text-slate-900">Algo salió mal</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          Ocurrió un error inesperado al mostrar esta vista. Tus datos están a salvo; puedes
          restablecer la interfaz e intentarlo de nuevo.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Restablecer la vista
        </button>
      </div>
    )
  }
}
