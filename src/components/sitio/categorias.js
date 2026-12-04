// Color de apoyo por categoría de equipo o servicio (dirección de arte tomada
// de los bloques por día de la referencia Estéreo Picnic). Todos salen de la
// paleta de CLAUDE.md. Clases completas y fijas: Tailwind solo genera las que
// encuentra escritas tal cual.

export const CATEGORIAS = {
  oxigeno: {
    borde: 'border-cian',
    pildora: 'bg-cian-50 text-cian-tinta border-cian',
    suave: 'bg-cian-50',
    icono: 'bg-cian-50 text-cian-tinta',
    barra: 'bg-cian',
  },
  ventilacion: {
    borde: 'border-marca-700',
    pildora: 'bg-marca-50 text-marca-700 border-marca-700',
    suave: 'bg-marca-50',
    icono: 'bg-marca-50 text-marca-700',
    barra: 'bg-marca-700',
  },
  succion: {
    borde: 'border-verde',
    pildora: 'bg-verde-50 text-verde-tinta border-verde',
    suave: 'bg-verde-50',
    icono: 'bg-verde-50 text-verde-tinta',
    barra: 'bg-verde',
  },
  tecnico: {
    borde: 'border-ambar',
    pildora: 'bg-ambar-50 text-ambar-tinta border-ambar',
    suave: 'bg-ambar-50',
    icono: 'bg-ambar-50 text-ambar-tinta',
    barra: 'bg-ambar',
  },
}
