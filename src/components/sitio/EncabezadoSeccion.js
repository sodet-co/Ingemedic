'use client'
import { sitio } from './estilos'
import { Revelar, TituloPalabras } from './Revelar'

// Encabezado de sección: raya, título y (opcional) introducción y acción.
// En desktop va partido — título a la izquierda, introducción y acción a la
// derecha — para aprovechar el ancho; en celular, apilado.
export default function EncabezadoSeccion({ titulo, intro, accion, className = 'mb-12 md:mb-14' }) {
  return (
    <div className={`grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-4 items-end ${className}`}>
      <div>
        <div className={sitio.raya} aria-hidden="true" />
        <TituloPalabras texto={titulo} className={sitio.tituloSeccion} />
      </div>
      {(intro || accion) && (
        <Revelar retraso={0.15} className="flex flex-col sm:flex-row lg:flex-col xl:flex-row sm:items-end lg:items-start xl:items-end gap-5 sm:gap-8 lg:gap-5 xl:gap-8 lg:pb-1">
          {intro && <p className={`${sitio.introSeccion} max-w-2xl flex-1`}>{intro}</p>}
          {accion && <div className="flex-shrink-0">{accion}</div>}
        </Revelar>
      )}
    </div>
  )
}
