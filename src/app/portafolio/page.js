'use client'
import { MotionConfig } from 'motion/react'
import { Check } from 'lucide-react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { clicWhatsapp } from '@/lib/analitica'
import { sitio } from '@/components/sitio/estilos'
import { CATEGORIAS } from '@/components/sitio/categorias'
import { Escalonado, ItemEscalonado } from '@/components/sitio/Revelar'
import EncabezadoPagina from '@/components/sitio/EncabezadoPagina'
import TarjetaCategoria from '@/components/sitio/TarjetaCategoria'
import EncabezadoSeccion from '@/components/sitio/EncabezadoSeccion'
import IconoWhatsapp from '@/components/sitio/IconoWhatsapp'

// 4 Tarjetas de Equipos Biomédicos del Portafolio
// categoria: color de la tarjeta (components/sitio/categorias.js)
const PORTAFOLIO_CARDS = [
  {
    categoria: 'oxigeno',
    subtitulo: 'ALQUILER Y VENTA DOMICILIARIA',
    titulo: 'Concentrador de Oxígeno Respironics',
    desc: 'Concentrador de oxígeno de alto rendimiento (5L a 10L/min) diseñado para oxigenoterapia domiciliaria continua.',
    img: '/images/ingemedic-concentrador-oxigeno.png',
    caracteristicas: [
      'Capacitación al paciente y cuidador',
      'Mantenimiento preventivo incluido',
      'Operación silenciosa y eficiente',
    ],
  },
  {
    categoria: 'succion',
    subtitulo: 'SUCCIÓN MÉDICA DE ALTA EFICIENCIA',
    titulo: 'Aspirador de Secreciones ADS100',
    desc: 'Dispositivo de succión de grado médico de alta eficiencia diseñado para la remoción segura de fluidos en adultos y niños.',
    img: '/images/ingemedic-aspirador-secreciones.png',
    caracteristicas: [
      'Fácil operación e higiene',
      'Regulación de presión precisa',
      'Soporte técnico y repuestos a domicilio',
    ],
  },
  {
    categoria: 'ventilacion',
    subtitulo: 'VENTILACIÓN Y CUIDADO DEL SUEÑO',
    titulo: 'Soporte Ventilatorio CPAP / BiPAP',
    desc: 'Dispositivos de presión positiva no invasiva para el tratamiento de apneas del sueño e insuficiencia respiratoria.',
    img: '/images/ingemedic-cpap.png',
    caracteristicas: [
      'Ajuste personalizado de mascarilla',
      'Monitoreo de adherencia y presión',
      'Acompañamiento clínico continuo',
    ],
  },
  {
    categoria: 'oxigeno',
    subtitulo: 'AUTONOMÍA Y MOVILIDAD COMPACTA',
    titulo: 'Concentrador de Oxígeno Portátil O2',
    desc: 'Oxigenoterapia domiciliaria compacta, ligera y recargable para mantener la autonomía de movimiento del paciente.',
    img: '/images/ingemedic-concentrador-portatil.png',
    caracteristicas: [
      'Batería de larga duración recargable',
      'Diseño ultra compacto para transporte',
      'Flujo de oxígeno continuo e impulsado',
    ],
  },
]

