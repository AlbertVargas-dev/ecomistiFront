import { useCallback, useEffect, useRef, useState } from 'react'
import { Keyboard, Plus, ScanLine, X } from 'lucide-react'
import { api, mensajeError } from '../../lib/api.js'
import {
  agregarEntregaACola,
  esUuidValido,
  generarUuid,
  prepararPayloadEntrega,
} from '../../lib/colaSync.js'
import { formatEntero, labelRol } from '../../lib/formato.js'
import {
  AlertBanner,
  BTN_GHOST,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  INPUT_CLASS,
  PageHeader,
  SELECT_CLASS,
  StatusBadge,
} from '../../components/ui.jsx'

function detenerScannerSeguro(scanner) {
  if (!scanner) return Promise.resolve()
  try {
    if (!scanner.isScanning) return Promise.resolve()
    return Promise.resolve(scanner.stop()).catch(() => {})
  } catch {
    return Promise.resolve()
  }
}

export default function Escanear() {
  const [modo, setModo] = useState('qr')
  const [dni, setDni] = useState('')
  const [qrManual, setQrManual] = useState('')
  const [identificado, setIdentificado] = useState(null)
  const [error, setError] = useState('')
  const [avisoCamara, setAvisoCamara] = useState('')
  const [avisoCola, setAvisoCola] = useState('')
  const [detalles, setDetalles] = useState([
    { tipoResiduo: 'RECICLABLE', pesoKg: '' },
  ])
  const [idempotencyKey, setIdempotencyKey] = useState(generarUuid)
  const [resultado, setResultado] = useState(null)
  const [cargando, setCargando] = useState(false)
  const scannerRef = useRef(null)
  const escaneando = useRef(false)

  const iniciarCaptura = useCallback((usuario) => {
    setIdentificado(usuario)
    setIdempotencyKey(generarUuid())
    setResultado(null)
    setAvisoCola('')
    setError('')
    setDetalles([{ tipoResiduo: 'RECICLABLE', pesoKg: '' }])
  }, [])

  const identificarQr = useCallback(
    async (qrCode) => {
      setError('')
      const limpio = qrCode.trim()
      if (!esUuidValido(limpio)) {
        setError(
          'El código QR ingresado no es válido. Verifica que corresponda al código completo del ciudadano.',
        )
        return
      }
      try {
        const { data } = await api.post('/recoleccion/identificar-qr', { qrCode: limpio })
        iniciarCaptura({ ...data, qrCode: data.qrCode || limpio })
      } catch (err) {
        setError(mensajeError(err))
      }
    },
    [iniciarCaptura],
  )

  useEffect(() => {
    if (modo !== 'qr' || identificado) return
    let cancelado = false
    let scanner = null

    async function iniciar() {
      try {
        const { Html5Qrcode } = await import('html5-qrcode')
        if (cancelado || !document.getElementById('lector-qr')) return
        scanner = new Html5Qrcode('lector-qr')
        scannerRef.current = scanner
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (texto) => {
            if (escaneando.current && !cancelado) {
              escaneando.current = false
              await detenerScannerSeguro(scanner)
              identificarQr(texto.trim())
            }
          },
          () => {},
        )
        if (cancelado) {
          escaneando.current = false
          await detenerScannerSeguro(scanner)
          return
        }
        escaneando.current = true
      } catch {
        escaneando.current = false
        if (!cancelado) {
          setAvisoCamara(
            'No se pudo iniciar la cámara. Pega el código del QR manualmente abajo.',
          )
        }
      }
    }

    iniciar()
    return () => {
      cancelado = true
      escaneando.current = false
      detenerScannerSeguro(scanner)
    }
  }, [modo, identificado, identificarQr])

  async function identificarDni(e) {
    e.preventDefault()
    setError('')
    try {
      const { data } = await api.post('/recoleccion/identificar-dni', { dni: dni.trim() })
      iniciarCaptura(data)
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  function agregarDetalle() {
    if (detalles.length < 20)
      setDetalles([...detalles, { tipoResiduo: 'RECICLABLE', pesoKg: '' }])
  }

  function quitarDetalle(i) {
    setDetalles(detalles.filter((_, idx) => idx !== i))
  }

  function construirEntrega() {
    const pesosInvalidos = detalles.some((d) => {
      const p = Number(d.pesoKg)
      return !Number.isFinite(p) || p < 0.1 || p > 50
    })
    if (pesosInvalidos) {
      setError('Cada residuo debe tener un peso válido entre 0.1 y 50 kg')
      return null
    }
    if (!identificado?.qrCode) {
      setError('El ciudadano identificado no tiene código QR asociado')
      return null
    }
    return {
      idempotencyKey,
      qrCode: identificado.qrCode,
      nombreParcial: identificado.nombreParcial,
      fechaCaptura: new Date().toISOString(),
      detalles: detalles.map((d) => ({
        tipoResiduo: d.tipoResiduo,
        pesoKg: Number(d.pesoKg),
      })),
    }
  }

  function guardarEnColaLocal() {
    setError('')
    setAvisoCola('')
    const entrega = construirEntrega()
    if (!entrega) return
    agregarEntregaACola(entrega)
    setAvisoCola(
      'Entrega guardada en la cola local. Puedes enviarla desde la sección Sincronizar.',
    )
    setIdempotencyKey(generarUuid())
    setDetalles([{ tipoResiduo: 'RECICLABLE', pesoKg: '' }])
  }

  async function sincronizar(e) {
    e.preventDefault()
    setError('')
    setAvisoCola('')
    setResultado(null)
    const entrega = construirEntrega()
    if (!entrega) return
    setCargando(true)
    try {
      const { data } = await api.post('/recoleccion/sincronizar-entrega', {
        deviceId: 'web-recolector',
        entregas: [prepararPayloadEntrega(entrega)],
      })
      const res = data.resultados?.[0]
      setResultado(res)
      if (res?.estado === 'ACEPTADA' || res?.estado === 'DUPLICADA') {
        setIdempotencyKey(generarUuid())
      }
    } catch (err) {
      if (!err?.response) {
        agregarEntregaACola(entrega)
        setAvisoCola(
          'Sin conexión con el servidor. La entrega se guardó en la cola local para enviarla desde Sincronizar.',
        )
        setIdempotencyKey(generarUuid())
      } else {
        setError(mensajeError(err))
      }
    } finally {
      setCargando(false)
    }
  }

  return (
    <div>
      <PageHeader
        titulo="Escanear QR"
        descripcion="Identifica al ciudadano por su código QR o DNI para registrar el pesaje"
      />

      {!identificado && (
        <div className="mb-5 inline-grid grid-cols-2 gap-1 rounded-xl bg-subtle p-1">
          <button
            type="button"
            onClick={() => setModo('qr')}
            className={`inline-flex h-8 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ${
              modo === 'qr'
                ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <ScanLine size={15} strokeWidth={1.5} />
            Escanear QR
          </button>
          <button
            type="button"
            onClick={() => setModo('dni')}
            className={`inline-flex h-8 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ${
              modo === 'dni'
                ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Keyboard size={15} strokeWidth={1.5} />
            Ingresar DNI
          </button>
        </div>
      )}

      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="aviso">{avisoCola}</AlertBanner>

      {modo === 'qr' && !identificado && (
        <div className={`${CARD_CLASS} max-w-md p-6`}>
          <div
            id="lector-qr"
            className="overflow-hidden rounded-xl border border-ink/8 bg-page"
          />
          {avisoCamara && (
            <AlertBanner tipo="aviso" className="mt-4 mb-0">
              {avisoCamara}
            </AlertBanner>
          )}
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (qrManual.trim()) identificarQr(qrManual.trim())
            }}
          >
            <input
              value={qrManual}
              onChange={(e) => setQrManual(e.target.value)}
              placeholder="O pega el código del QR aquí"
              className={`${INPUT_CLASS} flex-1 font-mono text-xs`}
            />
            <button type="submit" className={BTN_PRIMARY}>
              Usar código
            </button>
          </form>
        </div>
      )}

      {modo === 'dni' && !identificado && (
        <form onSubmit={identificarDni} className={`${CARD_CLASS} flex max-w-md gap-2 p-6`}>
          <input
            value={dni}
            onChange={(e) => setDni(e.target.value)}
            placeholder="DNI del ciudadano (8 dígitos)"
            pattern="\d{8}"
            inputMode="numeric"
            required
            className={`${INPUT_CLASS} flex-1 font-mono tabular-nums`}
          />
          <button type="submit" className={BTN_PRIMARY}>
            Buscar
          </button>
        </form>
      )}

      {identificado && (
        <form onSubmit={sincronizar} className={`${CARD_CLASS} max-w-xl p-6`}>
          <div className="flex items-start justify-between gap-3 border-b border-ink/8 pb-4">
            <div>
              <p className="text-lg font-medium text-ink">
                {identificado.nombreParcial}
              </p>
              <div className="mt-1">
                <StatusBadge tono="neutral">
                  {labelRol(identificado.tipoCuenta)}
                </StatusBadge>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setIdentificado(null)
                setResultado(null)
                setAvisoCola('')
                setError('')
                setDetalles([{ tipoResiduo: 'RECICLABLE', pesoKg: '' }])
              }}
              className={BTN_SECONDARY}
            >
              Cambiar ciudadano
            </button>
          </div>

          <h2 className="mt-5 text-[15px] font-medium text-ink">Registrar entrega</h2>
          <div className="mt-3 space-y-2">
            {detalles.map((d, i) => (
              <div key={i} className="flex items-center gap-2">
                <select
                  value={d.tipoResiduo}
                  onChange={(e) =>
                    setDetalles(
                      detalles.map((x, idx) =>
                        idx === i ? { ...x, tipoResiduo: e.target.value } : x,
                      ),
                    )
                  }
                  className={`${SELECT_CLASS} flex-1`}
                >
                  <option value="RECICLABLE">Reciclable</option>
                  <option value="ORGANICO">Orgánico</option>
                </select>
                <input
                  type="number"
                  min="0.1"
                  max="50"
                  step="0.1"
                  required
                  placeholder="kg (0.1–50)"
                  value={d.pesoKg}
                  onChange={(e) =>
                    setDetalles(
                      detalles.map((x, idx) =>
                        idx === i ? { ...x, pesoKg: e.target.value } : x,
                      ),
                    )
                  }
                  className={`${INPUT_CLASS} w-32 font-mono tabular-nums`}
                />
                {detalles.length > 1 && (
                  <button
                    type="button"
                    aria-label="Quitar fila"
                    onClick={() => quitarDetalle(i)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors duration-150 hover:bg-negative-soft hover:text-[#b91c1c]"
                  >
                    <X size={15} strokeWidth={1.5} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={agregarDetalle}
            className={`${BTN_GHOST} mt-3 -ml-2.5`}
          >
            <Plus size={15} strokeWidth={1.5} />
            Agregar residuo (máx. 20)
          </button>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={cargando}
              className={`${BTN_PRIMARY} h-10 flex-1`}
            >
              {cargando ? 'Sincronizando…' : 'Registrar y acreditar puntos'}
            </button>
            <button
              type="button"
              onClick={guardarEnColaLocal}
              disabled={cargando}
              className={`${BTN_SECONDARY} h-10`}
            >
              Guardar offline
            </button>
          </div>

          {resultado && (
            <AlertBanner
              tipo={resultado.estado === 'ACEPTADA' ? 'ok' : 'error'}
              className="mt-4 mb-0"
            >
              {resultado.estado}
              {resultado.motivo ? ` — ${resultado.motivo}` : ''}
              {resultado.puntosOtorgados != null &&
                ` · ${formatEntero(resultado.puntosOtorgados)} puntos acreditados`}
            </AlertBanner>
          )}
        </form>
      )}
    </div>
  )
}
