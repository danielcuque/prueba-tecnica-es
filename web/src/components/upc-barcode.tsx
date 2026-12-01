import { hasValidUpcCheckDigit } from "@/lib/product-schema"

/** Patrones L (lado izquierdo) de UPC-A; los R son su complemento. */
const L_CODES = [
  "0001101",
  "0011001",
  "0010011",
  "0111101",
  "0100011",
  "0110001",
  "0101111",
  "0111011",
  "0110111",
  "0001011",
]

const QUIET = 9 // módulos de zona silenciosa a cada lado

const invert = (bits: string) => [...bits].map((b) => (b === "1" ? "0" : "1")).join("")

/** 95 módulos: guarda 101 + 6 L + guarda 01010 + 6 R + guarda 101. */
export function encodeUpcA(value: string): string {
  const digits = [...value].map(Number)
  const left = digits.slice(0, 6).map((d) => L_CODES[d]).join("")
  const right = digits.slice(6).map((d) => invert(L_CODES[d])).join("")
  return `101${left}01010${right}101`
}

/** Índices de módulos que pertenecen a las guardas (se dibujan más largas). */
function isGuard(i: number): boolean {
  return i < 3 || (i >= 45 && i < 50) || i >= 92
}

/**
 * Código de barras UPC-A real (SVG) generado a partir de los 12 dígitos.
 * No renderiza nada si el valor no es un UPC-A válido.
 */
export function UpcBarcode({
  value,
  className,
  height = 60,
  showDigits = true,
}: {
  value: string
  className?: string
  height?: number
  showDigits?: boolean
}) {
  if (!/^\d{12}$/.test(value) || !hasValidUpcCheckDigit(value)) return null

  const bits = encodeUpcA(value)
  const barHeight = height
  const guardHeight = height + (showDigits ? 6 : 0)
  const textY = barHeight + 9
  const totalWidth = QUIET * 2 + bits.length
  const totalHeight = showDigits ? barHeight + 12 : barHeight

  // Combina módulos negros consecutivos (del mismo tipo) en un solo rectángulo.
  const rects: Array<{ x: number; w: number; guard: boolean }> = []
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== "1") continue
    const guard = isGuard(i)
    const last = rects[rects.length - 1]
    if (last && last.x + last.w === QUIET + i && last.guard === guard) last.w++
    else rects.push({ x: QUIET + i, w: 1, guard })
  }

  const digitStyle = { fontFamily: "var(--font-mono), ui-monospace, monospace", fontSize: 8 }

  return (
    <svg
      viewBox={`0 0 ${totalWidth} ${totalHeight}`}
      role="img"
      aria-label={`Código de barras UPC-A ${value}`}
      className={className}
      shapeRendering="crispEdges"
    >
      {rects.map((r) => (
        <rect
          key={r.x}
          x={r.x}
          y={0}
          width={r.w}
          height={r.guard && showDigits ? guardHeight : barHeight}
          fill="currentColor"
        />
      ))}
      {showDigits && (
        <g fill="currentColor" style={digitStyle}>
          <text x={QUIET - 2} y={textY + 2} textAnchor="end">
            {value[0]}
          </text>
          {/* dígitos 2-6: módulos 10-44 (el primero se imprime fuera de las barras) */}
          <text x={QUIET + 27.5} y={textY} textAnchor="middle" textLength={30} lengthAdjust="spacing">
            {value.slice(1, 6)}
          </text>
          {/* dígitos 7-11: módulos 50-84 (el último se imprime fuera de las barras) */}
          <text x={QUIET + 67.5} y={textY} textAnchor="middle" textLength={30} lengthAdjust="spacing">
            {value.slice(6, 11)}
          </text>
          <text x={QUIET + 95 + 2} y={textY + 2} textAnchor="start">
            {value[11]}
          </text>
        </g>
      )}
    </svg>
  )
}
