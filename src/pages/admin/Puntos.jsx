import { useEffect, useState } from 'react'
import { Clock, MapPin } from 'lucide-react'
import { api, mensajeError } from '../../lib/api.js'
import Modal from '../../components/Modal.jsx'
import SelectorMapa from '../../components/SelectorMapa.jsx'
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
} from '../../components/ui.jsx'

const VACIO = {
  nombre: '',
  distrito: '',
  direccion: '',
  latitud: '',
  longitud: '',
  horario: '',
  activo: true,
}

function FormPunto({ inicial, textoBoton, onGuardar, onCancelar, enModal = false }) {
  const [form, setForm] = useState(inicial)
  const [nombreEditadoManual, setNombreEditadoManual] = useState(Boolean(inicial.nombre))

  function alSeleccionarEnMapa({
    latitud,
    longitud,
    distrito,
    direccion,
    sugerenciaNombre,
  }) {
    setForm((prev) => ({
      ...prev,
      latitud,
      longitud,
      ...(distrito ? { distrito } : {}),
      ...(direccion ? { direccion } : {}),
      ...(!nombreEditadoManual && sugerenciaNombre ? { nombre: sugerenciaNombre } : {}),
    }))
  }

  async function submit(e) {
    e.preventDefault()
    const ok = await onGuardar(form)
    if (ok && !onCancelar) {
      setForm(inicial)
      setNombreEditadoManual(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className={
        enModal
          ? 'grid gap-6 lg:grid-cols-2'
          : `${CARD_CLASS} mb-6 grid gap-6 p-6 lg:grid-cols-2`
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {!enModal && (
          <h2 className="text-[15px] font-medium text-ink sm:col-span-2">Nuevo punto</h2>
        )}

        <label className="block text-[13px] font-medium text-ink-secondary">
          Nombre
          <input
            value={form.nombre}
            onChange={(e) => {
              setNombreEditadoManual(e.target.value.trim().length > 0)
              setForm({ ...form, nombre: e.target.value })
            }}
            required
            placeholder="Parque Bolognesi - Paucarpata"
            className={`${INPUT_CLASS} mt-1.5`}
          />
        </label>
        <label className="block text-[13px] font-medium text-ink-secondary">
          Distrito
          <input
            value={form.distrito}
            onChange={(e) => setForm({ ...form, distrito: e.target.value })}
            required
            placeholder="Paucarpata"
            className={`${INPUT_CLASS} mt-1.5`}
          />
        </label>
        <label className="block text-[13px] font-medium text-ink-secondary sm:col-span-2">
          Dirección
          <input
            value={form.direccion}
            onChange={(e) => setForm({ ...form, direccion: e.target.value })}
            required
            placeholder="Av. Jesús 123"
            className={`${INPUT_CLASS} mt-1.5`}
          />
        </label>
        <label className="block text-[13px] font-medium text-ink-secondary">
          Latitud
          <input
            type="number"
            step="any"
            value={form.latitud}
            onChange={(e) => setForm({ ...form, latitud: e.target.value })}
            required
            placeholder="-16.409047"
            className={`${INPUT_CLASS} mt-1.5 font-mono tabular-nums`}
          />
        </label>
        <label className="block text-[13px] font-medium text-ink-secondary">
          Longitud
          <input
            type="number"
            step="any"
            value={form.longitud}
            onChange={(e) => setForm({ ...form, longitud: e.target.value })}
            required
            placeholder="-71.537451"
            className={`${INPUT_CLASS} mt-1.5 font-mono tabular-nums`}
          />
        </label>
        <label className="block text-[13px] font-medium text-ink-secondary">
          Horario
          <input
            value={form.horario}
            onChange={(e) => setForm({ ...form, horario: e.target.value })}
            required
            placeholder="Martes y jueves 08:00 - 11:00"
            className={`${INPUT_CLASS} mt-1.5`}
          />
        </label>
        <label className="block text-[13px] font-medium text-ink-secondary">
          Estado
          <select
            value={String(form.activo)}
            onChange={(e) => setForm({ ...form, activo: e.target.value === 'true' })}
            className={`${SELECT_CLASS} mt-1.5 w-full`}
          >
            <option value="true">Activo</option>
            <option value="false">Inactivo</option>
          </select>
        </label>

        <div className="flex items-center gap-2 pt-1 sm:col-span-2">
          <button type="submit" className={BTN_PRIMARY}>
            {textoBoton}
          </button>
          {onCancelar && (
            <button type="button" onClick={onCancelar} className={BTN_SECONDARY}>
              Cancelar
            </button>
          )}
        </div>
      </div>

      <SelectorMapa
        latitud={form.latitud}
        longitud={form.longitud}
        onSeleccionar={alSeleccionarEnMapa}
      />
    </form>
  )
}

export default function Puntos() {
  const [puntos, setPuntos] = useState([])
  const [error, setError] = useState('')
  const [errorModal, setErrorModal] = useState('')
  const [msg, setMsg] = useState('')
  const [editando, setEditando] = useState(null)

  async function cargar() {
    try {
      const { data } = await api.get('/puntos-encuentro')
      setPuntos(data)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    api
      .get('/puntos-encuentro')
      .then(({ data }) => activo && setPuntos(data))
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
        distrito: form.distrito,
        direccion: form.direccion,
        latitud: Number(form.latitud),
        longitud: Number(form.longitud),
        horario: form.horario,
        activo: form.activo === true || form.activo === 'true',
      }
      if (idEdicion) await api.patch(`/admin/puntos-encuentro/${idEdicion}`, payload)
      else await api.post('/admin/puntos-encuentro', payload)
      setMsg(idEdicion ? 'Punto actualizado' : 'Punto creado')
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

  const puntoActual = puntos.find((p) => p.id === editando)

  return (
    <div>
      <PageHeader
        titulo="Puntos de EcoReciclaje"
        descripcion="Selecciona una ubicación en el mapa para completar distrito y dirección automáticamente"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      <FormPunto
        inicial={VACIO}
        textoBoton="Guardar punto"
        onGuardar={(form) => guardar(form)}
      />

      <Modal
        abierto={!!puntoActual}
        titulo="Editar punto"
        ancho="max-w-4xl"
        error={errorModal}
        onCerrar={() => {
          setEditando(null)
          setErrorModal('')
        }}
      >
        {puntoActual && (
          <FormPunto
            key={puntoActual.id}
            enModal
            inicial={{
              nombre: puntoActual.nombre,
              distrito: puntoActual.distrito,
              direccion: puntoActual.direccion,
              latitud: puntoActual.latitud,
              longitud: puntoActual.longitud,
              horario: puntoActual.horario,
              activo: puntoActual.activo,
            }}
            textoBoton="Guardar cambios"
            onGuardar={(form) => guardar(form, puntoActual.id)}
            onCancelar={() => {
              setEditando(null)
              setErrorModal('')
            }}
          />
        )}
      </Modal>

      {puntos.length === 0 ? (
        <div className={CARD_CLASS}>
          <EmptyState>No hay puntos de EcoReciclaje registrados</EmptyState>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {puntos.map((p) => (
            <div key={p.id} className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[15px] font-medium text-ink">{p.nombre}</h2>
                  <StatusBadge tono={p.activo ? 'ok' : 'neutral'} vivo={p.activo}>
                    {p.activo ? 'Activo' : 'Inactivo'}
                  </StatusBadge>
                </div>
                <p className="mt-1 text-sm text-ink-secondary">
                  {p.distrito} · {p.direccion}
                </p>
                <div className="mt-4 space-y-1.5 text-xs text-ink-muted">
                  <p className="flex items-center gap-2 text-ink-secondary">
                    <Clock size={14} strokeWidth={1.5} className="shrink-0 text-ink-muted" />
                    {p.horario}
                  </p>
                  <p className="flex items-center gap-2 font-mono tabular-nums">
                    <MapPin size={14} strokeWidth={1.5} className="shrink-0 text-ink-muted" />
                    {Number(p.latitud).toFixed(5)}, {Number(p.longitud).toFixed(5)}
                  </p>
                </div>
              </div>
              <div className="mt-4 border-t border-ink/6 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setErrorModal('')
                    setEditando(p.id)
                  }}
                  className={`${BTN_GHOST} -ml-2.5`}
                >
                  Editar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
