import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { api, exportarReporte, mensajeError } from '../../lib/api.js'
import { formatEntero, formatKg, labelResiduo } from '../../lib/formato.js'
import {
  AlertBanner,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  EmptyState,
  INPUT_CLASS,
  PageHeader,
} from '../../components/ui.jsx'

function hoy(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

/** Reportes: agregados con filtros de fecha/zona + exportar CSV/XLSX. */
export default function Reportes() {
  const [desde, setDesde] = useState(hoy(-29))
  const [hasta, setHasta] = useState(hoy(0))
  const [distrito, setDistrito] = useState('')
  const [reporte, setReporte] = useState(null)
  const [error, setError] = useState('')

  async function cargar() {
    setError('')
    try {
      const params = {
        desde: `${desde}T00:00:00.000Z`,
        hasta: `${hasta}T23:59:59.000Z`,
        ...(distrito ? { distrito } : {}),
      }
      const { data } = await api.get('/admin/reportes/residuos', { params })
      setReporte(data)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    const params = {
      desde: `${hoy(-29)}T00:00:00.000Z`,
      hasta: `${hoy(0)}T23:59:59.000Z`,
    }
    api
      .get('/admin/reportes/residuos', { params })
      .then(({ data }) => activo && setReporte(data))
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [])

  async function exportar(formato) {
    setError('')
    try {
      await exportarReporte(formato)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  const maxTipoKg = Math.max(1, ...(reporte?.porTipo?.map((r) => r.kg) || [1]))
  const maxRecPts = Math.max(1, ...(reporte?.topRecolectores?.map((r) => r.puntos) || [1]))

  return (
    <div>
      <PageHeader
        titulo="Reportes"
        descripcion="Agregados de recolección por período y distrito"
        acciones={
          <>
            <button type="button" onClick={() => exportar('csv')} className={BTN_SECONDARY}>
              <Download size={15} strokeWidth={1.5} className="text-ink-muted" />
              Exportar CSV
            </button>
            <button type="button" onClick={() => exportar('xlsx')} className={BTN_PRIMARY}>
              <Download size={15} strokeWidth={1.5} />
              Exportar XLSX
            </button>
          </>
        }
      />

      <form
        className={`${CARD_CLASS} mb-6 flex flex-wrap items-center gap-2 p-4`}
        onSubmit={(e) => {
          e.preventDefault()
          cargar()
        }}
      >
        <input
          type="date"
          aria-label="Fecha inicial"
          value={desde}
          onChange={(e) => setDesde(e.target.value)}
          className={`${INPUT_CLASS} w-auto font-mono text-xs tabular-nums`}
        />
        <span className="text-xs text-ink-muted">a</span>
        <input
          type="date"
          aria-label="Fecha final"
          value={hasta}
          onChange={(e) => setHasta(e.target.value)}
          className={`${INPUT_CLASS} w-auto font-mono text-xs tabular-nums`}
        />
        <input
          value={distrito}
          onChange={(e) => setDistrito(e.target.value)}
          placeholder="Zona o distrito (ej. Paucarpata)"
          className={`${INPUT_CLASS} w-60`}
        />
        <button type="submit" className={BTN_PRIMARY}>
          Aplicar
        </button>
        {reporte && (
          <span className="ml-auto font-mono text-xs tabular-nums text-ink-secondary">
            Total del período:{' '}
            <span className="font-medium text-ink">{formatKg(reporte.totalKg)} kg</span>
          </span>
        )}
      </form>

      <AlertBanner tipo="error">{error}</AlertBanner>

      {reporte && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className={`${CARD_CLASS} p-6`}>
            <h2 className="text-[15px] font-medium text-ink">Kilogramos por tipo</h2>
            {reporte.porTipo.length === 0 ? (
              <EmptyState>Sin recolecciones en el rango seleccionado</EmptyState>
            ) : (
              <ul className="mt-5 space-y-4">
                {reporte.porTipo.map((r, idx) => {
                  const pct = Math.max(4, Math.round((r.kg / maxTipoKg) * 100))
                  return (
                    <li key={r.tipoResiduo}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-ink">
                          {labelResiduo(r.tipoResiduo)}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-ink-secondary">
                          {formatKg(r.kg)} kg · {formatEntero(r.puntos)} pts ·{' '}
                          {formatEntero(r.entregas)} entregas
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                        <div
                          className={`h-full rounded-full ${idx === 0 ? 'bg-accent' : 'bg-ink/30'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className={`${CARD_CLASS} p-6`}>
            <h2 className="text-[15px] font-medium text-ink">Top recolectores</h2>
            {reporte.topRecolectores.length === 0 ? (
              <EmptyState>Sin actividad de recolectores en este rango</EmptyState>
            ) : (
              <ul className="mt-5 space-y-4">
                {reporte.topRecolectores.map((r, idx) => {
                  const pct = Math.max(4, Math.round((r.puntos / maxRecPts) * 100))
                  return (
                    <li key={r.recolectorId}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-ink">{r.nombre}</span>
                        <span className="font-mono text-xs tabular-nums text-ink-secondary">
                          {formatEntero(r.puntos)} pts · {formatEntero(r.entregas)} entregas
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
      )}
    </div>
  )
}
