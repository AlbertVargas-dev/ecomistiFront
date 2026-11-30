import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import {
  formatEntero,
  formatFechaHora,
  formatKg,
  labelResiduo,
} from '../../lib/formato.js'
import {
  AlertBanner,
  CARD_CLASS,
  EmptyState,
  PageHeader,
  TD_CLASS,
  TH_CLASS,
} from '../../components/ui.jsx'

export default function Entregas() {
  const [entregas, setEntregas] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/usuarios/me/entregas', { params: { take: 50 } })
      .then(({ data }) => setEntregas(data))
      .catch((err) => setError(mensajeError(err)))
  }, [])

  return (
    <div>
      <PageHeader
        titulo="Mis entregas"
        descripcion="Residuos entregados y EcoPuntos acreditados"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {entregas.length === 0 && !error ? (
          <EmptyState>Aún no tienes entregas registradas</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-page/60">
                  <th className={TH_CLASS}>Fecha y hora</th>
                  <th className={TH_CLASS}>Detalle</th>
                  <th className={`${TH_CLASS} text-right`}>Peso total</th>
                  <th className={`${TH_CLASS} text-right`}>Puntos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {entregas.map((e) => (
                  <tr
                    key={e.id}
                    className="transition-colors duration-150 hover:bg-page"
                  >
                    <td className={`${TD_CLASS} whitespace-nowrap tabular-nums text-ink`}>
                      {formatFechaHora(e.fechaCaptura)}
                    </td>
                    <td className={TD_CLASS}>
                      {e.detalles
                        ?.map((d) => `${labelResiduo(d.tipoResiduo)} ${formatKg(d.pesoKg)} kg`)
                        .join(', ') || '—'}
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums text-ink`}>
                      {formatKg(
                        e.detalles?.reduce((s, d) => s + Number(d.pesoKg), 0) ?? 0,
                      )}{' '}
                      kg
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono font-medium tabular-nums text-accent-ink`}>
                      +{formatEntero(e.puntosTotales)}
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
