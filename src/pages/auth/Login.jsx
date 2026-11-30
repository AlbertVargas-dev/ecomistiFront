import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, HardHat, ShieldCheck, User } from 'lucide-react'
import { useAuth } from '../../context/useAuth.js'
import { mensajeError } from '../../lib/api.js'
import { rutaInicialPorRol } from '../../lib/auth.js'
import { labelRol } from '../../lib/formato.js'
import { MarcaEcoMisti } from '../../components/MarcaEcoMisti.jsx'
import { AlertBanner, BTN_PRIMARY, INPUT_CLASS } from '../../components/ui.jsx'
import botaderoImg from '../../assets/botadero.webp'
import compostajeImg from '../../assets/compostaje.jpeg'

const ICONO_POR_ROL = {
  ADMIN: ShieldCheck,
  RECOLECTOR: HardHat,
  URBANIZACION: Building2,
  CIUDADANO: User,
}

/** Ilustración vectorial plana del camión de recolección municipal avanzando sobre la pista. */
function CamionRecoleccionAnimado() {
  return (
    <div className="mt-8 w-60" aria-hidden="true">
      <div className="relative h-9 overflow-hidden">
        <svg
          width="56"
          height="32"
          viewBox="0 0 56 32"
          fill="none"
          className="animate-truck-drive absolute bottom-0 left-0"
        >
          {/* Tolva compactadora */}
          <path
            d="M4 9C4 7.34315 5.34315 6 7 6H31C32.1046 6 33 6.89543 33 8V23H4V9Z"
            stroke="#FFFFFF"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Líneas de refuerzo de la tolva */}
          <path
            d="M11 10.5V18.5M18 10.5V18.5M25 10.5V18.5"
            stroke="rgba(255,255,255,0.55)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Cabina */}
          <path
            d="M33 12H43.2C44.4 12 45.5 12.6 46.1 13.7L50 20V23H33V12Z"
            stroke="#FFFFFF"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Parabrisas */}
          <path
            d="M37 15H43.2L45.4 18.5H37V15Z"
            fill="rgba(255,255,255,0.22)"
          />
          {/* Chasis y ruedas giratorias */}
          <g className="animate-wheel-spin">
            <circle cx="14" cy="25" r="4.2" fill="#15803D" stroke="#FFFFFF" strokeWidth="1.7" />
            <path d="M14 22.5V27.5M11.5 25H16.5" stroke="rgba(255,255,255,0.7)" strokeWidth="1.1" />
          </g>
          <g className="animate-wheel-spin">
            <circle cx="42" cy="25" r="4.2" fill="#15803D" stroke="#FFFFFF" strokeWidth="1.7" />
            <path d="M42 22.5V27.5M39.5 25H44.5" stroke="rgba(255,255,255,0.7)" strokeWidth="1.1" />
          </g>
        </svg>
      </div>
      <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/25">
        <div className="animate-splash-bar h-full w-full bg-white" />
      </div>
    </div>
  )
}

function PantallaVerdeCarga({ titulo, subtitulo, rol = null, saliendo = false }) {
  const IconoRol = rol ? ICONO_POR_ROL[rol] || User : null

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-accent px-6 text-white transition-opacity duration-300 ${
        saliendo ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="animate-login-rise flex flex-col items-center text-center">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <svg
            viewBox="0 0 96 96"
            className="animate-splash-spin absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <circle
              cx="48"
              cy="48"
              r="42"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2.5"
            />
            <circle
              cx="48"
              cy="48"
              r="42"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="72 200"
            />
          </svg>
          {IconoRol ? (
            <IconoRol size={36} strokeWidth={1.6} className="text-white" />
          ) : (
            <MarcaEcoMisti size={46} variante="inverso" animado />
          )}
        </div>

        <div className="mt-6 flex items-center gap-2">
          {IconoRol && <MarcaEcoMisti size={20} variante="inverso" />}
          <p className="text-xl font-semibold tracking-[-0.015em] text-white">
            EcoMisti
          </p>
        </div>
        <p className="mt-1.5 text-sm text-white/85">{titulo}</p>
        {subtitulo && <p className="mt-1 text-xs text-white/65">{subtitulo}</p>}

        <CamionRecoleccionAnimado />
      </div>
    </div>
  )
}

