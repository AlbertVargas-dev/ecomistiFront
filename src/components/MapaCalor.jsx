import { formatKg } from '../lib/formato.js'

const OPACIDAD_NIVEL = {
  ALTA: { dot: 'bg-accent', bar: 'bg-accent', etiqueta: 'Alta' },
  MEDIA: { dot: 'bg-accent/55', bar: 'bg-ink/35', etiqueta: 'Media' },
  BAJA: { dot: 'bg-ink/25', bar: 'bg-ink/18', etiqueta: 'Baja' },
}

/**
 * Distribución por zonas de recolección: vista espacial compacta + ranking con barras finas.
 * Complementa al gráfico principal sin duplicar un segundo gráfico del mismo peso.
 */
export default function MapaCalor({ puntos = [] }) {
  if (puntos.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-ink/10 bg-page text-sm text-ink-muted">
        Sin puntos con entregas registradas
      </div>
    )
  }

  const ordenados = [...puntos].sort((a, b) => b.totalKg - a.totalKg)
  const maxKg = Math.max(1, ordenados[0]?.totalKg || 1)

  const lats = puntos.map((p) => p.latitud)
  const lngs = puntos.map((p) => p.longitud)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const rangoLat = maxLat - minLat || 1
  const rangoLng = maxLng - minLng || 1

  const pos = (p) => ({
    x: 24 + ((p.longitud - minLng) / rangoLng) * 312,
    y: 108 - ((p.latitud - minLat) / rangoLat) * 84,
    r: 6 + Math.min(12, (p.totalKg / maxKg) * 12),
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-xl border border-ink/8 bg-page">
        <svg viewBox="0 0 360 128" className="h-32 w-full" role="img" aria-label="Distribución espacial de zonas">
          {[32, 64, 96].map((yy) => (
            <line key={`h-${yy}`} x1="0" x2="360" y1={yy} y2={yy} stroke="rgba(23,23,23,0.05)" />
          ))}
          {[72, 144, 216, 288].map((xx) => (
            <line key={`v-${xx}`} y1="0" y2="128" x1={xx} x2={xx} stroke="rgba(23,23,23,0.05)" />
          ))}
          {puntos.map((p) => {
            const { x, y, r } = pos(p)
            const esAlta = p.nivel === 'ALTA'
            const color = esAlta ? '#15803d' : p.nivel === 'MEDIA' ? '#525252' : '#a3a3a3'
            return (
              <g key={p.puntoId}>
                <circle cx={x} cy={y} r={r} fill={color} opacity="0.16" />
                <circle cx={x} cy={y} r="3.5" fill={color} />
                <title>{`${p.nombre} (${p.distrito}) — ${formatKg(p.totalKg)} kg`}</title>
              </g>
            )
          })}
        </svg>
        <div className="flex items-center justify-between border-t border-ink/6 bg-surface/80 px-3 py-1.5 text-[11px] text-ink-muted">
          <span>Densidad por punto</span>
          <div className="flex items-center gap-3">
            {Object.entries(OPACIDAD_NIVEL).map(([clave, cfg]) => (
              <span key={clave} className="inline-flex items-center gap-1">
                <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
                {cfg.etiqueta}
              </span>
            ))}
          </div>
        </div>
      </div>

      <ul className="space-y-3">
        {ordenados.slice(0, 5).map((p, idx) => {
          const pct = Math.max(4, Math.round((p.totalKg / maxKg) * 100))
          const estilo = OPACIDAD_NIVEL[p.nivel] || OPACIDAD_NIVEL.BAJA
          return (
            <li key={p.puntoId}>
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="truncate font-medium text-ink">
                  {p.nombre}{' '}
                  <span className="font-normal text-ink-muted">· {p.distrito}</span>
                </span>
                <span className="shrink-0 font-mono tabular-nums text-ink-secondary">
                  {formatKg(p.totalKg)} kg
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className={`h-full rounded-full ${idx === 0 ? 'bg-accent' : estilo.bar}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
