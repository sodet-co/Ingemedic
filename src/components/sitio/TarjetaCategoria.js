import { CATEGORIAS } from './categorias'

// Etiqueta tipo píldora encajada en el borde superior de una tarjeta. El
// texto es siempre uno que ya existe (la línea o subtítulo del equipo).
export function Pildora({ categoria, lado = 'izquierda', children }) {
  const c = CATEGORIAS[categoria]
  return (
    <span className={`absolute -top-[13px] z-10 ${lado === 'derecha' ? 'right-4' : 'left-4'} max-w-[calc(100%-2rem)] inline-flex items-center rounded-full border-[1.5px] bg-white px-3 py-[3px] font-body text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.06em] leading-[1.35] ${c.pildora}`}>
      {children}
    </span>
  )
}

// Tarjeta con borde del color de su categoría y, si se pasa, la píldora
export default function TarjetaCategoria({ categoria, etiqueta, lado, className = '', children }) {
  const c = CATEGORIAS[categoria]
  return (
    <div className={`relative h-full rounded-[22px] border-2 bg-white ${c.borde} ${className}`}>
      {etiqueta && <Pildora categoria={categoria} lado={lado}>{etiqueta}</Pildora>}
      {children}
    </div>
  )
}
