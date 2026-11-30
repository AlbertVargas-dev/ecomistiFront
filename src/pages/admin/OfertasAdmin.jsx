import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import { formatEntero, labelRol } from '../../lib/formato.js'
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
} from '../../components/ui.jsx'

const VACIO = {
  titulo: '',
  descripcion: '',
  costoPuntos: '',
  dirigidoA: 'CIUDADANO',
  stockDisponible: '',
  diasVigenciaVoucher: 90,
}

function FormOferta({ inicial, textoBoton, onGuardar, onCancelar, enModal = false }) {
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
        <h2 className="text-[15px] font-medium text-ink md:col-span-2">
          Nueva recompensa
        </h2>
      )}
      <label className="block text-[13px] font-medium text-ink-secondary">
        Título
        <input
          value={form.titulo}
          onChange={(e) => setForm({ ...form, titulo: e.target.value })}
          required
          className={`${INPUT_CLASS} mt-1.5`}
          placeholder="Vale de mercado"
        />
      </label>
      <label className="block text-[13px] font-medium text-ink-secondary">
        Costo (puntos)
        <input
          type="number"
          min="1"
          required
          value={form.costoPuntos}
          onChange={(e) => setForm({ ...form, costoPuntos: e.target.value })}
          className={`${INPUT_CLASS} mt-1.5 font-mono tabular-nums`}
          placeholder="100"
        />
      </label>
      <label className="block text-[13px] font-medium text-ink-secondary md:col-span-2">
        Descripción
        <input
          value={form.descripcion}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
          required
          className={`${INPUT_CLASS} mt-1.5`}
          placeholder="Vale canjeable en mercados afiliados"
        />
      </label>
      <label className="block text-[13px] font-medium text-ink-secondary">
        Dirigido a
        <select
          value={form.dirigidoA}
          onChange={(e) => setForm({ ...form, dirigidoA: e.target.value })}
          className={`${SELECT_CLASS} mt-1.5 w-full`}
        >
          <option value="CIUDADANO">Solo ciudadanos</option>
          <option value="URBANIZACION">Solo urbanizaciones</option>
        </select>
      </label>
      <label className="block text-[13px] font-medium text-ink-secondary">
        Stock (vacío = ilimitado)
        <input
          type="number"
          min="0"
          value={form.stockDisponible}
          onChange={(e) => setForm({ ...form, stockDisponible: e.target.value })}
          className={`${INPUT_CLASS} mt-1.5 font-mono tabular-nums`}
          placeholder="50"
        />
      </label>
      <label className="block text-[13px] font-medium text-ink-secondary">
        Vigencia del voucher (días)
        <input
          type="number"
          min="1"
          value={form.diasVigenciaVoucher}
          onChange={(e) => setForm({ ...form, diasVigenciaVoucher: e.target.value })}
          className={`${INPUT_CLASS} mt-1.5 font-mono tabular-nums`}
        />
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

export default function OfertasAdmin() {
  const [ofertas, setOfertas] = useState([])
  const [editando, setEditando] = useState(null)
  const [error, setError] = useState('')
  const [errorModal, setErrorModal] = useState('')
  const [msg, setMsg] = useState('')

  async function cargar() {
    try {
      const { data } = await api.get('/admin/ofertas', { params: { take: 50 } })
      setOfertas(data)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    api
      .get('/admin/ofertas', { params: { take: 50 } })
      .then(({ data }) => activo && setOfertas(data))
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
        titulo: form.titulo,
        descripcion: form.descripcion,
        costoPuntos: Number(form.costoPuntos),
        dirigidoA: form.dirigidoA,
        stockDisponible:
          form.stockDisponible !== '' && form.stockDisponible != null
            ? Number(form.stockDisponible)
            : null,
        diasVigenciaVoucher: Number(form.diasVigenciaVoucher),
      }
      if (idEdicion) {
        await api.patch(`/admin/ofertas/${idEdicion}`, payload)
        setMsg('Recompensa actualizada')
      } else {
        await api.post('/admin/ofertas', payload)
        setMsg('Recompensa creada. Solo será visible para el público elegido.')
      }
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

  const ofertaActual = ofertas.find((o) => o.id === editando)

  return (
    <div>
      <PageHeader
        titulo="Recompensas"
        descripcion="Crea beneficios canjeables por EcoPuntos y define a qué perfil se muestran"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      <FormOferta
        inicial={VACIO}
        textoBoton="Crear recompensa"
        onGuardar={(form) => guardar(form)}
      />

      <Modal
        abierto={!!ofertaActual}
        titulo="Editar recompensa"
        error={errorModal}
        onCerrar={() => {
          setEditando(null)
          setErrorModal('')
        }}
      >
        {ofertaActual && (
          <FormOferta
            key={ofertaActual.id}
            enModal
            inicial={{
              titulo: ofertaActual.titulo,
              descripcion: ofertaActual.descripcion,
              costoPuntos: ofertaActual.costoPuntos,
              dirigidoA: ofertaActual.dirigidoA,
              stockDisponible: ofertaActual.stockDisponible ?? '',
              diasVigenciaVoucher: ofertaActual.diasVigenciaVoucher,
            }}
            textoBoton="Guardar cambios"
            onGuardar={(form) => guardar(form, ofertaActual.id)}
            onCancelar={() => {
              setEditando(null)
              setErrorModal('')
            }}
          />
        )}
      </Modal>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {ofertas.length === 0 ? (
          <EmptyState>No hay recompensas registradas</EmptyState>
        ) : (
          <ul className="divide-y divide-ink/6">
            {ofertas.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 transition-colors duration-150 hover:bg-page"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium text-ink">{o.titulo}</p>
                    <StatusBadge tono={o.activo ? 'ok' : 'neutral'}>
                      {o.activo ? 'Activa' : 'Inactiva'}
                    </StatusBadge>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    <span className="font-mono font-medium tabular-nums text-accent-ink">
                      {formatEntero(o.costoPuntos)} pts
                    </span>{' '}
                    · {labelRol(o.dirigidoA)}
                    {o.stockDisponible != null
                      ? ` · Stock ${formatEntero(o.stockDisponible)}`
                      : ' · Stock ilimitado'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setErrorModal('')
                    setEditando(o.id)
                  }}
                  className={BTN_GHOST}
                >
                  Editar
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-4 text-xs text-ink-muted">
        Para desactivar o retirar una recompensa, edítala desde la API o crea una nueva
        versión.
      </p>
    </div>
  )
}
