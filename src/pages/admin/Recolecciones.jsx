import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { api, mensajeError } from '../../lib/api.js'
import {
  formatFechaHora,
  formatKg,
  formatVolumen,
  labelResiduo,
} from '../../lib/formato.js'
import {
  AlertBanner,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  EmptyState,
  INPUT_CLASS,
  PageHeader,
  SELECT_CLASS,
  StatusBadge,
  TD_CLASS,
  TH_CLASS,
} from '../../components/ui.jsx'

export default function Recolecciones() {
  const [entregas, setEntregas] = useState([])
  const [error, setError] = useState('')
  const [filtros, setFiltros] = useState({
    estado: '',
    tipoResiduo: '',
    desde: '',
    hasta: '',
    search: '',
  })
  const [skip, setSkip] = useState(0)
  const TAKE = 20

  async function cargar(skipActual, f) {
    setError('')
    try {
      const params = { skip: skipActual, take: TAKE, ...f }
      Object.keys(params).forEach((k) => !params[k] && delete params[k])
      const { data } = await api.get('/admin/entregas', { params })
      setEntregas(data)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    const params = { skip, take: TAKE, ...filtros }
    Object.keys(params).forEach((k) => !params[k] && delete params[k])
    api
      .get('/admin/entregas', { params })
      .then(({ data }) => {
        if (!activo) return
        setError('')
        setEntregas(data)
      })
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip])

  function aplicar(e) {
    e.preventDefault()
    setSkip(0)
    cargar(0, filtros)
  }

  return (
    <div>
      <PageHeader
        titulo="Recolecciones"
        descripcion="Registro completo de entregas capturadas en campo"
      />

      <form
        onSubmit={aplicar}
        className={`${CARD_CLASS} mb-6 flex flex-wrap items-center gap-2 p-4`}
      >
        <select
          value={filtros.estado}
          onChange={(e) => setFiltros({ ...filtros, estado: e.target.value })}
          className={SELECT_CLASS}
        >
          <option value="">Todos los estados</option>
          <option value="VALIDA">Completada</option>
          <option value="ANULADA">Anulada</option>
        </select>
        <select
          value={filtros.tipoResiduo}
          onChange={(e) => setFiltros({ ...filtros, tipoResiduo: e.target.value })}
          className={SELECT_CLASS}
        >
          <option value="">Todos los tipos</option>
          <option value="RECICLABLE">Reciclable</option>
          <option value="ORGANICO">Orgánico</option>
        </select>
        <input
          type="date"
          aria-label="Desde"
          value={filtros.desde}
          onChange={(e) => setFiltros({ ...filtros, desde: e.target.value })}
          className={`${INPUT_CLASS} w-auto font-mono text-xs tabular-nums`}
        />
        <input
          type="date"
          aria-label="Hasta"
          value={filtros.hasta}
          onChange={(e) => setFiltros({ ...filtros, hasta: e.target.value })}
          className={`${INPUT_CLASS} w-auto font-mono text-xs tabular-nums`}
        />
        <div className="relative min-w-48 flex-1">
          <Search
            size={15}
            strokeWidth={1.5}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            value={filtros.search}
            onChange={(e) => setFiltros({ ...filtros, search: e.target.value })}
            placeholder="Buscar por ID o nombre"
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>
        <button type="submit" className={BTN_PRIMARY}>
          Filtrar
        </button>
      </form>

      <AlertBanner tipo="error">{error}</AlertBanner>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {entregas.length === 0 ? (
          <EmptyState>Sin entregas que coincidan con estos filtros</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-page/60">
                  <th className={TH_CLASS}>ID</th>
                  <th className={TH_CLASS}>Ruta</th>
                  <th className={TH_CLASS}>Fecha y hora</th>
                  <th className={TH_CLASS}>Tipo</th>
                  <th className={`${TH_CLASS} text-right`}>Peso (kg)</th>
                  <th className={`${TH_CLASS} text-right`}>Volumen (m³)</th>
                  <th className={TH_CLASS}>Estado</th>
                  <th className={TH_CLASS}>Personal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {entregas.map((e) => (
                  <tr
                    key={e.id}
                    className="transition-colors duration-150 hover:bg-page"
                  >
                    <td className={`${TD_CLASS} font-mono text-xs text-ink-muted`}>
                      {e.id.slice(0, 8)}
                    </td>
                    <td className={TD_CLASS}>{e.ruta?.nombre || '—'}</td>
                    <td className={`${TD_CLASS} whitespace-nowrap tabular-nums text-ink`}>
                      {formatFechaHora(e.fechaCaptura)}
                    </td>
                    <td className={TD_CLASS}>
                      {e.detalles.map((d) => labelResiduo(d.tipoResiduo)).join(', ')}
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums text-ink`}>
                      {formatKg(e.detalles.reduce((s, d) => s + Number(d.pesoKg), 0))}
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums`}>
                      {e.volumenM3 != null ? formatVolumen(e.volumenM3) : '—'}
                    </td>
                    <td className={TD_CLASS}>
                      <StatusBadge tono={e.estado === 'VALIDA' ? 'ok' : 'error'}>
                        {e.estado === 'VALIDA' ? 'Completada' : 'Anulada'}
                      </StatusBadge>
                    </td>
                    <td className={`${TD_CLASS} whitespace-nowrap`}>
                      {e.recolector?.nombres} {e.recolector?.apellidos}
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
          disabled={entregas.length < TAKE}
          onClick={() => setSkip(skip + TAKE)}
          className={`${BTN_SECONDARY} h-8 px-3 text-xs`}
        >
          Siguiente
          <ChevronRight size={14} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}
