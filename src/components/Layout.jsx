import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Building2,
  Coins,
  FileBarChart2,
  Gift,
  LayoutGrid,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  QrCode,
  Recycle,
  RefreshCw,
  Route as RouteIcon,
  Scale,
  ScanLine,
  Search,
  Ticket,
  Truck,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../context/useAuth.js'
import { api, mensajeError } from '../lib/api.js'
import { rutaInicialPorRol } from '../lib/auth.js'
import { labelRol } from '../lib/formato.js'
import { MarcaEcoMisti } from './MarcaEcoMisti.jsx'

const SECCIONES_ADMIN = [
  {
    titulo: 'Operación',
    items: [
      { to: '/', label: 'Resumen general', Icon: LayoutGrid, end: true },
      { to: '/recolecciones', label: 'Recolecciones', Icon: Recycle },
      { to: '/rutas', label: 'Rutas', Icon: RouteIcon },
      { to: '/puntos', label: 'Puntos de reciclaje', Icon: MapPin },
      { to: '/incidencias', label: 'Incidencias', Icon: AlertTriangle },
    ],
  },
  {
    titulo: 'Analítica',
    items: [
      { to: '/estadisticas', label: 'Estadísticas', Icon: BarChart3 },
      { to: '/reportes', label: 'Reportes', Icon: FileBarChart2 },
    ],
  },
  {
    titulo: 'Incentivos',
    items: [
      { to: '/ecopuntos', label: 'EcoPuntos', Icon: Coins },
      { to: '/ofertas-admin', label: 'Recompensas', Icon: Gift },
      { to: '/factores', label: 'Factores', Icon: Scale },
    ],
  },
  {
    titulo: 'Directorio',
    items: [
      { to: '/ciudadanos', label: 'Ciudadanos', Icon: Users },
      { to: '/personal', label: 'Personal', Icon: UserCheck },
      { to: '/vehiculos', label: 'Vehículos', Icon: Truck },
      { to: '/cooperativas', label: 'Cooperativas', Icon: Building2 },
      { to: '/perfil', label: 'Mi perfil', Icon: User },
    ],
  },
]

const SECCIONES_CIUDADANO = [
  {
    titulo: 'Mi cuenta',
    items: [
      { to: '/panel', label: 'Resumen', Icon: LayoutGrid },
      { to: '/mi-qr', label: 'Mi QR', Icon: QrCode },
      { to: '/entregas', label: 'Mis entregas', Icon: PackageCheck },
      { to: '/movimientos', label: 'Movimientos', Icon: ArrowLeftRight },
    ],
  },
  {
    titulo: 'Beneficios y soporte',
    items: [
      { to: '/ofertas', label: 'Recompensas', Icon: Gift },
      { to: '/vouchers', label: 'Mis vouchers', Icon: Ticket },
      { to: '/incidencias-nueva', label: 'Reportar incidencia', Icon: AlertTriangle },
      { to: '/perfil', label: 'Mi perfil', Icon: User },
    ],
  },
]

const SECCIONES_RECOLECTOR = [
  {
    titulo: 'Operación en campo',
    items: [
      { to: '/recolector', label: 'Resumen', Icon: LayoutGrid, end: true },
      { to: '/recolector/escanear', label: 'Escanear QR', Icon: ScanLine },
      { to: '/recolector/sincronizar', label: 'Sincronizar', Icon: RefreshCw },
      { to: '/perfil', label: 'Mi perfil', Icon: User },
    ],
  },
]

const MENUS_POR_ROL = {
  ADMIN: SECCIONES_ADMIN,
  RECOLECTOR: SECCIONES_RECOLECTOR,
}

