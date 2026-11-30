import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Check, Copy, Download, RefreshCw } from 'lucide-react'
import { api, mensajeError } from '../../lib/api.js'
import { useAuth } from '../../context/useAuth.js'
import { labelRol } from '../../lib/formato.js'
import { MarcaEcoMisti } from '../../components/MarcaEcoMisti.jsx'
import {
  AlertBanner,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  PageHeader,
} from '../../components/ui.jsx'

/**
 * Credencial digital Mi QR: genera la imagen QR real del UUID del usuario.
 */
export default function MiQr() {
  const { user } = useAuth()
  const [qr, setQr] = useState('')
  const [imagen, setImagen] = useState('')
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [copiado, setCopiado] = useState(false)

  async function generarImagen(codigo) {
    const url = await QRCode.toDataURL(codigo, {
      width: 320,
      margin: 2,
      color: { dark: '#171717', light: '#ffffff' },
    })
    setImagen(url)
  }

  useEffect(() => {
    api
      .get('/usuarios/me')
      .then(({ data }) => {
        setQr(data.qrCode)
        generarImagen(data.qrCode)
      })
      .catch((err) => setError(mensajeError(err)))
  }, [])

  async function regenerar() {
    setError('')
    setMsg('')
    try {
      const { data } = await api.post('/usuarios/me/regenerar-qr')
      setQr(data.qrCode)
      await generarImagen(data.qrCode)
      setMsg('Código regenerado. El QR anterior quedó deshabilitado.')
    } catch (err) {
      setError(mensajeError(err))
    }
  }

  function descargar() {
    const a = document.createElement('a')
    a.href = imagen
    a.download = 'credencial-ecomisti-qr.png'
    a.click()
  }

  async function copiarCodigo() {
    if (!qr || !navigator.clipboard) return
    await navigator.clipboard.writeText(qr).catch(() => {})
    setCopiado(true)
    setTimeout(() => setCopiado(false), 1800)
  }

  return (
    <div>
      <PageHeader
        titulo="Mi QR"
        descripcion="Muestra esta credencial al recolector al entregar tus residuos"
      />
      <AlertBanner tipo="error">{error}</AlertBanner>
      <AlertBanner tipo="ok">{msg}</AlertBanner>

      <div className="max-w-md">
        <div className={`${CARD_CLASS} overflow-hidden`}>
          {/* Cabecera de credencial cívica */}
          <div className="flex items-center justify-between border-b border-ink/8 bg-subtle/60 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <MarcaEcoMisti size={24} />
              <div className="leading-tight">
                <p className="text-sm font-semibold text-ink">Credencial EcoMisti</p>
                <p className="text-xs text-ink-muted">Arequipa, Perú</p>
              </div>
            </div>
            <span className="rounded-md border border-ink/8 bg-surface px-2 py-0.5 text-xs font-medium text-ink-secondary">
              {labelRol(user?.rol) || 'Ciudadano'}
            </span>
          </div>

          <div className="p-6 text-center">
            {user?.nombres && (
              <p className="mb-4 text-sm font-medium text-ink">
                {user.nombres} {user.apellidos || ''}
              </p>
            )}

            <div className="mx-auto inline-flex items-center justify-center rounded-2xl border border-ink/10 bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
              {imagen ? (
                <img
                  src={imagen}
                  alt="Código QR de EcoMisti"
                  className="h-56 w-56 rounded-lg"
                />
              ) : (
                <div className="flex h-56 w-56 items-center justify-center rounded-lg bg-subtle text-sm text-ink-muted">
                  Generando código…
                </div>
              )}
            </div>

            {qr && (
              <div className="mt-5 flex items-center justify-between gap-2 rounded-lg border border-ink/8 bg-page px-3 py-2 text-left">
                <code className="truncate font-mono text-xs text-ink-secondary">{qr}</code>
                <button
                  type="button"
                  onClick={copiarCodigo}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-ink-secondary transition-colors duration-150 hover:bg-subtle hover:text-ink"
                >
                  {copiado ? (
                    <>
                      <Check size={13} strokeWidth={1.5} className="text-accent-ink" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy size={13} strokeWidth={1.5} />
                      Copiar
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={descargar}
                disabled={!imagen}
                className={BTN_SECONDARY}
              >
                <Download size={15} strokeWidth={1.5} className="text-ink-muted" />
                Descargar PNG
              </button>
              <button type="button" onClick={regenerar} className={BTN_PRIMARY}>
                <RefreshCw size={15} strokeWidth={1.5} />
                Regenerar QR
              </button>
            </div>

            <p className="mt-4 text-xs text-ink-muted">
              Al regenerar el código, el QR anterior queda inválido de inmediato.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
