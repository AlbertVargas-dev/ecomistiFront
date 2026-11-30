import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import { actualizarUsuarioSesion } from '../../lib/auth.js'
import { useAuth } from '../../context/useAuth.js'
import {
  AlertBanner,
  BTN_DARK,
  BTN_PRIMARY,
  CARD_CLASS,
  INPUT_CLASS,
  PageHeader,
} from '../../components/ui.jsx'

export default function Perfil() {
  const { user, recargarSesion } = useAuth()
  const [form, setForm] = useState({
    nombres: '',
    apellidos: '',
    telefono: '',
  })
  const [passwords, setPasswords] = useState({
    passwordActual: '',
    passwordNueva: '',
  })
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let activo = true
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (!activo) return
        setForm({
          nombres: data.nombres ?? '',
          apellidos: data.apellidos ?? '',
          telefono: data.telefono ?? '',
        })
      })
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [])

  async function guardar(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    try {
      const { data } = await api.patch('/usuarios/me', {
        nombres: form.nombres,
        apellidos: form.apellidos,
        telefono: form.telefono || undefined,
      })
      actualizarUsuarioSesion(data)
      recargarSesion()
      setMsg('Datos personales actualizados')
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  async function cambiarPassword(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    try {
      const { data } = await api.patch('/usuarios/me/cambiar-password', passwords)
      setMsg(data.message)
      setPasswords({ passwordActual: '', passwordNueva: '' })
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Mi perfil"
        descripcion="Actualiza tus datos de contacto y credenciales de acceso"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      <div className="grid max-w-4xl gap-6 lg:grid-cols-2">
        <form onSubmit={guardar} className={`${CARD_CLASS} grid gap-4 p-6 sm:grid-cols-2`}>
          <h2 className="text-[15px] font-medium text-ink sm:col-span-2">
            Datos personales
          </h2>
          <label className="block text-[13px] font-medium text-ink-secondary">
            Nombres
            <input
              value={form.nombres}
              onChange={(e) => setForm({ ...form, nombres: e.target.value })}
              required
              className={`${INPUT_CLASS} mt-1.5`}
            />
          </label>
          <label className="block text-[13px] font-medium text-ink-secondary">
            Apellidos
            <input
              value={form.apellidos}
              onChange={(e) => setForm({ ...form, apellidos: e.target.value })}
              required
              className={`${INPUT_CLASS} mt-1.5`}
            />
          </label>
          <label className="block text-[13px] font-medium text-ink-secondary sm:col-span-2">
            Teléfono (9 dígitos)
            <input
              value={form.telefono}
              onChange={(e) => setForm({ ...form, telefono: e.target.value })}
              placeholder="954123456"
              pattern="9\d{8}"
              title="9 dígitos comenzando con 9"
              className={`${INPUT_CLASS} mt-1.5 font-mono tabular-nums`}
            />
          </label>
          <div className="pt-1 sm:col-span-2">
            <button type="submit" className={BTN_PRIMARY}>
              Guardar cambios
            </button>
          </div>
        </form>

        {user?.rol !== 'RECOLECTOR' && (
          <form onSubmit={cambiarPassword} className={`${CARD_CLASS} grid gap-4 p-6`}>
            <h2 className="text-[15px] font-medium text-ink">Cambiar contraseña</h2>
            <label className="block text-[13px] font-medium text-ink-secondary">
              Contraseña actual
              <input
                type="password"
                required
                value={passwords.passwordActual}
                onChange={(e) =>
                  setPasswords({ ...passwords, passwordActual: e.target.value })
                }
                className={`${INPUT_CLASS} mt-1.5`}
              />
            </label>
            <label className="block text-[13px] font-medium text-ink-secondary">
              Nueva contraseña (mín. 8 caracteres, letras y números)
              <input
                type="password"
                required
                minLength={8}
                pattern="^(?=.*[A-Za-z])(?=.*\d).+$"
                title="Mínimo 8 caracteres con letras y números"
                value={passwords.passwordNueva}
                onChange={(e) =>
                  setPasswords({ ...passwords, passwordNueva: e.target.value })
                }
                className={`${INPUT_CLASS} mt-1.5`}
              />
            </label>
            <div className="pt-1">
              <button type="submit" className={BTN_DARK}>
                Actualizar contraseña
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