function horaActual() {
  return new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function Layout() {
  const { user, perfiles, logout, cambiarPerfil } = useAuth()
  const navigate = useNavigate()

  function irAPerfil(rol) {
    cambiarPerfil(rol)
    navigate(rutaInicialPorRol(rol))
  }

  const secciones = MENUS_POR_ROL[user?.rol] || SECCIONES_CIUDADANO
  const [q, setQ] = useState('')
  const [resultados, setResultados] = useState(null)
  const [errorBusqueda, setErrorBusqueda] = useState('')
  const [notificaciones, setNotificaciones] = useState([])
  const [verNotificaciones, setVerNotificaciones] = useState(false)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [relojTexto, setRelojTexto] = useState(horaActual)

  useEffect(() => {
    const id = setInterval(() => setRelojTexto(horaActual()), 30000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (user?.rol !== 'CIUDADANO' && user?.rol !== 'URBANIZACION') return
    let activo = true
    api
      .get('/usuarios/me/notificaciones')
      .then(({ data }) => {
        if (activo) setNotificaciones(Array.isArray(data) ? data : [])
      })
      .catch(() => {})
    return () => {
      activo = false
    }
  }, [user?.rol])

  async function buscar(e) {
    e.preventDefault()
    if (!q.trim()) return
    setErrorBusqueda('')
    try {
      const { data } = await api.get('/admin/buscar', { params: { q } })
      setResultados(data)
    } catch (err) {
      setErrorBusqueda(mensajeError(err))
    }
  }

  function salir() {
    logout()
    navigate('/login')
  }

  const noLeidas = notificaciones.filter((n) => !n.leida).length

  async function marcarLeida(n) {
    try {
      await api.patch(`/usuarios/me/notificaciones/${n.id}/leida`)
      setNotificaciones((lista) =>
        lista.map((x) => (x.id === n.id ? { ...x, leida: true } : x)),
      )
    } catch {
      // se ignora
    }
  }

  const totalResultados = resultados
    ? (resultados.usuarios?.length || 0) +
      (resultados.vouchers?.length || 0) +
      (resultados.puntos?.length || 0)
    : 0

  return (
    <div className="flex min-h-screen bg-page text-ink">
      {menuAbierto && (
        <div
          className="fixed inset-0 z-30 bg-ink/30 lg:hidden"
          onClick={() => setMenuAbierto(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 shrink-0 flex-col border-r border-ink/8 bg-subtle transition-transform duration-200 lg:sticky lg:top-0 lg:translate-x-0 ${
          menuAbierto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-ink/8 px-4">
          <div className="flex items-center gap-2.5">
            <MarcaEcoMisti size={28} />
            <div className="leading-tight">
              <p className="text-[15px] font-semibold tracking-[-0.01em] text-ink">
                EcoMisti
              </p>
              <p className="text-xs text-ink-muted">{labelRol(user?.rol) || 'Portal'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMenuAbierto(false)}
            aria-label="Cerrar menú"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 hover:bg-raised hover:text-ink lg:hidden"
          >
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          {secciones.map((sec, idx) => (
            <div key={sec.titulo} className={idx > 0 ? 'mt-6' : ''}>
              <p className="mb-2 px-2.5 text-xs font-medium text-ink-muted">
                {sec.titulo}
              </p>
              <div className="space-y-0.5">
                {sec.items.map((item) => {
                  const Icono = item.Icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMenuAbierto(false)}
                      className={({ isActive }) =>
                        `flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-[background-color,color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 ${
                          isActive
                            ? 'border border-ink/8 bg-surface font-medium text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                            : 'border border-transparent text-ink-secondary hover:bg-raised/70 hover:text-ink'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                            <Icono
                              size={16}
                              strokeWidth={1.5}
                              className={isActive ? 'text-accent-ink' : 'text-ink-muted'}
                            />
                          </span>
                          <span className="truncate">{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-ink/8 p-3">
          <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink/8 bg-surface text-xs font-medium text-ink">
              {user?.nombres?.charAt(0)?.toUpperCase() ?? 'E'}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium text-ink">
                {user?.nombres ?? 'Usuario'}
              </p>
              <p className="truncate text-xs text-ink-muted">{labelRol(user?.rol)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={salir}
            className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-ink/10 bg-surface px-3 text-sm font-medium text-ink-secondary transition-[background-color,color,transform] duration-150 hover:bg-raised hover:text-ink active:scale-[0.98]"
          >
            <LogOut size={15} strokeWidth={1.5} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-ink/8 bg-surface/95 px-4 backdrop-blur-sm sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuAbierto(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ink/10 bg-surface text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu size={16} strokeWidth={1.5} />
            </button>

            {user?.rol === 'ADMIN' ? (
              <form onSubmit={buscar} className="relative w-full max-w-xs">
                <Search
                  size={15}
                  strokeWidth={1.5}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
                />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Buscar usuario, voucher o punto"
                  className="h-9 w-full rounded-lg border border-ink/12 bg-page pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted transition-[border-color,background-color,box-shadow] duration-150 focus:border-accent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-accent/15"
                />
                {resultados && (
                  <div className="animate-dialog-enter absolute left-0 top-11 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-ink/8 bg-surface p-4 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                    <div className="flex items-center justify-between pb-2">
                      <p className="text-xs font-medium text-ink-muted">
                        Resultados ({totalResultados})
                      </p>
                      <button
                        type="button"
                        onClick={() => setResultados(null)}
                        aria-label="Cerrar resultados"
                        className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
                      >
                        <X size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                    {totalResultados === 0 && (
                      <p className="py-2 text-sm text-ink-muted">
                        Sin coincidencias para esta búsqueda
                      </p>
                    )}
                    {resultados.usuarios.length > 0 && (
                      <div className="mt-1 border-t border-ink/6 pt-2">
                        <p className="text-xs font-medium text-ink-muted">
                          Usuarios ({resultados.usuarios.length})
                        </p>
                        {resultados.usuarios.map((u) => (
                          <p key={u.id} className="py-1 text-sm text-ink">
                            {u.nombres} {u.apellidos}{' '}
                            <span className="text-xs text-ink-muted">
                              · {labelRol(u.rol)}
                            </span>
                          </p>
                        ))}
                      </div>
                    )}
                    {resultados.vouchers.length > 0 && (
                      <div className="mt-2 border-t border-ink/6 pt-2">
                        <p className="text-xs font-medium text-ink-muted">
                          Vouchers ({resultados.vouchers.length})
                        </p>
                        {resultados.vouchers.map((v) => (
                          <p key={v.id} className="py-1 text-sm text-ink">
                            <span className="font-mono text-xs">{v.codigoVoucher}</span>{' '}
                            <span className="text-xs text-ink-muted">· {v.estado}</span>
                          </p>
                        ))}
                      </div>
                    )}
                    {resultados.puntos.length > 0 && (
                      <div className="mt-2 border-t border-ink/6 pt-2">
                        <p className="text-xs font-medium text-ink-muted">
                          Puntos ({resultados.puntos.length})
                        </p>
                        {resultados.puntos.map((p) => (
                          <p key={p.id} className="py-1 text-sm text-ink">
                            {p.nombre}{' '}
                            <span className="text-xs text-ink-muted">· {p.distrito}</span>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {errorBusqueda && (
                  <p className="absolute left-0 top-11 text-xs text-[#b91c1c]">
                    {errorBusqueda}
                  </p>
                )}
              </form>
            ) : (
              <p className="truncate text-sm font-medium text-ink-secondary">
                {user?.rol === 'RECOLECTOR'
                  ? 'Portal de recolección'
                  : 'Programa municipal EcoPuntos'}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-4 text-xs text-ink-secondary">
            {(user?.rol === 'CIUDADANO' || user?.rol === 'URBANIZACION') && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setVerNotificaciones((v) => !v)}
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-ink-secondary transition-colors duration-150 hover:border-ink/8 hover:bg-subtle hover:text-ink"
                  aria-label="Notificaciones"
                >
                  <Bell size={16} strokeWidth={1.5} />
                  {noLeidas > 0 && (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-medium text-white tabular-nums">
                      {noLeidas}
                    </span>
                  )}
                </button>
                {verNotificaciones && (
                  <div className="animate-dialog-enter absolute right-0 top-11 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-ink/8 bg-surface p-3 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                    <div className="flex items-center justify-between px-2 pb-2">
                      <p className="text-xs font-medium text-ink-muted">Notificaciones</p>
                      <button
                        type="button"
                        onClick={() => setVerNotificaciones(false)}
                        aria-label="Cerrar notificaciones"
                        className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-subtle hover:text-ink"
                      >
                        <X size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                    {notificaciones.length === 0 ? (
                      <p className="px-2 py-4 text-center text-sm text-ink-muted">
                        Sin notificaciones
                      </p>
                    ) : (
                      <div className="max-h-72 space-y-1 overflow-y-auto">
                        {notificaciones.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => marcarLeida(n)}
                            className={`block w-full rounded-lg px-2.5 py-2 text-left text-sm transition-colors duration-150 hover:bg-subtle ${
                              n.leida ? 'text-ink-muted' : 'text-ink'
                            }`}
                          >
                            <p className="font-medium">{n.titulo}</p>
                            <p className="mt-0.5 text-xs text-ink-secondary">
                              {n.mensaje}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <span className="hidden items-center gap-1.5 text-ink-muted sm:inline-flex">
              <MapPin size={14} strokeWidth={1.5} />
              Arequipa, Perú
            </span>
            <span className="hidden font-mono tabular-nums text-ink-muted md:inline">
              {relojTexto}
            </span>

            {perfiles.length > 1 && (
              <select
                value={user?.rol}
                onChange={(e) => irAPerfil(e.target.value)}
                aria-label="Cambiar de sesión"
                className="h-8 rounded-lg border border-ink/12 bg-page px-2.5 text-xs font-medium text-ink transition-colors duration-150 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
              >
                {perfiles.map((rol) => (
                  <option key={rol} value={rol}>
                    Sesión: {labelRol(rol)}
                  </option>
                ))}
              </select>
            )}
          </div>
        </header>

        <main className="flex-1">
          <div className="animate-page-enter mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-8 sm:py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
