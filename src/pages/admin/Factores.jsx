import { useEffect, useState } from 'react'
import { api, mensajeError } from '../../lib/api.js'
import { formatEntero, formatFecha, labelResiduo } from '../../lib/formato.js'
import FormCrud from './FormCrud.jsx'
import {
  AlertBanner,
  CARD_CLASS,
  EmptyState,
  PageHeader,
  TD_CLASS,
  TH_CLASS,
} from '../../components/ui.jsx'

const CAMPOS = [
  {
    clave: 'tipoResiduo',
    label: 'Tipo de residuo',
    opciones: [
      { value: 'RECICLABLE', label: 'Reciclable' },
      { value: 'ORGANICO', label: 'Orgánico' },
    ],
  },
  { clave: 'factor', label: 'Puntos por kg', tipo: 'number', required: true, placeholder: '10' },
  {
    clave: 'vigenteDesde',
    label: 'Vigente desde (vacío = hoy)',
    placeholder: '2026-11-07T00:00:00.000Z',
  },
]

export default function Factores() {
  const [factores, setFactores] = useState([])
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  async function cargar() {
    try {
      const { data } = await api.get('/admin/factores')
      setFactores(data)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  useEffect(() => {
    let activo = true
    api
      .get('/admin/factores')
      .then(({ data }) => activo && setFactores(data))
      .catch((err) => activo && setError(mensajeError(err)))
    return () => {
      activo = false
    }
  }, [])

  async function guardar(form) {
    setError('')
    setMsg('')
    try {
      await api.post('/admin/factores', {
        tipoResiduo: form.tipoResiduo,
        factor: Number(form.factor),
        vigenteDesde: form.vigenteDesde || undefined,
      })
      setMsg('Factor creado. Los factores no se sobrescriben: se versionan por fecha.')
      cargar()
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Factores de puntos"
        descripcion="Equivalencia de kilogramos a EcoPuntos, versionada por fecha de captura"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      <FormCrud
        titulo="Nuevo factor"
        campos={CAMPOS}
        inicial={{ tipoResiduo: 'RECICLABLE' }}
        onGuardar={guardar}
      />

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {factores.length === 0 ? (
          <EmptyState>No hay factores registrados</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-page/60">
                  <th className={TH_CLASS}>Tipo de residuo</th>
                  <th className={`${TH_CLASS} text-right`}>Puntos por kg</th>
                  <th className={TH_CLASS}>Vigente desde</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {factores.map((f) => (
                  <tr
                    key={f.id}
                    className="transition-colors duration-150 hover:bg-page"
                  >
                    <td className={`${TD_CLASS} font-medium text-ink`}>
                      {labelResiduo(f.tipoResiduo)}
                    </td>
                    <td className={`${TD_CLASS} text-right font-mono font-medium tabular-nums text-accent-ink`}>
                      {formatEntero(Number(f.factor))} pts/kg
                    </td>
                    <td className={`${TD_CLASS} tabular-nums`}>
                      {formatFecha(f.vigenteDesde)}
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
