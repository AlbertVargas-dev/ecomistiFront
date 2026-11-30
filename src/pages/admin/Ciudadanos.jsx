import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { api, mensajeError } from '../../lib/api.js'
import {
  formatEntero,
  formatFecha,
  formatKg,
  labelEstadoVoucher,
  labelResiduo,
  labelRol,
} from '../../lib/formato.js'
import {
  AlertBanner,
  BTN_GHOST,
  BTN_SECONDARY,
  CARD_CLASS,
  EmptyState,
  PageHeader,
  StatusBadge,
  TD_CLASS,
  TH_CLASS,
} from '../../components/ui.jsx'

export default function Ciudadanos() {
  const [clientes, setClientes] = useState([])
  const [detalle, setDetalle] = useState(null)
  const [error, setError] = useState('')
  const [skip, setSkip] = useState(0)
  const TAKE = 10

  useEffect(() => {
    let activo = true
    api
      .get('/admin/dashboard/clientes', { params: { skip, take: TAKE } })
      .then(({ data }) => {
        if (!activo) return
        setError('')
        setClientes(data)
      })
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [skip])

  async function verDetalle(id) {
    setError('')
    try {
      const { data } = await api.get(`/admin/dashboard/clientes/${id}`)
      setDetalle(data)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Ciudadanos"
        descripcion="Clientes registrados con su saldo de EcoPuntos, kilogramos y vouchers"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {clientes.length === 0 ? (
          <EmptyState>No hay ciudadanos registrados</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-page/60">
                  <th className={TH_CLASS}>Cliente</th>
                  <th className={TH_CLASS}>Perfil</th>
                  <th className={`${TH_CLASS} text-right`}>Puntos</th>
                  <th className={`${TH_CLASS} text-right`}>Kg acumulados</th>
                  <th className={`${TH_CLASS} text-right`}>Entregas</th>
                  <th className={`${TH_CLASS} text-right`}>Vouchers</th>
                  <th className={`${TH_CLASS} text-right`}>Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {clientes.map((c) => (
                  <tr
                    key={c.id}
                    className={`transition-colors duration-150 hover:bg-page ${
                      detalle?.id === c.id ? 'bg-accent-soft/45' : ''
                    }`}
                  >
                    <td className={TD_CLASS}>
                      <p className="font-medium text-ink">
                        {c.nombres} {c.apellidos}
                      </p>
                      <p className="text-xs text-ink-muted">{c.email}</p>
                    </td>
                    <td className={TD_CLASS}>
                      <StatusBadge tono="neutral">{labelRol(c.rol)}</StatusBadge>
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono font-medium tabular-nums text-accent-ink`}>
                      {formatEntero(c.puntosActuales)}
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums text-ink`}>
                      {formatKg(c.totalKg)} kg
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums`}>
                      {formatEntero(c.totalEntregas)}
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums`}>
                      {formatEntero(c.totalVouchers)}
                    </td>
                    <td className={`${TD_CLASS} text-right`}>
                      <button
                        type="button"
                        onClick={() => verDetalle(c.id)}
                        className={BTN_GHOST}
                      >
                        Ver detalle
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          disabled={skip === 0}
          onClick={() => setSkip(Math.max(0, skip - TAKE))}
          className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Anterior
        </button>
        <button
          type="button"
          disabled={clientes.length < TAKE}
          onClick={() => setSkip(skip + TAKE)}
          className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
        >
          Siguiente
          <ChevronRight size={14} strokeWidth={1.5} />
        </button>
      </div>

      {detalle && (
        <section className={`${CARD_CLASS} mt-6 p-6`}>
          <div className="flex items-start justify-between gap-4 border-b border-ink/8 pb-4">
            <div>
              <h2 className="text-lg font-medium text-ink">
                {detalle.nombres} {detalle.apellidos}
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                {detalle.email} · {labelRol(detalle.rol)} ·{' '}
                <span className="font-mono tabular-nums text-ink">
                  {formatKg(detalle.totalKg)} kg
                </span>{' '}
                ·{' '}
                <span className="font-mono tabular-nums text-accent-ink">
                  {formatEntero(detalle.puntosActuales)} pts
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDetalle(null)}
              aria-label="Cerrar detalle"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 hover:bg-subtle hover:text-ink"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>

          <div className="mt-5 grid gap-6 md:grid-cols-3">
            <div>
              <h3 className="text-xs font-medium text-ink-muted">Kilogramos por tipo</h3>
              <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
                {detalle.kgPorTipo.length === 0 && (
                  <li className="text-ink-muted">Sin entregas</li>
                )}
                {detalle.kgPorTipo.map((k) => (
                  <li key={k.tipoResiduo} className="flex justify-between gap-2">
                    <span className="text-ink">{labelResiduo(k.tipoResiduo)}</span>
                    <span className="font-mono text-xs tabular-nums">
                      {formatKg(k.kg)} kg · {formatEntero(k.puntos)} pts
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-medium text-ink-muted">Últimas entregas</h3>
              <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
                {detalle.entregas.length === 0 && (
                  <li className="text-ink-muted">Sin entregas recientes</li>
                )}
                {detalle.entregas.map((e) => (
                  <li key={e.id} className="text-xs leading-5">
                    <span className="font-mono tabular-nums text-ink-muted">
                      {formatFecha(e.fechaCaptura)}
                    </span>{' '}
                    ·{' '}
                    {e.detalles
                      .map((d) => `${labelResiduo(d.tipoResiduo)} ${formatKg(d.pesoKg)} kg`)
                      .join(', ')}{' '}
                    ·{' '}
                    <span className="font-mono font-medium text-accent-ink">
                      +{formatEntero(e.puntosTotales)} pts
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-medium text-ink-muted">Vouchers</h3>
              <ul className="mt-3 space-y-2 text-xs text-ink-secondary">
                {detalle.vouchers.length === 0 && (
                  <li className="text-ink-muted">Sin vouchers emitidos</li>
                )}
                {detalle.vouchers.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-2">
                    <span className="truncate text-ink">{v.oferta?.titulo}</span>
                    <span className="shrink-0 font-mono text-ink-muted">
                      {v.codigoVoucher} · {labelEstadoVoucher(v.estado)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
