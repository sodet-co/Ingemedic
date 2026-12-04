// Valores de movimiento del sitio público. Tomados de la referencia
// (fymebill): curva de salida fuerte y resortes sin rebote. Todo lo animado
// usa transform y opacity.

// Arranca rápido y frena suave
export const CURVA = [0.23, 1, 0.32, 1]

// Para elementos grandes (secciones, tarjetas) y para los pequeños
export const RESORTE = { type: 'spring', bounce: 0, duration: 0.6 }
export const RESORTE_CORTO = { type: 'spring', bounce: 0, duration: 0.4 }

// Se dispara cuando el elemento asoma un 12 % por debajo del borde de la
// pantalla. Con `amount` (fracción del elemento) un bloque más alto que la
// pantalla del celular nunca llegaría a dispararse.
export const AL_ENTRAR = { once: true, margin: '0px 0px -12% 0px' }

export const VARIANTES = {
  arriba: { hidden: { opacity: 0, y: 28 }, visible: { opacity: 1, y: 0 } },
  escala: { hidden: { opacity: 0, scale: 0.95 }, visible: { opacity: 1, scale: 1 } },
  aparecer: { hidden: { opacity: 0 }, visible: { opacity: 1 } },
  izquierda: { hidden: { opacity: 0, x: -28 }, visible: { opacity: 1, x: 0 } },
  derecha: { hidden: { opacity: 0, x: 28 }, visible: { opacity: 1, x: 0 } },
}
