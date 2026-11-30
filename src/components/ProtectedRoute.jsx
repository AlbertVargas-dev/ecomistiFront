import { Navigate } from 'react-router-dom'
import { leerSesion } from '../lib/auth.js'
import { labelRol } from '../lib/formato.js'
import { CARD_CLASS } from './ui.jsx'

/** Protege rutas: exige sesión y, si se pasa `roles`, que el rol coincida. */
export default function ProtectedRoute({ children, roles }) {
  const { accessToken, user } = leerSesion()
  if (!accessToken || !user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.rol)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-page px-4">
        <p className={`${CARD_CLASS} px-6 py-4 text-sm text-ink-secondary`}>
          Acceso no autorizado para el perfil {labelRol(user.rol)}.
        </p>
      </div>
    )
  }
  return children
}