export default function PortafolioPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="font-body min-h-screen bg-white text-tinta">
        <Header />

        <EncabezadoPagina
          fondo="fondo"
          antetitulo="PORTAFOLIO DE EQUIPOS BIOMÉDICOS"
          titulo="Nuestro portafolio de equipos"
          intro="Explora nuestra gama de concentradores de oxígeno, aspiradores de secreciones y soporte ventilatorio domiciliario."
        />

        {/* ── REJILLA DE TARJETAS DE PORTAFOLIO ── */}
        <section className="bg-fondo pt-14 md:pt-20 pb-20 md:pb-28">
          <div className={sitio.contenedor}>
            <EncabezadoSeccion
              titulo="Detalle del Portafolio"
              intro="Equipos biomédicos garantizados con entrega e instalación en tu domicilio"
            />

            <Escalonado className="grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-10">
              {PORTAFOLIO_CARDS.map(item => {
                const cat = CATEGORIAS[item.categoria]
                return (
                  <ItemEscalonado key={item.titulo}>
                    <TarjetaCategoria
                      categoria={item.categoria}
                      etiqueta={item.subtitulo}
                      className="group p-5 pt-7 sm:p-7 sm:pt-9 flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-6 sm:gap-7"
                    >
                      <div className={`relative flex-shrink-0 w-full sm:w-[42%] lg:w-full xl:w-[42%] aspect-[4/3] sm:aspect-square lg:aspect-[16/10] xl:aspect-square rounded-[18px] overflow-hidden flex items-center justify-center p-5 ${cat.suave}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.img}
                          alt={item.titulo}
                          className="max-h-full max-w-full object-contain drop-shadow-md transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.05]"
                        />
                      </div>

                      <div className="flex-1 flex flex-col min-w-0">
                        <h3 className="font-body text-[21px] md:text-[23px] font-semibold tracking-[-0.02em] text-marca-700 leading-snug mb-2">
                          {item.titulo}
                        </h3>
                        <p className="text-[15px] leading-relaxed text-suave mb-5">
                          {item.desc}
                        </p>

                        <ul className="space-y-2.5 mb-6 border-t border-linea pt-5">
                          {item.caracteristicas.map(car => (
                            <li key={car} className="flex items-start gap-3 text-[15px] text-tinta">
                              <span aria-hidden="true" className={`mt-0.5 w-5 h-5 rounded-full grid place-items-center flex-shrink-0 ${cat.icono}`}>
                                <Check size={12} strokeWidth={3} />
                              </span>
                              <span>{car}</span>
                            </li>
                          ))}
                        </ul>

                        <a
                          href={`https://wa.me/573103861480?text=Hola,%20requiero%20información%20sobre%20${encodeURIComponent(item.titulo)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => clicWhatsapp('portafolio_equipo', item.titulo)}
                          className={`${sitio.btnWhatsapp} w-full sm:w-auto sm:self-start mt-auto`}
                        >
                          <IconoWhatsapp size={18} />
                          <span>Consultar disponibilidad</span>
                        </a>
                      </div>
                    </TarjetaCategoria>
                  </ItemEscalonado>
                )
              })}

              {/* Consultar más equipos — mismo estilo de las tarjetas, a lo ancho */}
              <ItemEscalonado className="lg:col-span-2">
                <TarjetaCategoria categoria="tecnico" etiqueta="¿No encuentras el equipo?" className="p-5 pt-8 sm:p-8 sm:pt-10 flex flex-col md:flex-row md:items-center gap-5 md:gap-8">
                  <div className="flex-1">
                    <h3 className="font-body text-[21px] md:text-[23px] font-semibold tracking-[-0.02em] text-marca-700 leading-snug mb-2">
                      Consulta por más equipos
                    </h3>
                    <p className="text-[15px] md:text-[16px] leading-relaxed text-suave max-w-3xl">
                      Manejamos más equipos biomédicos para hospitalización domiciliaria. Cuéntanos qué necesitas y te confirmamos disponibilidad.
                    </p>
                  </div>
                  <a
                    href="https://wa.me/573103861480?text=Hola,%20quiero%20consultar%20por%20otros%20equipos%20biomédicos"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => clicWhatsapp('portafolio_asesoria')}
                    className={`${sitio.btnWhatsapp} w-full md:w-auto flex-shrink-0`}
                  >
                    <IconoWhatsapp size={18} />
                    <span>Consultar más equipos</span>
                  </a>
                </TarjetaCategoria>
              </ItemEscalonado>
            </Escalonado>
          </div>
        </section>

        <Footer />
      </div>
    </MotionConfig>
  )
}
