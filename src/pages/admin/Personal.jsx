import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import { formatEntero, formatFechaHora } from '../../lib/formato.js'
import {
  AlertBanner,
  BTN_GHOST,
  BTN_PRIMARY,
  CARD_CLASS,
  EmptyState,
  INPUT_CLASS,
  PageHeader,
  SELECT_CLASS,
  StatusBadge,
  TD_CLASS,
  TH_CLASS,
} from '../../components/ui.jsx'

export default function Personal() {
  const [personal, setPersonal] = useState([])
  const [cooperativas, setCooperativas] = useState([])
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    dni: '',
    nombres: '',
    apellidos: '',
    telefono: '',
    zonaCamion: '',
    pin: '',
  })
  const [pinCreado, setPinCreado] = useState('')

  async function cargar() {
    try {
      const [{ data: rec }, { data: coop }] = await Promise.all([
        api.get('/admin/recolectores'),
        api.get('/admin/cooperativas'),
      ])
      setPersonal(rec)
      setCooperativas(coop)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  async function cambiarEstado(p) {
    setError('')
    try {
      await api.patch(`/admin/recolectores/${p.id}/estado`, { activo: !p.activo })
      cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  async function asignarCooperativa(p, cooperativaId) {
    setError('')
    try {
      await api.patch(`/admin/recolectores/${p.id}/cooperativa`, {
        cooperativaId: cooperativaId || null,
      })
      cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    Promise.all([api.get('/admin/recolectores'), api.get('/admin/cooperativas')])
      .then(([{ data: rec }, { data: coop }]) => {
        if (!activo) return
        setPersonal(rec)
        setCooperativas(coop)
      })
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [])

  async function crear(e) {
    e.preventDefault()
    setError('')
    setPinCreado('')
    try {
      const payload = { ...form }
      if (!payload.pin) delete payload.pin
      const { data } = await api.post('/admin/recolectores', payload)
      setPinCreado(data.pinInicial)
      setForm({ dni: '', nombres: '', apellidos: '', telefono: '', zonaCamion: '', pin: '' })
      cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Personal"
        descripcion="Recolectores habilitados, cooperativa asignada y actividad reciente"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      {pinCreado && (
        <AlertBanner tipo="aviso">
          Recolector creado. PIN inicial (se muestra una sola vez):{' '}
          <span className="ml-1 rounded bg-surface px-2 py-0.5 font-mono text-sm font-medium text-ink">
            {pinCreado}
          </span>
        </AlertBanner>
      )}

      <form
        onSubmit={crear}
        className={`${CARD_CLASS} mb-6 grid gap-4 p-6 md:grid-cols-3`}
      >
        <h2 className="text-[15px] font-medium text-ink md:col-span-3">
          Nuevo recolector
        </h2>
        {[
          ['dni', 'DNI (8 dígitos)', '72882624', true],
          ['nombres', 'Nombres', 'Carlos', false],
          ['apellidos', 'Apellidos', 'Quispe', false],
          ['telefono', 'Teléfono (opcional)', '954123456', true],
          ['zonaCamion', 'Zona o camión (opcional)', 'Camión 03 - Zona Norte', false],
          ['pin', 'PIN 6 dígitos (vacío = autogenerar)', '123456', true],
        ].map(([campo, label, ejemplo, mono]) => (
          <label key={campo} className="block text-[13px] font-medium text-ink-secondary">
            {label}
            <input
              value={form[campo]}
              onChange={(e) => setForm({ ...form, [campo]: e.target.value })}
              placeholder={ejemplo}
              required={['dni', 'nombres', 'apellidos'].includes(campo)}
              className={`${INPUT_CLASS} mt-1.5 ${mono ? 'font-mono tabular-nums' : ''}`}
            />
          </label>
        ))}
        <div className="pt-1 md:col-span-3">
          <button type="submit" className={BTN_PRIMARY}>
            Crear recolector
          </button>
        </div>
      </form>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {personal.length === 0 ? (
          <EmptyState>No hay recolectores registrados</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-page/60">
                  <th className={TH_CLASS}>Nombre</th>
                  <th className={TH_CLASS}>DNI</th>
                  <th className={TH_CLASS}>Zona / camión</th>
                  <th className={TH_CLASS}>Cooperativa</th>
                  <th className={`${TH_CLASS} text-right`}>Entregas</th>
                  <th className={TH_CLASS}>Última entrega</th>
                  <th className={TH_CLASS}>Estado</th>
                  <th className={`${TH_CLASS} text-right`}>Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {personal.map((p) => (
                  <tr
                    key={p.id}
                    className="transition-colors duration-150 hover:bg-page"
                  >
                    <td className={`${TD_CLASS} whitespace-nowrap font-medium text-ink`}>
                      {p.nombres} {p.apellidos}
                    </td>
                    <td className={`${TD_CLASS} font-mono text-xs tabular-nums`}>
                      {p.dni}
                    </td>
                    <td className={TD_CLASS}>{p.zonaCamion || '—'}</td>
                    <td className={TD_CLASS}>
                      <select
                        value={p.cooperativaId ?? ''}
                        onChange={(e) => asignarCooperativa(p, e.target.value)}
                        className={`${SELECT_CLASS} h-8 text-xs`}
                      >
                        <option value="">Sin cooperativa</option>
                        {cooperativas.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums`}>
                      {formatEntero(p.totalEntregas)}
                    </td>
                    <td className={`${TD_CLASS} whitespace-nowrap tabular-nums`}>
                      {p.ultimaEntrega ? formatFechaHora(p.ultimaEntrega) : '—'}
                    </td>
                    <td className={TD_CLASS}>
                      <StatusBadge tono={p.activo ? 'ok' : 'error'}>
                        {p.activo ? 'Activo' : 'Revocado'}
                      </StatusBadge>
                    </td>
                    <td className={`${TD_CLASS} text-right`}>
                      <button
                        type="button"
                        onClick={() => cambiarEstado(p)}
                        className={BTN_GHOST}
                      >
                        {p.activo ? 'Revocar' : 'Reactivar'}
                      </button>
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
