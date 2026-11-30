import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw, ScanLine } from 'lucide-react'
import { api, mensajeError } from '../../lib/api.js'
import { formatEntero, formatFechaHora, formatKg } from '../../lib/formato.js'
import {
  AlertBanner,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  EmptyState,
  PageHeader,
  StatCard,
  TD_CLASS,
  TH_CLASS,
} from '../../components/ui.jsx'

export default function PanelRecolector() {
  const [entregas, setEntregas] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true
    api
      .get('/recoleccion/mis-entregas')
      .then(({ data }) => {
        if (!activo) return
        setError('')
        setEntregas(Array.isArray(data) ? data : [])
      })
      .catch((err) => {
        if (activo) setError(mensajeError(err))
      })
    return () => {
      activo = false
    }
  }, [])

  const lista = Array.isArray(entregas) ? entregas : []
  const totalKg = lista.reduce(
    (s, e) => s + (e?.detalles || []).reduce((x, d) => x + Number(d?.pesoKg || 0), 0),
    0,
  )
  const totalPuntos = lista.reduce((s, e) => s + Number(e?.puntosTotales || 0), 0)

  return (
    <div>
      <PageHeader
        titulo="Resumen"
        descripcion="Actividad registrada en tus jornadas de recolección"
        acciones={
          <>
            <Link to="/recolector/sincronizar" className={BTN_SECONDARY}>
              <RefreshCw size={15} strokeWidth={1.5} className="text-ink-muted" />
              Sincronizar
            </Link>
            <Link to="/recolector/escanear" className={BTN_PRIMARY}>
              <ScanLine size={15} strokeWidth={1.5} />
              Escanear QR / DNI
            </Link>
          </>
        }
      />

      <AlertBanner tipo="error">{error}</AlertBanner>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          etiqueta="Entregas registradas"
          valor={formatEntero(lista.length)}
        />
        <StatCard
          etiqueta="Kilogramos recolectados"
          valor={formatKg(totalKg)}
          unidad="kg"
          destacado
        />
        <StatCard
          etiqueta="EcoPuntos generados"
          valor={formatEntero(totalPuntos)}
          unidad="pts"
        />
      </div>

      <section className={`${CARD_CLASS} mt-6 overflow-hidden`}>
        <div className="border-b border-ink/8 px-6 py-4">
          <h2 className="text-[15px] font-medium text-ink">Últimas entregas</h2>
        </div>

        {lista.length === 0 && !error ? (
          <EmptyState>
            Aún no registras entregas. Escanea el código QR de un ciudadano para comenzar.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-page/60">
                  <th className={TH_CLASS}>Fecha y hora</th>
                  <th className={TH_CLASS}>Ciudadano</th>
                  <th className={`${TH_CLASS} text-right`}>Peso</th>
                  <th className={`${TH_CLASS} text-right`}>Puntos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {lista.map((e) => (
                  <tr
                    key={e.id}
                    className="transition-colors duration-150 hover:bg-page"
                  >
                    <td className={`${TD_CLASS} whitespace-nowrap tabular-nums text-ink`}>
                      {formatFechaHora(e.fechaCaptura)}
                    </td>
                    <td className={TD_CLASS}>
                      {e.usuario?.nombres} {e.usuario?.apellidos}
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums text-ink`}>
                      {formatKg(
                        (e.detalles || []).reduce(
                          (s, d) => s + Number(d?.pesoKg || 0),
                          0,
                        ),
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
      </section>
    </div>
  )
}
