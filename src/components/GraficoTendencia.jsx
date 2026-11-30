import { useState } from 'react'
import { formatKg } from '../lib/formato.js'

function curvaSuave(puntos) {
  if (puntos.length === 0) return ''
  if (puntos.length === 1) return `M${puntos[0].x},${puntos[0].y}`
  let d = `M${puntos[0].x},${puntos[0].y}`
  for (let i = 0; i < puntos.length - 1; i++) {
    const p0 = puntos[Math.max(0, i - 1)]
    const p1 = puntos[i]
    const p2 = puntos[i + 1]
    const p3 = puntos[Math.min(puntos.length - 1, i + 2)]
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`
  }
  return d
}

function techoLimpio(maximo) {
  if (maximo <= 0) return 10
  const exp = Math.pow(10, Math.floor(Math.log10(maximo)))
  const norm = maximo / exp
  const paso = norm <= 1.2 ? 1.2 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10
  return Math.ceil((paso * exp) / 2) * 2
}

/**
 * Gráfico principal de tendencia de recolección.
 * Un solo acento (#15803D) lidera el material reciclable; orgánicos y total van en neutros.
 */
export default function GraficoTendencia({ serie = [] }) {
  const [activoIdx, setActivoIdx] = useState(null)

  const W = 680
  const H = 260
  const PAD_LEFT = 46
  const PAD_RIGHT = 16
  const PAD_TOP = 16
  const PAD_BOTTOM = 32
  const innerW = W - PAD_LEFT - PAD_RIGHT
  const innerH = H - PAD_TOP - PAD_BOTTOM

  if (serie.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-ink/10 bg-page text-sm text-ink-muted">
        Sin datos registrados en este período
      </div>
    )
  }

  const maxReal = Math.max(
    1,
    ...serie.map((s) => Math.max(s.kgReciclables || 0, s.kgOrganicos || 0, s.totalKg || 0)),
  )
  const techo = techoLimpio(maxReal)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(techo * t))

  const x = (i) =>
    PAD_LEFT + (serie.length <= 1 ? innerW / 2 : (i * innerW) / (serie.length - 1))
  const y = (v) => PAD_TOP + innerH - (Math.max(0, v) / techo) * innerH

  const ptsReciclables = serie.map((s, i) => ({ x: x(i), y: y(s.kgReciclables || 0) }))
  const ptsOrganicos = serie.map((s, i) => ({ x: x(i), y: y(s.kgOrganicos || 0) }))
  const dReciclable = curvaSuave(ptsReciclables)
  const dOrganico = curvaSuave(ptsOrganicos)
  const dAreaReciclable =
    ptsReciclables.length > 1
      ? `${dReciclable} L${ptsReciclables[ptsReciclables.length - 1].x},${PAD_TOP + innerH} L${ptsReciclables[0].x},${PAD_TOP + innerH} Z`
      : ''

  const anchoBarra = Math.min(24, Math.max(8, (innerW / Math.max(serie.length, 1)) * 0.42))
  const pasoEtiquetas = serie.length > 10 ? Math.ceil(serie.length / 7) : 1
  const puntoActivo = activoIdx != null ? serie[activoIdx] : null

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Reciclable
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 bg-ink-muted" />
            Orgánico
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-ink/10" />
            Total diario
          </span>
        </div>

        <div className="font-mono text-xs tabular-nums text-ink-muted">
          {puntoActivo ? (
            <span className="text-ink-secondary">
              {puntoActivo.fecha} · Reciclable{' '}
              <span className="font-medium text-accent-ink">
                {formatKg(puntoActivo.kgReciclables)} kg
              </span>{' '}
              · Orgánico {formatKg(puntoActivo.kgOrganicos)} kg · Total{' '}
              {formatKg(puntoActivo.totalKg)} kg
            </span>
          ) : (
            <span>Máximo {formatKg(maxReal)} kg</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-64 w-full select-none"
        role="img"
        aria-label="Tendencia diaria de residuos recolectados en kilogramos"
        onMouseLeave={() => setActivoIdx(null)}
      >
        {/* Grilla horizontal y eje Y */}
        {ticks.map((t) => {
          const yy = y(t)
          return (
            <g key={t}>
              <line
                x1={PAD_LEFT}
                x2={W - PAD_RIGHT}
                y1={yy}
                y2={yy}
                stroke="rgba(23,23,23,0.07)"
                strokeWidth="1"
              />
              <text
                x={PAD_LEFT - 10}
                y={yy + 3.5}
                textAnchor="end"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
                fill="#737373"
              >
                {t}
              </text>
            </g>
          )
        })}

        {/* Barras neutras de total */}
        {serie.map((s, i) => {
          const top = y(s.totalKg || 0)
          const h = Math.max(0, PAD_TOP + innerH - top)
          return (
            <rect
              key={`bar-${s.fecha}`}
              x={x(i) - anchoBarra / 2}
              y={top}
              width={anchoBarra}
              height={h}
              fill={activoIdx === i ? 'rgba(23,23,23,0.12)' : 'rgba(23,23,23,0.06)'}
              rx="3"
            />
          )
        })}

        {/* Área suave bajo serie reciclable */}
        {dAreaReciclable && (
          <path d={dAreaReciclable} fill="rgba(21,128,61,0.07)" />
        )}

        {/* Línea secundaria: orgánicos */}
        <path
          d={dOrganico}
          fill="none"
          stroke="#737373"
          strokeWidth="1.75"
          strokeDasharray="4 3"
          strokeLinecap="round"
        />

        {/* Línea principal: reciclables */}
        <path
          d={dReciclable}
          fill="none"
          stroke="#15803d"
          strokeWidth="2.25"
          strokeLinecap="round"
        />

        {/* Guía y puntos activos al pasar el cursor */}
        {activoIdx != null && (
          <g>
            <line
              x1={x(activoIdx)}
              x2={x(activoIdx)}
              y1={PAD_TOP}
              y2={PAD_TOP + innerH}
              stroke="rgba(23,23,23,0.18)"
              strokeDasharray="2 2"
            />
            <circle
              cx={ptsOrganicos[activoIdx].x}
              cy={ptsOrganicos[activoIdx].y}
              r="3.5"
              fill="#ffffff"
              stroke="#737373"
              strokeWidth="2"
            />
            <circle
              cx={ptsReciclables[activoIdx].x}
              cy={ptsReciclables[activoIdx].y}
              r="4.5"
              fill="#ffffff"
              stroke="#15803d"
              strokeWidth="2.25"
            />
          </g>
        )}

        {/* Etiquetas eje X */}
        {serie.map((s, i) => {
          const mostrar =
            i === 0 || i === serie.length - 1 || i % pasoEtiquetas === 0
          if (!mostrar) return null
          return (
            <text
              key={`lbl-${s.fecha}`}
              x={x(i)}
              y={H - 8}
              textAnchor="middle"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
              fill={activoIdx === i ? '#171717' : '#737373'}
            >
              {s.fecha.slice(5)}
            </text>
          )
        })}

        {/* Zonas de interacción por columna */}
        {serie.map((s, i) => {
          const colW = serie.length <= 1 ? innerW : innerW / (serie.length - 1)
          return (
            <rect
              key={`hit-${s.fecha}`}
              x={Math.max(PAD_LEFT, x(i) - colW / 2)}
              y={PAD_TOP}
              width={colW}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setActivoIdx(i)}
            />
          )
        })}
      </svg>
    </div>
  )
}
