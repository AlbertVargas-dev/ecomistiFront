import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import GraficoTendencia from '../../components/GraficoTendencia.jsx'
import MapaCalor from '../../components/MapaCalor.jsx'
import {
  AlertBanner,
  BTN_PRIMARY,
  CARD_CLASS,
  INPUT_CLASS,
  PageHeader,
  SELECT_CLASS,
} from '../../components/ui.jsx'

function fechaLocal(offsetDias = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDias)
  return d.toISOString().slice(0, 10)
}

/** Estadísticas a pantalla completa: tendencia + zonas de recolección. */
export default function Estadisticas() {
  const [desde, setDesde] = useState(fechaLocal(-29))
  const [hasta, setHasta] = useState(fechaLocal(0))
  const [granularidad, setGranularidad] = useState('dia')
  const [serie, setSerie] = useState([])
  const [puntos, setPuntos] = useState([])
  const [error, setError] = useState('')

  async function cargar() {
    setError('')
    try {
      const params = {
        desde: `${desde}T00:00:00.000Z`,
        hasta: `${hasta}T23:59:59.000Z`,
        granularidad,
      }
      const [{ data: t }, { data: m }] = await Promise.all([
        api.get('/admin/estadisticas/tendencia', { params }),
        api.get('/admin/estadisticas/mapa-calor'),
      ])
      setSerie(t.serie)
      setPuntos(m)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    const params = {
      desde: `${desde}T00:00:00.000Z`,
      hasta: `${hasta}T23:59:59.000Z`,
      granularidad,
    }
    Promise.all([
      api.get('/admin/estadisticas/tendencia', { params }),
      api.get('/admin/estadisticas/mapa-calor'),
    ])
      .then(([{ data: t }, { data: m }]) => {
        if (!activo) return
        setError('')
        setSerie(t.serie)
        setPuntos(m)
      })
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [granularidad])

  return (
    <div>
      <PageHeader
        titulo="Estadísticas"
        descripcion="Evolución de residuos recolectados y distribución por puntos"
        acciones={
          <form
            className="flex flex-wrap items-center gap-2"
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
            <select
              value={granularidad}
              onChange={(e) => setGranularidad(e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="dia">Por día</option>
              <option value="semana">Por semana</option>
              <option value="mes">Por mes</option>
            </select>
            <button type="submit" className={BTN_PRIMARY}>
              Aplicar
            </button>
          </form>
        }
      />

      <AlertBanner tipo="error">{error}</AlertBanner>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className={`${CARD_CLASS} p-6 lg:col-span-8`}>
          <h2 className="mb-4 text-[15px] font-medium text-ink">
            Tendencia de recolección
          </h2>
          <GraficoTendencia serie={serie} />
        </section>

        <section className={`${CARD_CLASS} p-6 lg:col-span-4`}>
          <h2 className="mb-4 text-[15px] font-medium text-ink">
            Zonas de recolección
          </h2>
          <MapaCalor puntos={puntos} />
        </section>
      </div>
    </div>
  )
}
