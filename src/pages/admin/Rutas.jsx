import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import { formatEntero } from '../../lib/formato.js'
import Modal from '../../components/Modal.jsx'
import {
  AlertBanner,
  BTN_GHOST,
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

const VACIO = { nombre: '', zona: '', recolectorId: '', estado: 'ACTIVA' }

function FormRuta({
  inicial,
  recolectores,
  textoBoton,
  onGuardar,
  onCancelar,
  enModal = false,
}) {
  const [form, setForm] = useState(inicial)

  async function submit(e) {
    e.preventDefault()
    const ok = await onGuardar(form)
    if (ok && !onCancelar) setForm(inicial)
  }

  return (
    <form
      onSubmit={submit}
      className={
        enModal
          ? 'grid gap-4 md:grid-cols-2'
          : `${CARD_CLASS} mb-6 grid gap-4 p-6 md:grid-cols-2`
      }
    >
      {!enModal && (
        <h2 className="text-[15px] font-medium text-ink md:col-span-2">Nueva ruta</h2>
      )}
      <label className="block text-[13px] font-medium text-ink-secondary">
        Nombre
        <input
          value={form.nombre}
          onChange={(e) => setForm({ ...form, nombre: e.target.value })}
          required
          placeholder="Ruta Sur 1"
          className={`${INPUT_CLASS} mt-1.5`}
        />
      </label>
      <label className="block text-[13px] font-medium text-ink-secondary">
        Zona
        <input
          value={form.zona}
          onChange={(e) => setForm({ ...form, zona: e.target.value })}
          placeholder="Paucarpata"
          className={`${INPUT_CLASS} mt-1.5`}
        />
      </label>
      <label className="block text-[13px] font-medium text-ink-secondary">
        Recolector asignado
        <select
          value={form.recolectorId}
          onChange={(e) => setForm({ ...form, recolectorId: e.target.value })}
          className={`${SELECT_CLASS} mt-1.5 w-full`}
        >
          <option value="">Sin asignar</option>
          {recolectores.map((r) => (
            <option key={r.id} value={r.id}>
              {r.nombres} {r.apellidos}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-[13px] font-medium text-ink-secondary">
        Estado
        <select
          value={form.estado}
          onChange={(e) => setForm({ ...form, estado: e.target.value })}
          className={`${SELECT_CLASS} mt-1.5 w-full`}
        >
          <option value="ACTIVA">Activa</option>
          <option value="SUSPENDIDA">Suspendida</option>
        </select>
      </label>
      <div className="flex items-center gap-2 pt-1 md:col-span-2">
        <button type="submit" className={BTN_PRIMARY}>
          {textoBoton}
        </button>
        {onCancelar && (
          <button type="button" onClick={onCancelar} className={BTN_SECONDARY}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}

export default function Rutas() {
  const [rutas, setRutas] = useState([])
  const [recolectores, setRecolectores] = useState([])
  const [error, setError] = useState('')
  const [errorModal, setErrorModal] = useState('')
  const [msg, setMsg] = useState('')
  const [editando, setEditando] = useState(null)

  async function cargar() {
    try {
      const [{ data: r }, { data: rec }] = await Promise.all([
        api.get('/admin/rutas'),
        api.get('/admin/recolectores'),
      ])
      setRutas(r)
      setRecolectores(rec)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    Promise.all([api.get('/admin/rutas'), api.get('/admin/recolectores')])
      .then(([{ data: r }, { data: rec }]) => {
        if (!activo) return
        setRutas(r)
        setRecolectores(rec)
      })
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [])

  async function guardar(form, idEdicion = null) {
    setError('')
    setErrorModal('')
    setMsg('')
    try {
      const payload = {
        nombre: form.nombre,
        zona: form.zona || undefined,
        recolectorId: form.recolectorId || undefined,
        estado: form.estado,
      }
      if (idEdicion) await api.patch(`/admin/rutas/${idEdicion}`, payload)
      else await api.post('/admin/rutas', payload)
      setMsg(idEdicion ? 'Ruta actualizada' : 'Ruta creada')
      setEditando(null)
      cargar()
      return true
    } catch (err) {
      const m = mensajeError(err)
      if (idEdicion) setErrorModal(m)
      else setError(m)
      return false
    }
  }

  const rutaActual = rutas.find((r) => r.id === editando)

  return (
    <div>
      <PageHeader
        titulo="Rutas"
        descripcion="Recorridos municipales y recolectores asignados"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      <FormRuta
        inicial={VACIO}
        recolectores={recolectores}
        textoBoton="Crear ruta"
        onGuardar={(form) => guardar(form)}
      />

      <Modal
        abierto={!!rutaActual}
        titulo="Editar ruta"
        error={errorModal}
        onCerrar={() => {
          setEditando(null)
          setErrorModal('')
        }}
      >
        {rutaActual && (
          <FormRuta
            key={rutaActual.id}
            enModal
            inicial={{
              nombre: rutaActual.nombre,
              zona: rutaActual.zona ?? '',
              recolectorId: rutaActual.recolectorId ?? '',
              estado: rutaActual.estado,
            }}
            recolectores={recolectores}
            textoBoton="Guardar cambios"
            onGuardar={(form) => guardar(form, rutaActual.id)}
            onCancelar={() => {
              setEditando(null)
              setErrorModal('')
            }}
          />
        )}
      </Modal>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {rutas.length === 0 ? (
          <EmptyState>No hay rutas registradas</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-page/60">
                  <th className={TH_CLASS}>Ruta</th>
                  <th className={TH_CLASS}>Zona</th>
                  <th className={TH_CLASS}>Recolector</th>
                  <th className={`${TH_CLASS} text-right`}>Entregas</th>
                  <th className={TH_CLASS}>Estado</th>
                  <th className={`${TH_CLASS} text-right`}>Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {rutas.map((r) => (
                  <tr
                    key={r.id}
                    className="transition-colors duration-150 hover:bg-page"
                  >
                    <td className={`${TD_CLASS} font-medium text-ink`}>{r.nombre}</td>
                    <td className={TD_CLASS}>{r.zona || '—'}</td>
                    <td className={TD_CLASS}>
                      {r.recolector
                        ? `${r.recolector.nombres} ${r.recolector.apellidos}`
                        : '—'}
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums`}>
                      {formatEntero(r._count?.entregas ?? 0)}
                    </td>
                    <td className={TD_CLASS}>
                      <StatusBadge tono={r.estado === 'ACTIVA' ? 'ok' : 'neutral'}>
                        {r.estado === 'ACTIVA' ? 'Activa' : 'Suspendida'}
                      </StatusBadge>
                    </td>
                    <td className={`${TD_CLASS} text-right`}>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorModal('')
                          setEditando(r.id)
                        }}
                        className={BTN_GHOST}
                      >
                        Editar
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
