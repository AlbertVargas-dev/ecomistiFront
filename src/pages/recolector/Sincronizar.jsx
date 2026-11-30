import { useState } from 'react'
import { Plus, RefreshCw, Trash2 } from 'lucide-react'
import { api, mensajeError } from '../../lib/api.js'
import {
  esUuidValido,
  generarUuid,
  guardarColaStorage,
  leerCola,
  prepararPayloadEntrega,
} from '../../lib/colaSync.js'
import { formatFechaHora, formatKg, labelResiduo } from '../../lib/formato.js'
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
} from '../../components/ui.jsx'

export default function Sincronizar() {
  const [cola, setCola] = useState(leerCola)
  const [mostrarForm, setMostrarForm] = useState(false)
  const [form, setForm] = useState({
    qrCode: '',
    tipoResiduo: 'RECICLABLE',
    pesoKg: '1',
  })
  const [sincronizando, setSincronizando] = useState(false)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')

  function actualizarCola(nueva) {
    setCola(nueva)
    guardarColaStorage(nueva)
  }

  function agregarCaptura(e) {
    e.preventDefault()
    setError('')
    setMsg('')
    const qrLimpio = form.qrCode.trim()
    const peso = Number(form.pesoKg)
    if (!qrLimpio) {
      setError('Ingresa el código QR del ciudadano')
      return
    }
    if (!esUuidValido(qrLimpio)) {
      setError(
        'El código QR ingresado no es válido. Verifica que corresponda al código completo del ciudadano.',
      )
      return
    }
    if (!Number.isFinite(peso) || peso < 0.1 || peso > 50) {
      setError('El peso debe estar entre 0.1 y 50 kg')
      return
    }
    const captura = {
      idempotencyKey: generarUuid(),
      qrCode: qrLimpio,
      fechaCaptura: new Date().toISOString(),
      detalles: [{ tipoResiduo: form.tipoResiduo, pesoKg: peso }],
    }
    actualizarCola([...cola, captura])
    setForm({ qrCode: '', tipoResiduo: 'RECICLABLE', pesoKg: '1' })
    setMostrarForm(false)
    setMsg('Captura guardada en la cola local. Puedes sincronizar cuando tengas conexión.')
  }

  function eliminarCaptura(key) {
    setError('')
    actualizarCola(cola.filter((c) => c.idempotencyKey !== key))
  }

  async function sincronizar() {
    setError('')
    setMsg('')
    if (cola.length === 0 || sincronizando) return

    const invalidos = cola.filter((c) => !esUuidValido(c.qrCode))
    if (invalidos.length > 0) {
      actualizarCola(
        cola.map((c) =>
          esUuidValido(c.qrCode)
            ? c
            : {
                ...c,
                motivoRechazo: 'El código QR no tiene un formato válido',
              },
        ),
      )
      setError(
        'Hay capturas con un código QR inválido en la cola. Elimínalas para continuar con la sincronización.',
      )
      return
    }

    setSincronizando(true)
    try {
      const { data } = await api.post('/recoleccion/sincronizar-entrega', {
        deviceId: 'web-recolector',
        entregas: cola.map(prepararPayloadEntrega),
      })
      const resultados = Array.isArray(data?.resultados) ? data.resultados : []
      const mapaResultados = new Map(resultados.map((r) => [r.idempotencyKey, r]))

      let aceptadas = 0
      let duplicadas = 0
      let rechazadas = 0
      const restantes = []

      for (const item of cola) {
        const res = mapaResultados.get(item.idempotencyKey)
        if (!res) {
          restantes.push(item)
          continue
        }
        if (res.estado === 'ACEPTADA') {
          aceptadas += 1
        } else if (res.estado === 'DUPLICADA') {
          duplicadas += 1
        } else {
          rechazadas += 1
          restantes.push({
            ...item,
            motivoRechazo: res.motivo || 'Rechazada por el servidor',
          })
        }
      }

      actualizarCola(restantes)

      const partes = []
      if (aceptadas > 0) partes.push(`${aceptadas} aceptadas`)
      if (duplicadas > 0) partes.push(`${duplicadas} ya sincronizadas`)
      if (rechazadas > 0) partes.push(`${rechazadas} rechazadas`)

      if (rechazadas > 0) {
        setError(
          `Sincronización parcial (${partes.join(', ')}). Revisa el motivo en los elementos pendientes o elimínalos.`,
        )
      } else {
        setMsg(
          `Sincronización completada: ${partes.join(', ') || 'cola actualizada'}.`,
        )
      }
    } catch (err) {
      setError(mensajeError(err))
    } finally {
      setSincronizando(false)
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Sincronizar entregas"
        descripcion="Envía las capturas almacenadas sin conexión reutilizando su clave de idempotencia"
        acciones={
          <>
            <button
              type="button"
              onClick={() => {
                setError('')
                setMostrarForm((v) => !v)
              }}
              className={BTN_SECONDARY}
            >
              <Plus size={15} strokeWidth={1.5} className="text-ink-muted" />
              {mostrarForm ? 'Cerrar formulario' : 'Captura manual'}
            </button>
            <button
              type="button"
              onClick={sincronizar}
              disabled={cola.length === 0 || sincronizando}
              className={BTN_PRIMARY}
            >
              <RefreshCw
                size={15}
                strokeWidth={1.5}
                className={sincronizando ? 'animate-spin' : ''}
              />
              {sincronizando ? 'Sincronizando…' : 'Sincronizar ahora'}
            </button>
          </>
        }
      />

      <div className="mb-5">
        <StatusBadge tono={cola.length > 0 ? 'aviso' : 'ok'} vivo={cola.length === 0}>
          {cola.length === 0
            ? 'Cola al día (sin capturas pendientes)'
            : `${cola.length} ${cola.length === 1 ? 'captura pendiente' : 'capturas pendientes'}`}
        </StatusBadge>
      </div>

      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      {mostrarForm && (
        <form
          onSubmit={agregarCaptura}
          className={`${CARD_CLASS} mb-6 grid gap-4 p-6 md:grid-cols-12`}
        >
          <h2 className="text-[15px] font-medium text-ink md:col-span-12">
            Nueva captura offline
          </h2>
          <label className="block text-[13px] font-medium text-ink-secondary md:col-span-6">
            Código QR del ciudadano
            <input
              value={form.qrCode}
              onChange={(e) => setForm({ ...form, qrCode: e.target.value })}
              required
              placeholder="UUID del código QR"
              className={`${INPUT_CLASS} mt-1.5 font-mono text-xs`}
            />
          </label>
          <label className="block text-[13px] font-medium text-ink-secondary md:col-span-3">
            Tipo de residuo
            <select
              value={form.tipoResiduo}
              onChange={(e) => setForm({ ...form, tipoResiduo: e.target.value })}
              className={`${SELECT_CLASS} mt-1.5 w-full`}
            >
              <option value="RECICLABLE">Reciclable</option>
              <option value="ORGANICO">Orgánico</option>
            </select>
          </label>
          <label className="block text-[13px] font-medium text-ink-secondary md:col-span-3">
            Peso (kg)
            <input
              type="number"
              min="0.1"
              max="50"
              step="0.1"
              required
              value={form.pesoKg}
              onChange={(e) => setForm({ ...form, pesoKg: e.target.value })}
              className={`${INPUT_CLASS} mt-1.5 font-mono tabular-nums`}
            />
          </label>
          <div className="flex items-center gap-2 md:col-span-12">
            <button type="submit" className={BTN_PRIMARY}>
              Guardar en cola
            </button>
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className={BTN_SECONDARY}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className={`${CARD_CLASS} overflow-hidden`}>
        {cola.length === 0 ? (
          <EmptyState>No hay entregas pendientes de sincronización</EmptyState>
        ) : (
          <ul className="divide-y divide-ink/6">
            {cola.map((c) => (
              <li
                key={c.idempotencyKey}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-xs text-ink">
                    {c.nombreParcial ? `${c.nombreParcial} · ` : ''}
                    {c.qrCode}
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    <span className="tabular-nums">{formatFechaHora(c.fechaCaptura)}</span>{' '}
                    ·{' '}
                    {c.detalles
                      .map((d) => `${labelResiduo(d.tipoResiduo)} ${formatKg(d.pesoKg)} kg`)
                      .join(', ')}
                  </p>
                  {c.motivoRechazo && (
                    <p className="mt-1.5 text-xs text-[#b91c1c]">
                      Motivo: {c.motivoRechazo}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <StatusBadge tono={c.motivoRechazo ? 'error' : 'aviso'}>
                    {c.motivoRechazo ? 'Rechazada' : 'Pendiente'}
                  </StatusBadge>
                  <button
                    type="button"
                    onClick={() => eliminarCaptura(c.idempotencyKey)}
                    aria-label="Eliminar de la cola"
                    title="Eliminar de la cola"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 hover:bg-negative-soft hover:text-[#b91c1c]"
                  >
                    <Trash2 size={15} strokeWidth={1.5} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
