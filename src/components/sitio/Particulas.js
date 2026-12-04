// Detalle ambiental de las portadas: burbujas que suben despacio (guiño al
// oxígeno) y algunos destellos. Puro CSS (globals.css: .burbuja, .destello);
// posiciones fijas para que el servidor y el navegador pinten lo mismo.
// Decorativo: aria-hidden, sin clics, y apagado con movimiento reducido.

const BURBUJAS = [
  { x: 6, y: 88, t: 10, d: 0, r: 0.5, deriva: 12 },
  { x: 14, y: 72, t: 6, d: 2.4, r: 0.35, deriva: -8 },
  { x: 23, y: 94, t: 12, d: 4.1, r: 0.6, deriva: 16 },
  { x: 37, y: 80, t: 5, d: 1.2, r: 0.4, deriva: -10 },
  { x: 48, y: 96, t: 9, d: 5.6, r: 0.5, deriva: 8 },
  { x: 58, y: 70, t: 7, d: 3.3, r: 0.45, deriva: -14 },
  { x: 67, y: 90, t: 14, d: 0.8, r: 0.55, deriva: 10 },
  { x: 76, y: 78, t: 6, d: 6.2, r: 0.4, deriva: -6 },
  { x: 85, y: 92, t: 10, d: 2.0, r: 0.5, deriva: 14 },
  { x: 93, y: 74, t: 8, d: 4.7, r: 0.35, deriva: -12 },
]

const DESTELLOS = [
  { x: 11, y: 22, t: 4, d: 0.5 },
  { x: 31, y: 12, t: 5, d: 2.1 },
  { x: 54, y: 30, t: 3.6, d: 1.3 },
  { x: 72, y: 16, t: 4.4, d: 3.0 },
  { x: 90, y: 34, t: 5.2, d: 0.2 },
]

// tono: 'claro' sobre fotos (blancas), 'marca' sobre fondo claro (cian)
export default function Particulas({ tono = 'marca', className = '' }) {
  const burbuja = tono === 'claro'
    ? 'border-white/70 bg-white/25'
    : 'border-cian/50 bg-cian/10'
  const destello = tono === 'claro' ? 'bg-white' : 'bg-cian'
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {BURBUJAS.map((b, i) => (
        <span
          key={`b${i}`}
          className={`burbuja absolute rounded-full border ${burbuja}`}
          style={{
            left: `${b.x}%`, top: `${b.y}%`, width: b.t, height: b.t,
            '--burbuja-duracion': `${7 + (i % 4) * 1.5}s`,
            '--burbuja-retraso': `${b.d}s`,
            '--burbuja-opacidad': b.r,
            '--burbuja-deriva': `${b.deriva}px`,
          }}
        />
      ))}
      {DESTELLOS.map((s, i) => (
        <span
          key={`s${i}`}
          className={`destello absolute rounded-full ${destello}`}
          style={{
            left: `${s.x}%`, top: `${s.y}%`, width: s.t, height: s.t,
            boxShadow: tono === 'claro' ? '0 0 10px 2px rgba(255,255,255,0.6)' : '0 0 10px 2px rgba(46,181,212,0.35)',
            '--burbuja-duracion': `${3.5 + (i % 3)}s`,
            '--burbuja-retraso': `${s.d}s`,
          }}
        />
      ))}
    </div>
  )
}
