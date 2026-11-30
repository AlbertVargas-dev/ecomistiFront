import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Clock, MapPin, Search } from 'lucide-react'
import { api, mensajeError } from '../../lib/api.js'
import { formatEntero, formatKg, labelResiduo } from '../../lib/formato.js'
import MapaPuntos from '../../components/MapaPuntos.jsx'
import {
  AlertBanner,
  CARD_CLASS,
  EmptyState,
  INPUT_CLASS,
  PageHeader,
  SELECT_CLASS,
  StatCard,
  StatusBadge,
} from '../../components/ui.jsx'

export default function Panel() {
  const [panel, setPanel] = useState(null)
  const [puntos, setPuntos] = useState([])
  const [errorPuntos, setErrorPuntos] = useState('')
  const [distrito, setDistrito] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [puntoActivoId, setPuntoActivoId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true
    Promise.allSettled([
      api.get('/usuarios/me/panel'),
      api.get('/puntos-encuentro'),
    ]).then(([resPanel, resPuntos]) => {
      if (!activo) return
      if (resPanel.status === 'fulfilled') setPanel(resPanel.value.data)
      else setError(mensajeError(resPanel.reason))
      if (resPuntos.status === 'fulfilled') setPuntos(resPuntos.value.data)
      else setErrorPuntos(mensajeError(resPuntos.reason))
    })
    return () => {
      activo = false
    }
  }, [])

  if (error) return <AlertBanner tipo="error">{error}</AlertBanner>
  if (!panel) {
    return (
      <div className="py-12 text-center text-sm text-ink-muted">
        Cargando resumen de tu cuenta…
      </div>
    )
  }

  const distritos = [...new Set(puntos.map((p) => p.distrito).filter(Boolean))]
  const q = busqueda.trim().toLowerCase()
  const puntosFiltrados = puntos.filter((p) => {
    if (distrito && p.distrito !== distrito) return false
    if (!q) return true
    return (
      p.nombre.toLowerCase().includes(q) ||
      p.distrito.toLowerCase().includes(q) ||
      p.direccion.toLowerCase().includes(q)
    )
  })

  const totalTiposKg = panel.kgPorTipo.reduce((s, k) => s + k.kg, 0) || 1

  return (
    <div>
      <PageHeader
        titulo="Resumen"
        descripcion="Tus EcoPuntos, entregas registradas y puntos de reciclaje cercanos"
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          etiqueta="EcoPuntos disponibles"
          valor={formatEntero(panel.puntosActuales)}
          unidad="pts"
          detalle={`Acumulados históricos: ${formatEntero(panel.puntosHistoricos)} pts`}
          destacado
        />
        <StatCard
          etiqueta="Residuos entregados"
          valor={formatKg(panel.totalKg)}
          unidad="kg"
          detalle="Peso total validado en puntos de reciclaje"
        />
        <StatCard
          etiqueta="Entregas registradas"
          valor={formatEntero(panel.totalEntregas)}
          detalle={
            panel.kgPorTipo.length > 0
              ? panel.kgPorTipo
                  .map((k) => `${labelResiduo(k.tipoResiduo)} ${formatKg(k.kg)} kg`)
                  .join(' · ')
              : 'Aún sin entregas validadas'
          }
        />
      </div>

      {panel.kgPorTipo.length > 0 && (
        <section className={`${CARD_CLASS} mt-4 p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            <span className="font-medium text-ink">Distribución por tipo de residuo</span>
            <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
              {panel.kgPorTipo.map((k, idx) => (
                <span key={k.tipoResiduo} className="inline-flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${idx === 0 ? 'bg-accent' : 'bg-ink/35'}`}
                  />
                  {labelResiduo(k.tipoResiduo)}: {formatKg(k.kg)} kg ({formatEntero(k.puntos)} pts)
                </span>
              ))}
            </div>
          </div>
          <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-subtle">
            {panel.kgPorTipo.map((k, idx) => (
              <div
                key={k.tipoResiduo}
                className={idx === 0 ? 'bg-accent' : 'bg-ink/30'}
                style={{ width: `${Math.max(4, (k.kg / totalTiposKg) * 100)}%` }}
              />
            ))}
          </div>
        </section>
      )}

      <section className={`${CARD_CLASS} mt-6 p-6`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[15px] font-medium text-ink">
                Puntos de EcoReciclaje
              </h2>
              <StatusBadge tono="ok" vivo={puntosFiltrados.length > 0}>
                {puntosFiltrados.length}{' '}
                {puntosFiltrados.length === 1 ? 'activo' : 'activos'}
              </StatusBadge>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Selecciona un punto para ubicarlo en el mapa o abrir la ruta en Google Maps
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search
                size={15}
                strokeWidth={1.5}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value)
                  setPuntoActivoId(null)
                }}
                placeholder="Buscar punto o dirección"
                className={`${INPUT_CLASS} w-56 pl-9`}
              />
            </div>
            {distritos.length > 1 && (
              <select
                value={distrito}
                onChange={(e) => {
                  setDistrito(e.target.value)
                  setPuntoActivoId(null)
                }}
                className={SELECT_CLASS}
              >
                <option value="">Todos los distritos</option>
                {distritos.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {errorPuntos && (
          <AlertBanner tipo="error" className="mt-4 mb-0">
            {errorPuntos}
          </AlertBanner>
        )}

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1 lg:col-span-5">
            {puntosFiltrados.map((p) => {
              const seleccionado = puntoActivoId === p.id
              return (
                <div
                  key={p.id}
                  onClick={() => setPuntoActivoId(p.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setPuntoActivoId(p.id)
                    }
                  }}
                  className={`rounded-xl border p-4 transition-[background-color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 ${
                    seleccionado
                      ? 'border-accent/40 bg-accent-soft/60'
                      : 'border-ink/8 bg-surface hover:bg-page'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-ink">{p.nombre}</p>
                    <span className="shrink-0 rounded-md bg-subtle px-2 py-0.5 text-xs text-ink-secondary">
                      {p.distrito}
                    </span>
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-secondary">
                    <MapPin size={13} strokeWidth={1.5} className="shrink-0 text-ink-muted" />
                    <span className="truncate">{p.direccion}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-ink-muted">
                      <Clock size={13} strokeWidth={1.5} className="shrink-0" />
                      {p.horario}
                    </span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${p.latitud},${p.longitud}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 font-medium text-accent-ink hover:underline"
                    >
                      Cómo llegar
                      <ArrowUpRight size={13} strokeWidth={1.5} />
                    </a>
                  </div>
                </div>
              )
            })}
            {puntosFiltrados.length === 0 && !errorPuntos && (
              <EmptyState>No se encontraron puntos de reciclaje activos</EmptyState>
            )}
          </div>

          <div className="lg:col-span-7">
            <MapaPuntos
              puntos={puntosFiltrados}
              puntoActivoId={puntoActivoId}
              onSeleccionarPunto={setPuntoActivoId}
            />
          </div>
        </div>
      </section>

      <section className={`${CARD_CLASS} mt-6 p-6`}>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[15px] font-medium text-ink">Recompensas disponibles</h2>
          <Link
            to="/ofertas"
            className="inline-flex items-center gap-1 text-sm font-medium text-accent-ink hover:underline"
          >
            Ver todas
            <ArrowRight size={14} strokeWidth={1.5} />
          </Link>
        </div>

        {panel.recompensasDisponibles.length === 0 ? (
          <EmptyState>Aún no hay recompensas disponibles para tu perfil</EmptyState>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {panel.recompensasDisponibles.map((o) => (
              <div
                key={o.id}
                className="flex flex-col justify-between rounded-xl border border-ink/8 bg-page/60 p-4"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{o.titulo}</p>
                  <p className="mt-1 text-xs leading-5 text-ink-secondary">
                    {o.descripcion}
                  </p>
                </div>
                <p className="mt-4 font-mono text-sm font-medium tabular-nums text-accent-ink">
                  {formatEntero(o.costoPuntos)} pts
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
