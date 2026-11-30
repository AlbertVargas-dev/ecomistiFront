import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, mensajeError } from '../../lib/api.js'
import { guardarSesion } from '../../lib/auth.js'
import { useAuth } from '../../context/useAuth.js'
import { MarcaEcoMisti } from '../../components/MarcaEcoMisti.jsx'
import {
  AlertBanner,
  BTN_PRIMARY,
  CARD_CLASS,
  INPUT_CLASS,
  SELECT_CLASS,
} from '../../components/ui.jsx'

/**
 * Registro público: el rol lo fija el endpoint, nunca el body.
 * `tipo`: 'ciudadano' | 'urbanizacion'
 */
export default function Registro({ tipo }) {
  const navigate = useNavigate()
  const { recargarSesion } = useAuth()
  const [form, setForm] = useState({
    email: '',
    password: '',
    nombres: '',
    apellidos: '',
    dni: '',
    telefono: '',
    aceptoTerminos: false,
    urbanizacionId: '',
    nombreUrbanizacion: '',
    direccionUrbanizacion: '',
  })
  const [urbanizaciones, setUrbanizaciones] = useState([])
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    if (tipo !== 'urbanizacion') return
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000/api'}/urbanizaciones`)
      .then((r) => r.json())
      .then(setUrbanizaciones)
      .catch(() => {})
  }, [tipo])

  const esCiudadano = tipo === 'ciudadano'

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      const endpoint = esCiudadano
        ? '/auth/register-ciudadano'
        : '/auth/register-urbanizacion'
      const payload = {
        email: form.email.toLowerCase(),
        password: form.password,
        nombres: form.nombres,
        apellidos: form.apellidos,
        dni: form.dni,
        telefono: form.telefono || undefined,
        aceptoTerminos: form.aceptoTerminos,
      }
      if (!esCiudadano) {
        if (form.urbanizacionId) {
          payload.urbanizacionId = form.urbanizacionId
        } else {
          payload.nombreUrbanizacion = form.nombreUrbanizacion
          payload.direccionUrbanizacion = form.direccionUrbanizacion || undefined
        }
      }
      const { data } = await api.post(endpoint, payload)
      guardarSesion(data)
      recargarSesion()
      navigate('/panel')
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setCargando(false)
    }
  }

  const campo = (clave, label, { mono = false, ...props } = {}) => (
    <label className="block text-[13px] font-medium text-ink-secondary">
      {label}
      <input
        value={form[clave]}
        onChange={(e) => setForm({ ...form, [clave]: e.target.value })}
        className={`${INPUT_CLASS} mt-1.5 h-10 ${mono ? 'font-mono tabular-nums' : ''}`}
        {...props}
      />
    </label>
  )

  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 py-10">
      <form onSubmit={onSubmit} className={`${CARD_CLASS} w-full max-w-lg p-6 sm:p-8`}>
        <div className="mb-6 flex items-center gap-3">
          <MarcaEcoMisti size={28} />
          <div>
            <p className="text-sm font-semibold text-ink">EcoMisti</p>
            <p className="text-xs text-ink-muted">Arequipa, Perú</p>
          </div>
        </div>

        <h1 className="text-xl font-medium tracking-[-0.015em] text-ink">
          {esCiudadano ? 'Registro de ciudadano' : 'Registro de urbanización'}
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          {esCiudadano
            ? 'Crea tu cuenta para registrar entregas y acumular EcoPuntos'
            : 'Crea la cuenta del representante de tu urbanización'}
        </p>

        {error && <AlertBanner tipo="error" className="mt-5 mb-0">{error}</AlertBanner>}

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {campo('nombres', 'Nombres', { required: true, placeholder: 'Juan Carlos' })}
          {campo('apellidos', 'Apellidos', { required: true, placeholder: 'Pérez Gómez' })}
          {campo('dni', 'DNI (8 dígitos)', {
            required: true,
            pattern: '\\d{8}',
            title: 'El DNI debe tener 8 dígitos',
            placeholder: '72882624',
            inputMode: 'numeric',
            mono: true,
          })}
          {campo('telefono', 'Teléfono (opcional)', {
            placeholder: '954123456',
            pattern: '9\\d{8}',
            title: '9 dígitos comenzando con 9',
            inputMode: 'numeric',
            mono: true,
          })}
          <div className="sm:col-span-2">
            {campo('email', 'Correo electrónico', {
              type: 'email',
              required: true,
              placeholder: 'usuario@correo.pe',
            })}
          </div>
          <div className="sm:col-span-2">
            {campo('password', 'Contraseña (mín. 8 caracteres, letras y números)', {
              type: 'password',
              required: true,
              minLength: 8,
              pattern: '^(?=.*[A-Za-z])(?=.*\\d).+$',
              title: 'Mínimo 8 caracteres con letras y números',
              placeholder: '••••••••',
            })}
          </div>
        </div>

        {!esCiudadano && (
          <div className="mt-5 space-y-4 rounded-xl border border-ink/8 bg-page p-4">
            <p className="text-sm font-medium text-ink">Datos de la urbanización</p>
            <label className="block text-[13px] font-medium text-ink-secondary">
              Urbanización existente
              <select
                value={form.urbanizacionId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    urbanizacionId: e.target.value,
                    nombreUrbanizacion: '',
                    direccionUrbanizacion: '',
                  })
                }
                className={`${SELECT_CLASS} mt-1.5 h-10 w-full`}
              >
                <option value="">Nueva urbanización</option>
                {urbanizaciones.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre}
                  </option>
                ))}
              </select>
            </label>
            {!form.urbanizacionId && (
              <div className="space-y-4">
                {campo('nombreUrbanizacion', 'Nombre de la urbanización', {
                  required: !form.urbanizacionId,
                  placeholder: 'Urb. Los Jardines de Paucarpata',
                })}
                {campo('direccionUrbanizacion', 'Dirección', {
                  placeholder: 'Av. Jesús 123, Paucarpata',
                })}
              </div>
            )}
          </div>
        )}

        <label className="mt-5 flex items-start gap-2.5 text-sm text-ink-secondary">
          <input
            type="checkbox"
            required
            checked={form.aceptoTerminos}
            onChange={(e) => setForm({ ...form, aceptoTerminos: e.target.checked })}
            className="mt-1 h-4 w-4 rounded border-ink/20 accent-accent"
          />
          <span>Acepto el tratamiento de mis datos personales (Ley 29733)</span>
        </label>

        <button
          type="submit"
          disabled={cargando}
          className={`${BTN_PRIMARY} mt-6 h-10 w-full`}
        >
          {cargando ? 'Registrando…' : 'Crear cuenta'}
        </button>

        <p className="mt-5 text-center text-sm text-ink-secondary">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-medium text-accent-ink hover:underline">
            Iniciar sesión
          </Link>
        </p>
      </form>
    </div>
  )
}
