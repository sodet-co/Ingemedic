'use client'
import { Fragment } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { AL_ENTRAR, RESORTE, VARIANTES } from './movimiento'

// Aparición al entrar en pantalla. Con movimiento reducido, solo aparece.
export function Revelar({ children, variante = 'arriba', retraso = 0, como = 'div', className, ...resto }) {
  const reducir = useReducedMotion()
  const M = motion[como]
  return (
    <M
      initial="hidden"
      whileInView="visible"
      viewport={AL_ENTRAR}
      variants={reducir ? VARIANTES.aparecer : VARIANTES[variante]}
      transition={{ ...RESORTE, delay: retraso }}
      className={className}
      {...resto}
    >
      {children}
    </M>
  )
}

// Contenedor que hace aparecer a sus <ItemEscalonado> uno tras otro
export function Escalonado({ children, como = 'div', escalon = 0.09, retraso = 0, className, ...resto }) {
  const M = motion[como]
  return (
    <M
      initial="hidden"
      whileInView="visible"
      viewport={AL_ENTRAR}
      variants={{ hidden: {}, visible: { transition: { staggerChildren: escalon, delayChildren: retraso } } }}
      className={className}
      {...resto}
    >
      {children}
    </M>
  )
}

export function ItemEscalonado({ children, como = 'div', variante = 'arriba', className, ...resto }) {
  const reducir = useReducedMotion()
  const M = motion[como]
  const v = reducir ? VARIANTES.aparecer : VARIANTES[variante]
  return (
    <M
      variants={{ hidden: v.hidden, visible: { ...v.visible, transition: RESORTE } }}
      className={className}
      {...resto}
    >
      {children}
    </M>
  )
}

// Título que aparece palabra por palabra. El texto completo va en aria-label
// y las palabras sueltas se ocultan a lectores de pantalla: así se lee (y se
// indexa) una sola vez, no palabra por palabra.
export function TituloPalabras({ texto, como = 'h2', className, retraso = 0 }) {
  const reducir = useReducedMotion()
  const Tag = como
  const palabra = reducir
    ? { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { duration: 0.3 } } }
    : { hidden: { opacity: 0, y: '0.45em' }, visible: { opacity: 1, y: 0, transition: RESORTE } }
  return (
    <Tag className={className} aria-label={texto}>
      <motion.span
        aria-hidden="true"
        className="block"
        initial="hidden"
        whileInView="visible"
        viewport={AL_ENTRAR}
        variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.05, delayChildren: retraso } } }}
      >
        {texto.split(' ').map((p, i, todas) => (
          <Fragment key={i}>
            <motion.span className="inline-block" variants={palabra}>{p}</motion.span>
            {i < todas.length - 1 && ' '}
          </Fragment>
        ))}
      </motion.span>
    </Tag>
  )
}
