import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { api, mensajeError } from '../../lib/api.js'
import {
  formatEntero,
  formatFecha,
  labelEstadoVoucher,
} from '../../lib/formato.js'
import {
  AlertBanner,
  CARD_CLASS,
  EmptyState,
  PageHeader,
  StatusBadge,
} from '../../components/ui.jsx'

function tonoVoucher(estado) {
  if (estado === 'APLICADO') return 'neutral'
  if (estado === 'VENCIDO' || estado === 'CANCELADO') return 'error'
  return 'ok'
}

export default function Vouchers() {
  const [vouchers, setVouchers] = useState([])
  const [error, setError] = useState('')
  const [copiadoId, setCopiadoId] = useState(null)

  useEffect(() => {
    api
      .get('/vouchers/mis-vouchers')
      .then(({ data }) => setVouchers(data))
      .catch((err) => setError(mensajeError(err)))
  }, [])

  async function copiar(v) {
    if (!navigator.clipboard) return
    await navigator.clipboard.writeText(v.codigoVoucher).catch(() => {})
    setCopiadoId(v.id)
    setTimeout(() => setCopiadoId(null), 1800)
  }

  return (
    <div>
      <PageHeader
        titulo="Mis vouchers"
        descripcion="Comprobantes de recompensas canjeadas con tus EcoPuntos"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>

      {vouchers.length === 0 && !error ? (
        <div className={CARD_CLASS}>
          <EmptyState>Aún no tienes vouchers. Canjea una recompensa disponible.</EmptyState>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {vouchers.map((v) => {
            const disponible =
              v.estado !== 'APLICADO' &&
              v.estado !== 'VENCIDO' &&
              v.estado !== 'CANCELADO'
            return (
              <article
                key={v.id}
                className={`${CARD_CLASS} flex flex-col justify-between overflow-hidden`}
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-medium text-ink">
                        {v.oferta?.titulo || 'Recompensa'}
                      </h2>
                      <p className="mt-1 text-xs text-ink-muted">
                        Vence el{' '}
                        <span className="tabular-nums text-ink-secondary">
                          {formatFecha(v.fechaVencimiento)}
                        </span>{' '}
                        ·{' '}
                        <span className="font-mono tabular-nums text-ink-secondary">
                          {formatEntero(v.puntosUsados)} pts
                        </span>
                      </p>
                    </div>
                    <StatusBadge tono={tonoVoucher(v.estado)} vivo={disponible}>
                      {labelEstadoVoucher(v.estado)}
                    </StatusBadge>
                  </div>
                </div>

                {/* Sección inferior estilo boleto con línea punteada */}
                <div className="flex items-center justify-between gap-3 border-t border-dashed border-ink/12 bg-page/70 px-5 py-3.5">
                  <div>
                    <p className="text-[11px] text-ink-muted">Código de canje</p>
                    <p className="mt-0.5 font-mono text-sm font-medium tracking-[0.04em] text-ink">
                      {v.codigoVoucher}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copiar(v)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-ink/10 bg-surface px-3 text-xs font-medium text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink"
                  >
                    {copiadoId === v.id ? (
                      <>
                        <Check size={13} strokeWidth={1.5} className="text-accent-ink" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy size={13} strokeWidth={1.5} />
                        Copiar
                      </>
                    )}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
