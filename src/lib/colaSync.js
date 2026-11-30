/**
 * Utilidades para la cola offline de entregas del recolector (`localStorage`).
 * Garantiza formato válido, UUID seguro en contextos HTTP locales y payload limpio
 * compatible con ValidationPipe({ forbidNonWhitelisted: true }).
 */

export const CLAVE_COLA = 'cola_sync_recolector'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function esUuidValido(valor) {
  return typeof valor === 'string' && UUID_REGEX.test(valor.trim())
}

export function generarUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function leerCola() {
  try {
    const raw = JSON.parse(localStorage.getItem(CLAVE_COLA) || '[]')
    if (!Array.isArray(raw)) return []
    return raw.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.idempotencyKey === 'string' &&
        typeof item.qrCode === 'string' &&
        Array.isArray(item.detalles),
    )
  } catch {
    return []
  }
}

export function guardarColaStorage(lista) {
  localStorage.setItem(CLAVE_COLA, JSON.stringify(lista))
}

export function agregarEntregaACola(entrega) {
  const actual = leerCola()
  const sinDuplicado = actual.filter(
    (c) => c.idempotencyKey !== entrega.idempotencyKey,
  )
  const nueva = [...sinDuplicado, entrega]
  guardarColaStorage(nueva)
  return nueva
}

/** Devuelve únicamente los campos permitidos por el DTO del backend. */
export function prepararPayloadEntrega(item) {
  return {
    idempotencyKey: String(item.idempotencyKey).trim(),
    qrCode: String(item.qrCode).trim(),
    fechaCaptura: item.fechaCaptura,
    detalles: (item.detalles || []).map((d) => ({
      tipoResiduo: d.tipoResiduo,
      pesoKg: Number(d.pesoKg),
    })),
  }
}
