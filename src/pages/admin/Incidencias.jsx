import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import { formatFechaHora, labelEstadoIncidencia } from '../../lib/formato.js'
import {
  AlertBanner,
  CARD_CLASS,
  EmptyState,
  PageHeader,
  SELECT_CLASS,
  StatusBadge,
} from '../../components/ui.jsx'

const ESTADOS = ['ABIERTA', 'EN_REVISION', 'RESUELTA']

const TONO_ESTADO = {
  ABIERTA: 'error',
  EN_REVISION: 'aviso',
  RESUELTA: 'ok',
}

export default function Incidencias() {
  const [incidencias, setIncidencias] = useState([])
  const [error, setError] = useState('')

  async function cargar() {
    try {
      const { data } = await api.get('/admin/incidencias', { params: { take: 50 } })
      setIncidencias(data)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    api
      .get('/admin/incidencias', { params: { take: 50 } })
      .then(({ data }) => activo && setIncidencias(data))
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [])

  async function cambiarEstado(id, estado) {
    try {
      await api.patch(`/admin/incidencias/${id}/estado`, { estado })
      cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Incidencias"
        descripcion="Reportes enviados por ciudadanos y recolectores"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {incidencias.length === 0 && !error ? (
          <EmptyState>Sin incidencias reportadas</EmptyState>
        ) : (
          <ul className="divide-y divide-ink/6">
            {incidencias.map((i) => (
              <li
                key={i.id}
                className="flex flex-wrap items-start justify-between gap-4 px-6 py-4 transition-colors duration-150 hover:bg-page"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-ink">{i.tipo}</p>
                    <StatusBadge tono={TONO_ESTADO[i.estado] || 'neutral'}>
                      {labelEstadoIncidencia(i.estado)}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-sm text-ink-secondary">{i.descripcion}</p>
                  <p className="mt-2 text-xs text-ink-muted">
                    {i.usuario?.nombres} {i.usuario?.apellidos} ·{' '}
                    <span className="tabular-nums">{formatFechaHora(i.createdAt)}</span>
                  </p>
                </div>
                <select
                  aria-label="Cambiar estado de incidencia"
                  value={i.estado}
                  onChange={(e) => cambiarEstado(i.id, e.target.value)}
                  className={`${SELECT_CLASS} h-8 text-xs`}
                >
                  {ESTADOS.map((e) => (
                    <option key={e} value={e}>
                      {labelEstadoIncidencia(e)}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
