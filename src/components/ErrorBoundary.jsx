import { Component } from 'react'
import { BTN_PRIMARY, CARD_CLASS } from './ui.jsx'

/** Evita pantallas en blanco ante errores inesperados de renderizado o librerías externas. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    console.error('ErrorBoundary capturó un error:', error)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-page px-4">
          <div className={`${CARD_CLASS} max-w-md p-6 text-center`}>
            <h1 className="text-lg font-medium text-ink">
              Ocurrió un error inesperado en esta vista
            </h1>
            <p className="mt-2 text-sm text-ink-secondary">
              Puedes reintentar o recargar la página para continuar con tu sesión.
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ error: null })
                  window.location.reload()
                }}
                className={BTN_PRIMARY}
              >
                Recargar vista
              </button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
