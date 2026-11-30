import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import { formatEntero, labelRol } from '../../lib/formato.js'
import {
  AlertBanner,
  CARD_CLASS,
  EmptyState,
  PageHeader,
  StatCard,
} from '../../components/ui.jsx'

/** EcoPuntos: resumen de emisión + top clientes por saldo. */
export default function EcoPuntos() {
  const [resumen, setResumen] = useState(null)
  const [clientes, setClientes] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api.get('/admin/dashboard/resumen'),
      api.get('/admin/dashboard/clientes', { params: { take: 10 } }),
    ])
      .then(([{ data: r }, { data: c }]) => {
        setResumen(r)
        setClientes(c)
      })
      .catch((err) => setError(mensajeError(err)))
  }, [])

  const top = [...clientes]
    .sort((a, b) => b.puntosActuales - a.puntosActuales)
    .slice(0, 5)
  const maxPts = Math.max(1, top[0]?.puntosActuales || 1)

  return (
    <div>
      <PageHeader
        titulo="EcoPuntos"
        descripcion="Emisión y saldos vigentes en el programa"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          etiqueta="Puntos emitidos en el período"
          valor={formatEntero(resumen?.totalPuntosEmitidos)}
          unidad="pts"
          destacado
        />
        <StatCard
          etiqueta="Clientes activos"
          valor={formatEntero(resumen?.totalClientes)}
        />
        <StatCard
          etiqueta="Recompensas activas"
          valor={formatEntero(resumen?.ofertasActivas)}
        />
      </div>

      <section className={`${CARD_CLASS} mt-6 p-6`}>
        <h2 className="text-[15px] font-medium text-ink">Top clientes por saldo</h2>
        {top.length === 0 ? (
          <EmptyState>Sin clientes con saldo registrado</EmptyState>
        ) : (
          <ul className="mt-5 space-y-4">
            {top.map((c, idx) => {
              const pct = Math.max(4, Math.round((c.puntosActuales / maxPts) * 100))
              return (
                <li key={c.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium text-ink">
                      {c.nombres} {c.apellidos}{' '}
                      <span className="font-normal text-ink-muted">
                        · {labelRol(c.rol)}
                      </span>
                    </span>
                    <span className="font-mono text-xs font-medium tabular-nums text-accent-ink">
                      {formatEntero(c.puntosActuales)} pts
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className={`h-full rounded-full ${idx === 0 ? 'bg-accent' : 'bg-ink/25'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
