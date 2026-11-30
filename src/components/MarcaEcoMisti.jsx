/**
 * Emblema geométrico plano de EcoMisti: silueta del volcán Misti y línea de retorno.
 * `variante`: 'solido' (fondo verde #15803D) | 'inverso' (trazo blanco sobre fondo verde).
 */
export function MarcaEcoMisti({
  size = 28,
  animado = false,
  variante = 'solido',
  className = '',
}) {
  const trazo = animado ? 'animate-misti-draw' : undefined
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {variante === 'solido' && <rect width="32" height="32" rx="8" fill="#15803D" />}
      <path
        d="M6.5 21.5L13.2 10.6C14.3 8.8 17.7 8.8 18.8 10.6L25.5 21.5"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={trazo}
      />
      <path
        d="M12.6 13.5C14.4 14.7 17.6 14.7 19.4 13.5"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinecap="round"
        className={trazo}
        style={animado ? { animationDelay: '120ms' } : undefined}
      />
      <path
        d="M10.5 21.5H21.5"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
        className={trazo}
        style={animado ? { animationDelay: '200ms' } : undefined}
      />
    </svg>
  )
}
