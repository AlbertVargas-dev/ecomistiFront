import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import { formatFechaHora, labelEstadoIncidencia } from '../../lib/formato.js'
import {
  AlertBanner,
  BTN_PRIMARY,
  CARD_CLASS,
  EmptyState,
  INPUT_CLASS,
  PageHeader,
  StatusBadge,
  TEXTAREA_CLASS,
} from '../../components/ui.jsx'

const TONO_ESTADO = {
  ABIERTA: 'error',
  EN_REVISION: 'aviso',
  RESUELTA: 'ok',
}

export default function ReportarIncidencia() {
  const [form, setForm] = useState({ tipo: '', descripcion: '' })
  const [mis, setMis] = useState([])
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  async function cargar() {
    try {
      const { data } = await api.get('/incidencias/mias')
      setMis(data)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    api
      .get('/incidencias/mias')
      .then(({ data }) => activo && setMis(data))
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [])

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    try {
      await api.post('/incidencias', form)
      setMsg('Incidencia enviada. El equipo municipal revisará tu reporte.')
      setForm({ tipo: '', descripcion: '' })
      cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Reportar incidencia"
        descripcion="Informa problemas en contenedores, horarios o puntos de EcoReciclaje"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={enviar}
          className={`${CARD_CLASS} grid h-fit gap-4 p-6 lg:col-span-5`}
        >
          <h2 className="text-[15px] font-medium text-ink">Nuevo reporte</h2>
          <label className="block text-[13px] font-medium text-ink-secondary">
            Tipo de incidencia
            <input
              value={form.tipo}
              onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              required
              placeholder="Punto saturado"
              className={`${INPUT_CLASS} mt-1.5`}
            />
          </label>
          <label className="block text-[13px] font-medium text-ink-secondary">
            Descripción
            <textarea
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              required
              rows={4}
              placeholder="Contenedor desbordado en la esquina de la plaza"
              className={`${TEXTAREA_CLASS} mt-1.5`}
            />
          </label>
          <div className="pt-1">
            <button type="submit" className={BTN_PRIMARY}>
              Enviar reporte
            </button>
          </div>
        </form>

        <section className={`${CARD_CLASS} overflow-hidden lg:col-span-7`}>
          <div className="border-b border-ink/8 px-6 py-4">
            <h2 className="text-[15px] font-medium text-ink">Mis reportes</h2>
          </div>
          {mis.length === 0 ? (
            <EmptyState>Aún no has enviado reportes</EmptyState>
          ) : (
            <ul className="divide-y divide-ink/6">
              {mis.map((i) => (
                <li key={i.id} className="px-6 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-ink">{i.tipo}</p>
                    <StatusBadge tono={TONO_ESTADO[i.estado] || 'neutral'}>
                      {labelEstadoIncidencia(i.estado)}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-sm text-ink-secondary">{i.descripcion}</p>
                  <p className="mt-2 text-xs tabular-nums text-ink-muted">
                    {formatFechaHora(i.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
