import { useEffect } from 'react'
import { X } from 'lucide-react'
import { AlertBanner } from './ui.jsx'

/** Modal reutilizable para formularios de edición (cierra con Esc o al hacer clic fuera). */
export default function Modal({
  abierto,
  titulo,
  error,
  onCerrar,
  ancho = 'max-w-xl',
  children,
}) {
  useEffect(() => {
    if (!abierto) return
    const onKey = (e) => {
      if (e.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [abierto, onCerrar])

  if (!abierto) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]"
      onClick={onCerrar}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div
        className={`animate-dialog-enter max-h-[90vh] w-full ${ancho} overflow-y-auto rounded-2xl border border-ink/8 bg-surface p-6 shadow-[0_8px_24px_rgba(0,0,0,0.12)]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-ink/8 pb-4">
          <h2 className="text-base font-medium text-ink">{titulo}</h2>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>
        {error && <AlertBanner tipo="error" className="mt-4 mb-0">{error}</AlertBanner>}
        <div className="mt-5">{children}</div>
      </div>
    </div>
  )
}
