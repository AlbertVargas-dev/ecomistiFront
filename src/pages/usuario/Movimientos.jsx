import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import {
  formatEntero,
  formatFechaHora,
  labelMovimiento,
} from '../../lib/formato.js'
import {
  AlertBanner,
  CARD_CLASS,
  EmptyState,
  PageHeader,
  TD_CLASS,
  TH_CLASS,
} from '../../components/ui.jsx'

export default function Movimientos() {
  const [movimientos, setMovimientos] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/usuarios/me/movimientos', { params: { take: 50 } })
      .then(({ data }) => setMovimientos(data))
      .catch((err) => setError(mensajeError(err)))
  }, [])

  return (
    <div>
      <PageHeader
        titulo="Movimientos"
        descripcion="Historial completo de acreditaciones y canjes de EcoPuntos"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {movimientos.length === 0 && !error ? (
          <EmptyState>Aún no hay movimientos registrados</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-page/60">
                  <th className={TH_CLASS}>Fecha y hora</th>
                  <th className={TH_CLASS}>Tipo</th>
                  <th className={`${TH_CLASS} text-right`}>Variación</th>
                  <th className={`${TH_CLASS} text-right`}>Saldo posterior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {movimientos.map((m) => (
                  <tr
                    key={m.id}
                    className="transition-colors duration-150 hover:bg-page"
                  >
                    <td className={`${TD_CLASS} whitespace-nowrap tabular-nums text-ink`}>
                      {formatFechaHora(m.createdAt)}
                    </td>
                    <td className={TD_CLASS}>{labelMovimiento(m.tipo)}</td>
                    <td
                      className={`${TD_CLASS} text-right font-mono font-medium tabular-nums ${
                        m.monto >= 0 ? 'text-accent-ink' : 'text-[#b91c1c]'
                      }`}
                    >
                      {m.monto >= 0 ? '+' : ''}
                      {formatEntero(m.monto)}
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums text-ink`}>
                      {formatEntero(m.saldoPosterior)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
