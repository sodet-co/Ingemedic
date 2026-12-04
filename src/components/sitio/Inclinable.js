'use client'
import { useEffect, useState } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'

// Inclinación leve que sigue al cursor (patrón de la referencia fymebill,
// más contenido: 4° máx.). Solo con mouse: en pantallas táctiles y con
// movimiento reducido el contenido queda quieto.
const RESORTE = { stiffness: 150, damping: 20, mass: 0.6 }

function useConMouse() {
  const [si, setSi] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const actualizar = () => setSi(mq.matches)
    actualizar()
    mq.addEventListener('change', actualizar)
    return () => mq.removeEventListener('change', actualizar)
  }, [])
  return si
}

export default function Inclinable({ children, maximo = 4, className = '' }) {
  const reducir = useReducedMotion()
  const activo = useConMouse() && !reducir
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [maximo, -maximo]), RESORTE)
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-maximo, maximo]), RESORTE)

  if (!activo) return <div className={className}>{children}</div>

  return (
    <motion.div
      className={className}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      onPointerMove={e => {
        const r = e.currentTarget.getBoundingClientRect()
        px.set((e.clientX - r.left) / r.width - 0.5)
        py.set((e.clientY - r.top) / r.height - 0.5)
      }}
      onPointerLeave={() => { px.set(0); py.set(0) }}
    >
      {children}
    </motion.div>
  )
}
