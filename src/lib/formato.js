/** Utilidades de formato numérico, fechas y etiquetas legibles para es-PE. */

export function formatEntero(valor) {
  if (valor == null || Number.isNaN(Number(valor))) return '—'
  return Math.round(Number(valor)).toLocaleString('es-PE')
}

export function formatKg(valor) {
  if (valor == null || Number.isNaN(Number(valor))) return '—'
  return Number(valor).toLocaleString('es-PE', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

export function formatVolumen(valor) {
  if (valor == null || Number.isNaN(Number(valor))) return '—'
  return Number(valor).toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatFecha(valor) {
  if (!valor) return '—'
  return new Date(valor).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatFechaHora(valor) {
  if (!valor) return '—'
  return new Date(valor).toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const ETIQUETAS_ROL = {
  ADMIN: 'Administrador',
  CIUDADANO: 'Ciudadano',
  URBANIZACION: 'Urbanización',
  RECOLECTOR: 'Recolector',
  RENTAS: 'Rentas',
}

export function labelRol(rol) {
  return ETIQUETAS_ROL[rol] || rol || ''
}

const ETIQUETAS_RESIDUO = {
  RECICLABLE: 'Reciclable',
  ORGANICO: 'Orgánico',
}

export function labelResiduo(tipo) {
  return ETIQUETAS_RESIDUO[tipo] || tipo || '—'
}

const ETIQUETAS_INCIDENCIA = {
  ABIERTA: 'Abierta',
  EN_REVISION: 'En revisión',
  RESUELTA: 'Resuelta',
}

export function labelEstadoIncidencia(estado) {
  return ETIQUETAS_INCIDENCIA[estado] || estado || '—'
}

const ETIQUETAS_VOUCHER = {
  EMITIDO: 'Disponible',
  PENDIENTE: 'Disponible',
  APLICADO: 'Canjeado',
  VENCIDO: 'Vencido',
  CANCELADO: 'Cancelado',
}

export function labelEstadoVoucher(estado) {
  return ETIQUETAS_VOUCHER[estado] || estado || '—'
}

const ETIQUETAS_MOVIMIENTO = {
  CREDITO: 'Acreditación',
  DEBITO: 'Canje',
  AJUSTE: 'Ajuste',
  ANULACION: 'Anulación',
  ENTREGA: 'Entrega',
  CANJE: 'Canje',
}

export function labelMovimiento(tipo) {
  return ETIQUETAS_MOVIMIENTO[tipo] || tipo || '—'
}
