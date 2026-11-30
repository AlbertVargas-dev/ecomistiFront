import {
  formatEntero,
  formatFechaHora,
  formatKg,
  formatVolumen,
  labelResiduo,
} from '../lib/formato.js'
import { EmptyState, StatusBadge, TD_CLASS, TH_CLASS } from './ui.jsx'

/**
 * Tabla "Recolecciones recientes": entregas del endpoint /admin/entregas.
 */
export default function TablaEntregas({ entregas = [] }) {
  if (entregas.length === 0) {
    return <EmptyState>Sin entregas registradas en este período</EmptyState>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-ink/8 bg-page/60">
            <th className={TH_CLASS}>ID</th>
            <th className={TH_CLASS}>Fecha y hora</th>
            <th className={TH_CLASS}>Ruta</th>
            <th className={TH_CLASS}>Residuo</th>
            <th className={`${TH_CLASS} text-right`}>Peso (kg)</th>
            <th className={`${TH_CLASS} text-right`}>Volumen (m³)</th>
            <th className={`${TH_CLASS} text-right`}>Puntos</th>
            <th className={TH_CLASS}>Estado</th>
            <th className={TH_CLASS}>Personal</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/6">
          {entregas.map((e) => {
            const pesoTotal = e.detalles?.reduce((s, d) => s + Number(d.pesoKg), 0)
            return (
              <tr
                key={e.id}
                className="transition-colors duration-150 hover:bg-page"
              >
                <td className={`${TD_CLASS} font-mono text-xs text-ink-muted`}>
                  {e.id.slice(0, 8)}
                </td>
                <td className={`${TD_CLASS} whitespace-nowrap tabular-nums text-ink`}>
                  {formatFechaHora(e.fechaCaptura)}
                </td>
                <td className={TD_CLASS}>{e.ruta?.nombre || '—'}</td>
                <td className={TD_CLASS}>
                  {e.detalles?.map((d) => labelResiduo(d.tipoResiduo)).join(', ') || '—'}
                </td>
                <td className={`${TD_CLASS} text-right font-mono tabular-nums text-ink`}>
                  {pesoTotal != null ? formatKg(pesoTotal) : '—'}
                </td>
                <td className={`${TD_CLASS} text-right font-mono tabular-nums`}>
                  {e.volumenM3 != null ? formatVolumen(e.volumenM3) : '—'}
                </td>
                <td className={`${TD_CLASS} text-right font-mono font-medium tabular-nums text-accent-ink`}>
                  +{formatEntero(e.puntosTotales)}
                </td>
                <td className={TD_CLASS}>
                  <StatusBadge tono={e.estado === 'VALIDA' ? 'ok' : 'error'}>
                    {e.estado === 'VALIDA' ? 'Completada' : 'Anulada'}
                  </StatusBadge>
                </td>
                <td className={`${TD_CLASS} whitespace-nowrap`}>
                  {e.recolector
                    ? `${e.recolector.nombres} ${e.recolector.apellidos}`
                    : '—'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
