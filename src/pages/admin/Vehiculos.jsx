import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import { formatEntero } from '../../lib/formato.js'
import Modal from '../../components/Modal.jsx'
import FormCrud from './FormCrud.jsx'
import {
  AlertBanner,
  BTN_GHOST,
  CARD_CLASS,
  EmptyState,
  PageHeader,
  StatusBadge,
  TD_CLASS,
  TH_CLASS,
} from '../../components/ui.jsx'

const CAMPOS = [
  { clave: 'placa', label: 'Placa', required: true, placeholder: 'ABC-123' },
  { clave: 'tipo', label: 'Tipo', required: true, placeholder: 'Camión' },
  {
    clave: 'capacidadKg',
    label: 'Capacidad (kg)',
    tipo: 'number',
    required: true,
    placeholder: '500',
  },
  {
    clave: 'activo',
    label: 'Estado',
    opciones: [
      { value: true, label: 'Activo' },
      { value: false, label: 'Inactivo' },
    ],
  },
]

export default function Vehiculos() {
  const [vehiculos, setVehiculos] = useState([])
  const [recolectores, setRecolectores] = useState([])
  const [error, setError] = useState('')
  const [errorModal, setErrorModal] = useState('')
  const [msg, setMsg] = useState('')
  const [editando, setEditando] = useState(null)

  async function cargar() {
    try {
      const [{ data: v }, { data: r }] = await Promise.all([
        api.get('/admin/vehiculos'),
        api.get('/admin/recolectores'),
      ])
      setVehiculos(v)
      setRecolectores(r)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    Promise.all([api.get('/admin/vehiculos'), api.get('/admin/recolectores')])
      .then(([{ data: v }, { data: r }]) => {
        if (!activo) return
        setVehiculos(v)
        setRecolectores(r)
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
        placa: form.placa,
        tipo: form.tipo,
        capacidadKg: Number(form.capacidadKg),
        recolectorId: form.recolectorId || undefined,
        activo: form.activo === true || form.activo === 'true',
      }
      if (idEdicion) await api.patch(`/admin/vehiculos/${idEdicion}`, payload)
      else await api.post('/admin/vehiculos', payload)
      setMsg(idEdicion ? 'Vehículo actualizado' : 'Vehículo registrado')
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

  const campos = [
    ...CAMPOS,
    {
      clave: 'recolectorId',
      label: 'Recolector asignado',
      opciones: [
        { value: '', label: 'Sin asignar' },
        ...recolectores.map((r) => ({
          value: r.id,
          label: `${r.nombres} ${r.apellidos}`,
        })),
      ],
    },
  ]

  return (
    <div>
      <PageHeader
        titulo="Vehículos"
        descripcion="Flota operativa asignada a recolectores"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      <FormCrud
        titulo="Nuevo vehículo"
        campos={campos}
        inicial={{ activo: true }}
        onGuardar={(form) => guardar(form)}
      />

      <Modal
        abierto={!!editando}
        titulo="Editar vehículo"
        error={errorModal}
        onCerrar={() => {
          setEditando(null)
          setErrorModal('')
        }}
      >
        <FormCrud
          key={editando}
          enModal
          campos={campos}
          inicial={vehiculos.find((v) => v.id === editando) || {}}
          onGuardar={(form) => guardar(form, editando)}
          onCancelar={() => {
            setEditando(null)
            setErrorModal('')
          }}
        />
      </Modal>

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {vehiculos.length === 0 ? (
          <EmptyState>No hay vehículos registrados</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-page/60">
                  <th className={TH_CLASS}>Placa</th>
                  <th className={TH_CLASS}>Tipo</th>
                  <th className={`${TH_CLASS} text-right`}>Capacidad (kg)</th>
                  <th className={TH_CLASS}>Recolector</th>
                  <th className={TH_CLASS}>Estado</th>
                  <th className={`${TH_CLASS} text-right`}>Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {vehiculos.map((v) => (
                  <tr
                    key={v.id}
                    className="transition-colors duration-150 hover:bg-page"
                  >
                    <td className={`${TD_CLASS} font-mono font-medium text-ink`}>
                      {v.placa}
                    </td>
                    <td className={TD_CLASS}>{v.tipo}</td>
                    <td className={`${TD_CLASS} text-right font-mono tabular-nums text-ink`}>
                      {formatEntero(v.capacidadKg)}
                    </td>
                    <td className={TD_CLASS}>
                      {v.recolector
                        ? `${v.recolector.nombres} ${v.recolector.apellidos}`
                        : '—'}
                    </td>
                    <td className={TD_CLASS}>
                      <StatusBadge tono={v.activo ? 'ok' : 'neutral'}>
                        {v.activo ? 'Activo' : 'Inactivo'}
                      </StatusBadge>
                    </td>
                    <td className={`${TD_CLASS} text-right`}>
                      <button
                        type="button"
                        onClick={() => {
                          setErrorModal('')
                          setEditando(v.id)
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