function prefiereMenosMovimiento() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Login en 2 columnas:
 * - Izquierda: acceso (Usuario/Admin o Recolector)
 * - Derecha: fotografía editorial de Quebrada Honda, Arequipa
 */
export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [modo, setModo] = useState('usuario')
  const [form, setForm] = useState({
    email: '',
    password: '',
    dni: '',
    pin: '',
  })
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [faseIntro, setFaseIntro] = useState(() =>
    prefiereMenosMovimiento() ? 'listo' : 'visible',
  )
  const [etapaFoto, setEtapaFoto] = useState(() =>
    prefiereMenosMovimiento() ? 'despues' : 'antes',
  )
  const [usuarioEntrando, setUsuarioEntrando] = useState(null)
  const timerRef = useRef(null)

  useEffect(() => {
    if (prefiereMenosMovimiento()) return
    const tFade = setTimeout(() => setFaseIntro('saliendo'), 950)
    const tFin = setTimeout(() => setFaseIntro('listo'), 1250)
    const tFoto = setTimeout(() => setEtapaFoto('despues'), 3000)
    return () => {
      clearTimeout(tFade)
      clearTimeout(tFin)
      clearTimeout(tFoto)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      const credenciales =
        modo === 'recolector'
          ? { dni: form.dni.trim(), pin: form.pin.trim() }
          : { email: form.email.trim(), password: form.password }
      const user = await login(credenciales)
      setUsuarioEntrando(user)

      const duracion = prefiereMenosMovimiento() ? 150 : 1050
      timerRef.current = setTimeout(() => {
        navigate(rutaInicialPorRol(user.rol), { replace: true })
      }, duracion)
    } catch (err) {
      setError(mensajeError(err))
      setCargando(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-surface text-ink">
      {faseIntro !== 'listo' && (
        <PantallaVerdeCarga
          titulo="Cargando acceso"
          subtitulo="Arequipa · Programa EcoPuntos"
          saliendo={faseIntro === 'saliendo'}
        />
      )}

      {usuarioEntrando && (
        <PantallaVerdeCarga
          rol={usuarioEntrando.rol}
          titulo={`Ingresando como ${labelRol(usuarioEntrando.rol).toLowerCase()}`}
          subtitulo={
            usuarioEntrando.nombres
              ? `${usuarioEntrando.nombres} ${usuarioEntrando.apellidos || ''}`.trim()
              : 'Arequipa, Perú'
          }
        />
      )}

      <div className="animate-login-rise grid min-h-screen w-full lg:grid-cols-2">
        {/* Columna izquierda: Login */}
        <section className="flex flex-col bg-surface px-8 py-8 sm:px-14 lg:px-16">
          <header className="flex items-center gap-2.5">
            <MarcaEcoMisti size={28} />
            <span className="text-base font-semibold tracking-[-0.01em] text-ink">
              EcoMisti
            </span>
          </header>

          <div className="mx-auto my-auto w-full max-w-[360px] py-12">
            <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-ink">
              Iniciar sesión
            </h1>
            <p className="mt-2 text-sm text-ink-secondary">
              Ingresa tus datos para continuar
            </p>

            <form onSubmit={onSubmit} className="mt-7">
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-subtle p-1">
                {[
                  ['usuario', 'Ciudadano / Admin'],
                  ['recolector', 'Recolector'],
                ].map(([valor, etiqueta]) => (
                  <button
                    key={valor}
                    type="button"
                    onClick={() => {
                      setModo(valor)
                      setError('')
                    }}
                    className={`h-9 rounded-lg text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ${
                      modo === valor
                        ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {etiqueta}
                  </button>
                ))}
              </div>

              {error && (
                <AlertBanner tipo="error" className="mt-5 mb-0">
                  {error}
                </AlertBanner>
              )}

              <div className="mt-5 space-y-4">
                {modo === 'usuario' ? (
                  <>
                    <label className="block text-[13px] font-medium text-ink-secondary">
                      Correo electrónico
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className={`${INPUT_CLASS} mt-1.5 h-10`}
                        placeholder="usuario@correo.pe"
                      />
                    </label>
                    <label className="block text-[13px] font-medium text-ink-secondary">
                      Contraseña
                      <input
                        type="password"
                        required
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        className={`${INPUT_CLASS} mt-1.5 h-10`}
                        placeholder="••••••••"
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label className="block text-[13px] font-medium text-ink-secondary">
                      DNI
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        pattern="\d{8}"
                        title="El DNI debe tener 8 dígitos"
                        value={form.dni}
                        onChange={(e) => setForm({ ...form, dni: e.target.value })}
                        className={`${INPUT_CLASS} mt-1.5 h-10 font-mono tabular-nums`}
                        placeholder="72882624"
                      />
                    </label>
                    <label className="block text-[13px] font-medium text-ink-secondary">
                      PIN (6 dígitos)
                      <input
                        type="password"
                        inputMode="numeric"
                        required
                        pattern="\d{6}"
                        title="El PIN debe tener 6 dígitos"
                        value={form.pin}
                        onChange={(e) => setForm({ ...form, pin: e.target.value })}
                        className={`${INPUT_CLASS} mt-1.5 h-10 font-mono tabular-nums`}
                        placeholder="••••••"
                      />
                    </label>
                  </>
                )}
              </div>

              <button
                type="submit"
                disabled={cargando}
                className={`${BTN_PRIMARY} mt-6 h-10 w-full`}
              >
                {cargando ? 'Verificando…' : 'Ingresar'}
              </button>

              {modo === 'usuario' ? (
                <p className="mt-5 text-center text-sm text-ink-secondary">
                  ¿Aún no tienes cuenta?{' '}
                  <Link
                    to="/registro-ciudadano"
                    className="font-medium text-accent-ink hover:underline"
                  >
                    Ciudadano
                  </Link>{' '}
                  ·{' '}
                  <Link
                    to="/registro-urbanizacion"
                    className="font-medium text-accent-ink hover:underline"
                  >
                    Urbanización
                  </Link>
                </p>
              ) : (
                <p className="mt-5 text-center text-xs leading-5 text-ink-muted">
                  Las cuentas de recolector las habilita el administrador municipal con tu
                  DNI y PIN inicial.
                </p>
              )}
            </form>
          </div>
        </section>

        {/* Columna derecha: marco con separación y transición automática lenta */}
        <aside className="hidden bg-surface p-6 lg:block">
          <div className="relative h-full w-full overflow-hidden rounded-2xl bg-subtle">
            <img
              src={botaderoImg}
              alt="Botadero de Quebrada Honda en Arequipa"
              fetchPriority="high"
              className={`absolute inset-0 h-full w-full object-cover object-center transition-[opacity,transform] duration-[3500ms] ease-out ${
                etapaFoto === 'despues'
                  ? 'scale-[1.03] opacity-0'
                  : 'scale-100 opacity-100'
              }`}
            />
            <img
              src={compostajeImg}
              alt="Planta de compostaje municipal en Arequipa"
              className={`absolute inset-0 h-full w-full object-cover object-center transition-[opacity,transform] duration-[3500ms] ease-out ${
                etapaFoto === 'despues'
                  ? 'scale-100 opacity-100'
                  : 'scale-[1.04] opacity-0'
              }`}
            />

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-ink/70 via-ink/20 to-transparent" />

            <div className="pointer-events-none absolute inset-x-0 bottom-0 p-8">
              <div className="relative h-6">
                <p
                  className={`absolute inset-0 font-mono text-sm text-white transition-opacity duration-[3500ms] ease-out ${
                    etapaFoto === 'despues' ? 'opacity-0' : 'opacity-100'
                  }`}
                >
                  Botadero · Quebrada Honda
                </p>
                <p
                  className={`absolute inset-0 font-mono text-sm text-white transition-opacity duration-[3500ms] ease-out ${
                    etapaFoto === 'despues' ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  Compostaje · Arequipa
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
