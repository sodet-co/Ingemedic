import { sitio } from './estilos'

// Encabezado de las páginas internas (Nosotros, Portafolio, Contacto, legales).
// Compacto a propósito: sin franja de portada, sobre el mismo fondo de la
// sección que sigue (la portada grande es solo del Inicio). En desktop va
// partido: título a la izquierda, introducción a la derecha, para no dejar
// media pantalla vacía; en celular, apilado. Entrada en cascada en CSS
// (.entrada, globals.css). Sin hooks: sirve también en las páginas legales,
// que son Server Components.
// fondo: 'blanco' | 'fondo' — el de la primera sección de la página.
export default function EncabezadoPagina({ antetitulo, titulo, intro, fondo = 'blanco', children }) {
  return (
    <div className={fondo === 'fondo' ? 'bg-fondo' : 'bg-white'}>
      <div className={`${sitio.contenedor} pt-10 md:pt-14 lg:pt-16`}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-16 gap-y-4 items-end border-b border-linea pb-10 md:pb-12">
          <div>
            {antetitulo && (
              <div className="entrada mb-4">
                <span className={sitio.antetitulo}>{antetitulo}</span>
              </div>
            )}
            <h1 className={`${sitio.tituloPagina} entrada-solida`}>{titulo}</h1>
          </div>
          {(intro || children) && (
            <div className="entrada lg:pb-1" style={{ '--retraso': '0.12s' }}>
              {intro && (
                <p className="text-[17px] sm:text-[18px] 2xl:text-[20px] font-light text-suave leading-relaxed max-w-2xl">
                  {intro}
                </p>
              )}
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
