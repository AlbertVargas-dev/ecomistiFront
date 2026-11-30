import { useCallback, useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { api, exportarReporte, mensajeError } from '../../lib/api.js'
import { guardarCache, leerCache } from '../../lib/cache.js'
import { formatEntero, formatKg } from '../../lib/formato.js'
import GraficoTendencia from '../../components/GraficoTendencia.jsx'
import MapaCalor from '../../components/MapaCalor.jsx'
import TablaEntregas from '../../components/TablaEntregas.jsx'
import {
  AlertBanner,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  PageHeader,
  StatCard,
} from '../../components/ui.jsx'

function fechaLocal(offsetDias = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDias)
  return d.toISOString().slice(0, 10)
}

function textoDelta(delta) {
  if (delta == null) return { texto: 'Sin comparación con período anterior', tono: 'muted' }
  const positivo = delta >= 0
  return {
    texto: `${positivo ? '+' : '-'}${Math.abs(delta)}% vs período anterior`,
    tono: positivo ? 'positive' : 'negative',
  }
}

export default function Dashboard() {
  const [desde, setDesde] = useState(fechaLocal(-6))
  const [hasta, setHasta] = useState(fechaLocal(0))
  const [resumen, setResumen] = useState(null)
  const [serie, setSerie] = useState([])
  const [puntos, setPuntos] = useState([])
  const [entregas, setEntregas] = useState([])
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const obtenerDatos = useCallback(async () => {
    const clave = `panel:${desde}:${hasta}`
    const cacheado = leerCache(clave)
    if (cacheado) return cacheado

    const params = {
      desde: `${desde}T00:00:00.000Z`,
      hasta: `${hasta}T23:59:59.000Z`,
    }
    const [{ data }, { data: tendencia }, { data: mapa }, { data: tabla }] =
      await Promise.all([
        api.get('/admin/dashboard/resumen', { params }),
        api.get('/admin/estadisticas/tendencia', {
          params: { ...params, granularidad: 'dia' },
        }),
        api.get('/admin/estadisticas/mapa-calor'),
        api.get('/admin/entregas', { params: { take: 10 } }),
      ])
    const resultado = { resumen: data, serie: tendencia.serie, mapa, tabla }
    guardarCache(clave, resultado)
    return resultado
  }, [desde, hasta])

  const aplicarResultado = useCallback((r) => {
    setResumen(r.resumen)
    setSerie(r.serie)
    setPuntos(r.mapa)
    setEntregas(r.tabla)
  }, [])

  async function cargar() {
    setCargando(true)
    setError('')
    try {
      aplicarResultado(await obtenerDatos())
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    let activo = true
    obtenerDatos()
      .then((r) => activo && aplicarResultado(r))
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [obtenerDatos, aplicarResultado])

  const dResiduos = textoDelta(resumen?.deltaPct?.residuosKg)
  const dReciclable = textoDelta(resumen?.deltaPct?.reciclableKg)
  const dPuntos = textoDelta(resumen?.deltaPct?.ecoPuntos)

  return (
    <div>
      <PageHeader
        titulo="Resumen general"
        descripcion="Gestión de residuos sólidos municipales en Arequipa"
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
            <button type="submit" disabled={cargando} className={BTN_PRIMARY}>
              {cargando ? 'Cargando…' : 'Aplicar'}
            </button>
          </form>
        }
      />

      <AlertBanner tipo="error">{error}</AlertBanner>

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          etiqueta="Residuos recolectados"
          valor={resumen?.totalKg != null ? formatKg(resumen.totalKg) : '—'}
          unidad="kg"
          detalle={dResiduos.texto}
          tonoDetalle={dResiduos.tono}
        />
        <StatCard
          etiqueta="Material reciclable"
          valor={
            resumen?.materialReciclableKg != null
              ? formatKg(resumen.materialReciclableKg)
              : '—'
          }
          unidad="kg"
          detalle={dReciclable.texto}
          tonoDetalle={dReciclable.tono}
          destacado
        />
        <StatCard
          etiqueta="EcoPuntos emitidos"
          valor={formatEntero(resumen?.totalPuntosEmitidos)}
          unidad="pts"
          detalle={dPuntos.texto}
          tonoDetalle={dPuntos.tono}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <section className={`${CARD_CLASS} p-6 lg:col-span-8`}>
          <div className="mb-4">
            <h2 className="text-[15px] font-medium text-ink">
              Tendencia de recolección
            </h2>
            <p className="text-xs text-ink-muted">
              Kilogramos diarios por categoría y total recolectado
            </p>
          </div>
          <GraficoTendencia serie={serie} />
        </section>

        <section className={`${CARD_CLASS} p-6 lg:col-span-4`}>
          <div className="mb-4">
            <h2 className="text-[15px] font-medium text-ink">
              Zonas de mayor recolección
            </h2>
            <p className="text-xs text-ink-muted">
              Puntos de EcoReciclaje ordenados por volumen
            </p>
          </div>
          <MapaCalor puntos={puntos} />
        </section>
      </div>

      <section className={`${CARD_CLASS} mt-6 overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/8 px-6 py-4">
          <div>
            <h2 className="text-[15px] font-medium text-ink">
              Recolecciones recientes
            </h2>
            <p className="text-xs text-ink-muted">Últimas entregas validadas en el sistema</p>
          </div>
          <div className="flex items-center gap-2">
            {['csv', 'xlsx'].map((formato) => (
              <button
                key={formato}
                type="button"
                onClick={async () => {
                  try {
                    await exportarReporte(formato)
                  } catch (err) {
                    setError(mensajeError(err))
                  }
                }}
                className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
              >
                <Download size={14} strokeWidth={1.5} className="text-ink-muted" />
                Exportar {formato.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <TablaEntregas entregas={entregas} />
      </section>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 font-mono text-xs tabular-nums text-ink-muted">
        <span>Clientes totales: {formatEntero(resumen?.totalClientes)}</span>
        <span>Entregas del período: {formatEntero(resumen?.totalEntregas)}</span>
        <span>Recompensas activas: {formatEntero(resumen?.ofertasActivas)}</span>
      </div>
    </div>
  )
}
