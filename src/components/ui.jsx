/**
 * Primitivas de interfaz compartidas de EcoMisti.
 * Escala de 4px, neutros claros (sillar/grafito), un solo acento (#15803D) y transición uniforme.
 */

export const INPUT_CLASS =
  'h-9 w-full rounded-lg border border-ink/14 bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-[border-color,box-shadow] duration-150 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15'

export const TEXTAREA_CLASS =
  'w-full rounded-lg border border-ink/14 bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted transition-[border-color,box-shadow] duration-150 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15'

export const SELECT_CLASS =
  'h-9 rounded-lg border border-ink/14 bg-surface px-3 text-sm text-ink transition-[border-color,box-shadow] duration-150 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15'

export const BTN_PRIMARY =
  'inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 focus-visible:ring-offset-1 disabled:opacity-50'

export const BTN_SECONDARY =
  'inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-ink/12 bg-surface px-4 text-sm font-medium text-ink transition-[background-color,border-color,transform] duration-150 hover:bg-subtle active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20 disabled:opacity-50'

export const BTN_DARK =
  'inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-white transition-[background-color,transform] duration-150 hover:bg-ink/88 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30 focus-visible:ring-offset-1 disabled:opacity-50'

export const BTN_GHOST =
  'inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-accent-ink transition-colors duration-150 hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25'

export const CARD_CLASS =
  'rounded-2xl border border-ink/8 bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04)]'

export const TH_CLASS =
  'px-5 py-3 text-left text-xs font-medium text-ink-muted whitespace-nowrap'

export const TD_CLASS = 'px-5 py-3 text-sm text-ink-secondary'

export function PageHeader({ titulo, descripcion, acciones }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[26px] leading-[1.15] font-medium tracking-[-0.02em] text-ink sm:text-[28px]">
          {titulo}
        </h1>
        {descripcion && (
          <p className="mt-1 text-sm text-ink-secondary">{descripcion}</p>
        )}
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
    </div>
  )
}

export function AlertBanner({ tipo = 'error', children, className = 'mb-6' }) {
  if (!children) return null
  const estilos = {
    error: 'border-negative/18 bg-negative-soft text-[#b91c1c]',
    ok: 'border-accent/18 bg-accent-soft text-accent-ink',
    aviso: 'border-warning/20 bg-warning-soft text-[#92400e]',
  }
  return (
    <div
      role={tipo === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-sm ${estilos[tipo] || estilos.error} ${className}`}
    >
      {children}
    </div>
  )
}

export function StatusBadge({ tono = 'neutral', children, vivo = false }) {
  const estilos = {
    ok: 'bg-accent-soft text-accent-ink',
    error: 'bg-negative-soft text-[#b91c1c]',
    aviso: 'bg-warning-soft text-[#92400e]',
    neutral: 'bg-subtle text-ink-secondary',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${estilos[tono] || estilos.neutral}`}
    >
      {vivo && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />}
      {children}
    </span>
  )
}

export function StatCard({ etiqueta, valor, unidad, detalle, tonoDetalle = 'muted', destacado = false }) {
  const colorDetalle = {
    positive: 'text-accent-ink',
    negative: 'text-[#b91c1c]',
    muted: 'text-ink-muted',
  }
  return (
    <div className={`${CARD_CLASS} p-5`}>
      <p className="text-[13px] text-ink-secondary">{etiqueta}</p>
      <p
        className={`mt-2 flex items-baseline gap-1.5 text-[28px] leading-none font-medium tabular-nums tracking-[-0.02em] sm:text-[32px] ${
          destacado ? 'text-accent-ink' : 'text-ink'
        }`}
      >
        <span>{valor}</span>
        {unidad && (
          <span className="font-mono text-xs font-normal tracking-normal text-ink-muted">
            {unidad}
          </span>
        )}
      </p>
      {detalle && (
        <p className={`mt-3 text-xs tabular-nums ${colorDetalle[tonoDetalle] || colorDetalle.muted}`}>
          {detalle}
        </p>
      )}
    </div>
  )
}

export function EmptyState({ children }) {
  return (
    <p className="flex min-h-32 items-center justify-center px-6 py-8 text-center text-sm text-ink-muted">
      {children}
    </p>
  )
}
