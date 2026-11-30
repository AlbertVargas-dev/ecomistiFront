import { useEffect, useState } from 'react'
import { User } from 'lucide-react'
import { api, mensajeError } from '../../lib/api.js'
import { formatEntero } from '../../lib/formato.js'
import Modal from '../../components/Modal.jsx'
import FormCrud from './FormCrud.jsx'
import {
  AlertBanner,
  BTN_GHOST,
  BTN_PRIMARY,
  CARD_CLASS,
  EmptyState,
  PageHeader,
  SELECT_CLASS,
  StatusBadge,
} from '../../components/ui.jsx'

const CAMPOS = [
  {
    clave: 'nombre',
    label: 'Nombre',
    required: true,
    placeholder: 'Cooperativa Recicladores Arequipa',
  },
  { clave: 'ruc', label: 'RUC (11 dígitos)', placeholder: '20123456789' },
  { clave: 'direccion', label: 'Dirección', placeholder: 'Av. Jesús 123' },
  { clave: 'telefono', label: 'Teléfono', placeholder: '954123456' },
  {
    clave: 'activo',
    label: 'Estado',
    opciones: [
      { value: true, label: 'Activa' },
      { value: false, label: 'Inactiva' },
    ],
  },
]

export default function Cooperativas() {
  const [cooperativas, setCooperativas] = useState([])
  const [recolectores, setRecolectores] = useState([])
  const [miembros, setMiembros] = useState({})
  const [error, setError] = useState('')
  const [errorModal, setErrorModal] = useState('')
  const [msg, setMsg] = useState('')
  const [editando, setEditando] = useState(null)

  async function cargar() {
    try {
      const [{ data: c }, { data: r }] = await Promise.all([
        api.get('/admin/cooperativas'),
        api.get('/admin/recolectores'),
      ])
      setCooperativas(c)
      setRecolectores(r)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  async function asignar(coopId, recolectorId) {
    setError('')
    setMsg('')
    try {
      await api.patch(`/admin/recolectores/${recolectorId}/cooperativa`, {
        cooperativaId: coopId,
      })
      setMsg('Recolector asignado a la cooperativa')
      cargar()
      verMiembros(coopId)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    Promise.all([api.get('/admin/cooperativas'), api.get('/admin/recolectores')])
      .then(([{ data: c }, { data: r }]) => {
        if (!activo) return
        setCooperativas(c)
        setRecolectores(r)
      })
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [])

  async function verMiembros(id) {
    try {
      const { data } = await api.get(`/admin/cooperativas/${id}/miembros`)
      setMiembros((m) => ({ ...m, [id]: data }))
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  async function guardar(form, idEdicion = null) {
    setError('')
    setErrorModal('')
    setMsg('')
    try {
      const payload = {
        nombre: form.nombre,
        ruc: form.ruc || undefined,
        direccion: form.direccion || undefined,
        telefono: form.telefono || undefined,
        activo: form.activo === true || form.activo === 'true',
      }
      if (idEdicion) await api.patch(`/admin/cooperativas/${idEdicion}`, payload)
      else await api.post('/admin/cooperativas', payload)
      setMsg(idEdicion ? 'Cooperativa actualizada' : 'Cooperativa creada')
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

  return (
    <div>
      <PageHeader
        titulo="Cooperativas (Copaff)"
        descripcion="Cooperativas y asociaciones de recicladores vinculadas al programa"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      <FormCrud
        titulo="Nueva cooperativa"
        campos={CAMPOS}
        inicial={{ activo: true }}
        onGuardar={(form) => guardar(form)}
      />

      <Modal
        abierto={!!editando}
        titulo="Editar cooperativa"
        error={errorModal}
        onCerrar={() => {
          setEditando(null)
          setErrorModal('')
        }}
      >
        <FormCrud
          key={editando}
          enModal
          campos={CAMPOS}
          inicial={cooperativas.find((c) => c.id === editando) || {}}
          onGuardar={(form) => guardar(form, editando)}
          onCancelar={() => {
            setEditando(null)
            setErrorModal('')
          }}
        />
      </Modal>

      {cooperativas.length === 0 ? (
        <div className={CARD_CLASS}>
          <EmptyState>No hay cooperativas registradas</EmptyState>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {cooperativas.map((c) => (
            <div key={c.id} className={`${CARD_CLASS} flex flex-col justify-between p-5`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[15px] font-medium text-ink">{c.nombre}</h2>
                  <StatusBadge tono={c.activo ? 'ok' : 'neutral'}>
                    {c.activo ? 'Activa' : 'Inactiva'}
                  </StatusBadge>
                </div>

                <dl className="mt-3 space-y-1 text-xs text-ink-secondary">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">RUC</dt>
                    <dd className="font-mono tabular-nums">{c.ruc || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Dirección</dt>
                    <dd className="truncate text-right">{c.direccion || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Teléfono</dt>
                    <dd className="font-mono tabular-nums">{c.telefono || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Recolectores</dt>
                    <dd className="font-mono tabular-nums text-ink">
                      {formatEntero(c._count?.miembros ?? 0)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-center gap-2 border-t border-ink/6 pt-3">
                  <button
                    type="button"
                    onClick={() => verMiembros(c.id)}
                    className={`${BTN_GHOST} -ml-2.5`}
                  >
                    Ver miembros
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorModal('')
                      setEditando(c.id)
                    }}
                    className={BTN_GHOST}
                  >
                    Editar
                  </button>
                </div>

                {miembros[c.id] && (
                  <ul className="mt-3 space-y-1.5 rounded-xl border border-ink/8 bg-page p-3 text-xs text-ink-secondary">
                    {miembros[c.id].length === 0 && (
                      <li className="text-ink-muted">Sin miembros asignados</li>
                    )}
                    {miembros[c.id].map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-ink">
                          <User size={13} strokeWidth={1.5} className="text-ink-muted" />
                          {m.nombres} {m.apellidos}
                        </span>
                        <span className="font-mono tabular-nums text-ink-muted">
                          {formatEntero(m._count.entregasRegistradas)} entregas
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-4 flex gap-2">
                <select
                  id={`asignar-${c.id}`}
                  aria-label={`Asignar recolector a ${c.nombre}`}
                  className={`${SELECT_CLASS} h-8 flex-1 text-xs`}
                  defaultValue=""
                >
                  <option value="">Asignar recolector…</option>
                  {recolectores
                    .filter((r) => r.cooperativaId !== c.id)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.nombres} {r.apellidos}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const sel = document.getElementById(`asignar-${c.id}`)
                    if (sel?.value) asignar(c.id, sel.value)
                  }}
                  className={`${BTN_PRIMARY} h-8 px-3 text-xs`}
                >
                  Unir
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
