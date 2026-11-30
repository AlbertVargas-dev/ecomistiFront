import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import { formatEntero, formatFecha } from '../../lib/formato.js'
import {
  AlertBanner,
  BTN_PRIMARY,
  CARD_CLASS,
  EmptyState,
  PageHeader,
} from '../../components/ui.jsx'

export default function Ofertas() {
  const [ofertas, setOfertas] = useState([])
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  async function cargar() {
    try {
      const { data } = await api.get('/ofertas')
      setOfertas(data)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    api
      .get('/ofertas')
      .then(({ data }) => activo && setOfertas(data))
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [])

  async function canjear(id) {
    setError('')
    setMsg('')
    try {
      const { data } = await api.post(`/ofertas/${id}/canjear`)
      setMsg(
        `Canje registrado. Tu código de voucher es ${data.codigoVoucher} y vence el ${formatFecha(data.fechaVencimiento)}.`,
      )
      cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Recompensas"
        descripcion="Canjea tus EcoPuntos por beneficios vigentes"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      {ofertas.length === 0 && !error ? (
        <div className={CARD_CLASS}>
          <EmptyState>No hay recompensas disponibles en este momento</EmptyState>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ofertas.map((o) => (
            <article
              key={o.id}
              className={`${CARD_CLASS} flex flex-col justify-between p-5`}
            >
              <div>
                <h2 className="text-[15px] font-medium text-ink">{o.titulo}</h2>
                <p className="mt-1.5 text-sm leading-5 text-ink-secondary">
                  {o.descripcion}
                </p>
              </div>
              <div className="mt-5 border-t border-ink/6 pt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-mono text-base font-medium tabular-nums text-accent-ink">
                    {formatEntero(o.costoPuntos)} pts
                  </p>
                  {o.stockDisponible != null && (
                    <span className="font-mono text-xs tabular-nums text-ink-muted">
                      Quedan {formatEntero(o.stockDisponible)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => canjear(o.id)}
                  className={`${BTN_PRIMARY} mt-3 w-full`}
                >
                  Canjear
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
