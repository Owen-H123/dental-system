// Icono de moneda en soles (S/) — reemplaza al DollarSign de lucide
// Acepta la misma interfaz (size, className) para usarse en los mismos slots.
export const SolesIcon = ({ size = 20, className = '' }: { size?: number; className?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
    <text
      x="12"
      y="15.5"
      textAnchor="middle"
      fontSize="8.5"
      fontWeight="700"
      fill="currentColor"
      fontFamily="inherit"
    >
      S/
    </text>
  </svg>
)

export default SolesIcon
