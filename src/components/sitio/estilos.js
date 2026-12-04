// Clases comunes del sitio público (equivalente a lib/ui.js del panel).
// Un solo sistema para todas las páginas: contenedor, secciones, títulos y
// botones. Colores: tokens de globals.css (marca-*, rojo, cian…).

const enfoque = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-cian'
const boton = `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-body font-medium text-[15px] px-6 h-12 transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.97] ${enfoque}`

export const sitio = {
  // Aprovecha todo el ancho de la pantalla (como el diseño anterior)
  contenedor: 'max-w-[1920px] mx-auto px-5 md:px-10 2xl:px-16',
  seccion: 'py-20 md:py-28',

  // Títulos protagonistas: Plus Jakarta Sans en seminegrita, grande. Un solo
  // azul (marca-700) para todo título; el cian nunca va como color de texto.
  tituloPortada: 'font-titulo font-semibold leading-[1.05] tracking-[-0.03em] text-marca-700 text-[40px] sm:text-[52px] lg:text-[60px] 2xl:text-[76px]',
  tituloSeccion: 'font-titulo font-semibold leading-[1.1] tracking-[-0.025em] text-marca-700 text-[32px] sm:text-[38px] md:text-[44px] 2xl:text-[52px]',
  // Título de las páginas internas (encabezado compacto, sin portada)
  tituloPagina: 'font-titulo font-semibold leading-[1.1] tracking-[-0.03em] text-marca-700 text-[32px] sm:text-[40px] lg:text-[46px] 2xl:text-[56px]',
  // Píldora sobre el título de página (texto que ya existía en cada página)
  antetitulo: 'inline-flex items-center rounded-full border border-marca-200 bg-white/80 px-3.5 py-1.5 font-body text-[11.5px] sm:text-[12px] font-semibold uppercase tracking-[0.08em] text-marca-700',
  // Rótulo pequeño sobre un título de sección ("Nuestra Historia"…)
  rotulo: 'block font-body text-[12.5px] font-semibold uppercase tracking-[0.1em] text-suave mb-3',
  introSeccion: 'font-body font-light text-[17px] md:text-[18px] 2xl:text-[20px] leading-relaxed text-suave',
  // Raya de color sobre los títulos de sección
  raya: 'w-14 h-[4px] rounded-full bg-cian mb-5',

  btnPrimario: `${boton} bg-rojo text-white hover:bg-rojo-oscuro`,
  btnMarca: `${boton} bg-marca-700 text-white hover:bg-marca-800`,
  btnSecundario: `${boton} border-2 border-marca-700 text-marca-700 hover:bg-marca-700 hover:text-white`,
  btnClaro: `${boton} bg-white text-marca-800 hover:bg-marca-50`,
  btnWhatsapp: `${boton} bg-whatsapp text-white hover:bg-whatsapp-oscuro`,

  enfoque,
}
