'use client'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { MotionConfig, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { FAQS } from '@/components/landing/faqs'
import { clicWhatsapp } from '@/lib/analitica'
import { sitio } from '@/components/sitio/estilos'
import { CATEGORIAS } from '@/components/sitio/categorias'
import { Revelar, Escalonado, ItemEscalonado, TituloPalabras } from '@/components/sitio/Revelar'
import TarjetaCategoria from '@/components/sitio/TarjetaCategoria'
import EncabezadoSeccion from '@/components/sitio/EncabezadoSeccion'
import Particulas from '@/components/sitio/Particulas'
import Inclinable from '@/components/sitio/Inclinable'
import IconoWhatsapp from '@/components/sitio/IconoWhatsapp'
import {
  Clock, ShieldCheck, Users2, ChevronDown,
} from 'lucide-react'

const IMAGENES_HERO = [
  { src: '/images/planta-tanques-1.jpg', alt: 'Planta de oxígeno medicinal de Ingemedic en Valledupar' },
  { src: '/images/planta-tanques-2.jpg', alt: 'Tanques de almacenamiento de oxígeno medicinal' },
  { src: '/images/ingemedic-concentrador-oxigeno.png', alt: 'Concentrador de oxígeno domiciliario' },
]

const CIFRAS = [
  { valor: '+ 20.000', label: 'Pacientes atendidos' },
  { valor: '+ 13', label: 'Años de experiencia' },
  { valor: '+ 10.000', label: 'Entregas realizadas' },
  { valor: 'Cesar', label: 'Cobertura en todo el departamento' },
]
// Color de apoyo de cada cifra, en orden (ritmo visual, sin significado)
const COLORES_CIFRAS = ['oxigeno', 'ventilacion', 'succion', 'tecnico']

const POR_QUE = [
  {
    icon: Clock,
    categoria: 'tecnico',
    titulo: 'Soporte técnico de lunes a sábado',
    desc: 'Atendemos mantenimientos correctivos en todo el departamento, en nuestro horario de atención.',
  },
  {
    icon: ShieldCheck,
    categoria: 'ventilacion',
    titulo: 'Equipos de alta calidad',
    desc: 'Equipamiento biomédico revisado y sometido a control periódico.',
  },
  {
    icon: Users2,
    categoria: 'oxigeno',
    titulo: 'Personal calificado',
    desc: 'Ingenieros y técnicos biomédicos con entrenamiento específico por equipo.',
  },
]

// categoria: color de la tarjeta (components/sitio/categorias.js)
const EQUIPOS = [
  { nombre: 'Concentrador Respironics', linea: 'Oxigenoterapia domiciliaria', img: '/images/ingemedic-concentrador-oxigeno.png', categoria: 'oxigeno' },
  { nombre: 'Aspirador ADS100', linea: 'Succión de secreciones', img: '/images/ingemedic-aspirador-secreciones.png', categoria: 'succion' },
  { nombre: 'Soporte CPAP / BiPAP', linea: 'Presión positiva no invasiva', img: '/images/ingemedic-cpap.png', categoria: 'ventilacion' },
  { nombre: 'Concentrador portátil', linea: 'Oxigenoterapia compacta', img: '/images/ingemedic-concentrador-portatil.png', categoria: 'oxigeno' },
]

// ── PORTADA ── entrada en cascada (CSS, ver globals.css .entrada) y, al
// bajar, la foto se queda atrás y crece un poco mientras el texto sube.
function Portada() {
  const ref = useRef(null)
  const reducir = useReducedMotion()
  const [indice, setIndice] = useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const yTexto = useTransform(scrollYProgress, [0, 1], reducir ? [0, 0] : [0, -60])
  const yFoto = useTransform(scrollYProgress, [0, 1], reducir ? [0, 0] : [0, 70])
  const escalaFoto = useTransform(scrollYProgress, [0, 1], reducir ? [1, 1] : [1, 1.08])

  useEffect(() => {
    const intervalo = setInterval(() => setIndice(i => (i + 1) % IMAGENES_HERO.length), 4000)
    return () => clearInterval(intervalo)
  }, [])

  return (
    <section ref={ref} className="relative overflow-hidden border-b border-linea bg-[linear-gradient(180deg,#FFFFFF_0%,var(--color-marca-50)_100%)]">
      <Particulas tono="marca" />
      <div className={`${sitio.contenedor} relative grid grid-cols-1 lg:grid-cols-[1.02fr_0.98fr] gap-12 lg:gap-14 items-center pt-12 md:pt-16 lg:pt-20 pb-20 md:pb-28`}>
        <motion.div style={{ y: yTexto }}>
          <h1 className={`${sitio.tituloPortada} entrada-solida`}>
            Equipos biomédicos<br />y oxígeno domiciliario
          </h1>
          <p className="entrada mt-6 text-[17px] sm:text-[19px] 2xl:text-[22px] font-light text-suave leading-relaxed max-w-xl 2xl:max-w-2xl" style={{ '--retraso': '0.12s' }}>
            Servicio técnico calificado y acompañamiento en la recuperación de tus pacientes en todo el Cesar.
          </p>
          <div className="entrada flex flex-col sm:flex-row sm:flex-wrap gap-3 mt-9" style={{ '--retraso': '0.22s' }}>
            <a
              href="https://wa.me/573103861480?text=Hola,%20requiero%20información%20sobre%20el%20catálogo%20de%20productos"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => clicWhatsapp('inicio_hero')}
              className={sitio.btnPrimario}
            >
              <IconoWhatsapp size={18} /> Consultar catálogo
            </a>
            <Link href="/portafolio" className={sitio.btnSecundario}>
              Ver portafolio
            </Link>
          </div>
        </motion.div>

        {/* Capa exterior: desplazamiento con el scroll (motion). Capa interior:
            entrada en CSS. Separadas porque las dos usan transform. */}
        <motion.div style={{ y: yFoto }} className="relative md:max-w-[640px] lg:max-w-none">
          <div className="entrada-foto relative" style={{ '--retraso': '0.1s' }}>
            {/* Marco de color desfasado detrás de la foto */}
            <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 md:translate-x-5 md:translate-y-5 rounded-[28px] border-2 border-cian" />
            <div className="relative aspect-[4/3.4] rounded-[28px] overflow-hidden border border-linea bg-marca-100 shadow-[0_32px_64px_-32px_rgba(27,58,107,0.5)]">
              <motion.div className="absolute inset-0" style={{ scale: escalaFoto }}>
                {IMAGENES_HERO.map((img, i) => (
                  <div
                    key={img.src}
                    className="absolute inset-0"
                    style={{
                      opacity: i === indice ? 1 : 0,
                      transform: i === indice ? 'scale(1)' : 'scale(1.06)',
                      transition: 'opacity 1s ease-in-out, transform 6s cubic-bezier(0.23, 1, 0.32, 1)',
                    }}
                  >
                    {/* La primera es lo primero que se ve (LCP): con prioridad. Las demás, diferidas */}
                    <Image src={img.src} alt={img.alt} fill priority={i === 0} sizes="(min-width: 1024px) 48vw, (min-width: 768px) 640px, 100vw" className="object-cover" />
                  </div>
                ))}
              </motion.div>
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-marca-900/30 via-transparent to-transparent" />
              <Particulas tono="claro" />
              <div aria-hidden="true" className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
                {IMAGENES_HERO.map((img, i) => (
                  <span key={img.src} className={`block h-1.5 w-6 rounded-full bg-white origin-center transition-[transform,opacity] duration-500 ${i === indice ? 'scale-x-100 opacity-100' : 'scale-x-25 opacity-60'}`} />
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

export default function LandingPage() {
  const [faqAbierta, setFaqAbierta] = useState(0)

  return (
    <MotionConfig reducedMotion="user">
      <div className="font-body min-h-screen bg-white text-tinta">
        <Header />

        <Portada />

        {/* ── CIFRAS ── */}
        <section className="bg-white">
          <div className={`${sitio.contenedor} py-16 md:py-24`}>
            <Escalonado className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {CIFRAS.map((c, i) => {
                const cat = CATEGORIAS[COLORES_CIFRAS[i]]
                return (
                  <ItemEscalonado key={c.label}>
                    <div className={`h-full rounded-[22px] border-2 bg-white p-5 md:p-7 ${cat.borde}`}>
                      <span aria-hidden="true" className={`block w-10 h-1.5 rounded-full mb-5 ${cat.barra}`} />
                      <div className="font-titulo font-semibold text-marca-700 text-[28px] min-[400px]:text-[32px] sm:text-[40px] md:text-[46px] 2xl:text-[54px] leading-none tracking-[-0.035em] whitespace-nowrap">{c.valor}</div>
                      <div className="mt-2 text-[14px] md:text-[15px] leading-snug text-suave">{c.label}</div>
                    </div>
                  </ItemEscalonado>
                )
              })}
            </Escalonado>
          </div>
        </section>

        {/* ── POR QUÉ ELEGIRNOS ── */}
        <section className={`bg-fondo ${sitio.seccion}`} id="nosotros">
          <div className={sitio.contenedor}>
            <EncabezadoSeccion
              titulo="Por qué elegir Ingemedic"
              intro="Respaldo técnico para instituciones de salud y pacientes en casa."
            />
            <Escalonado className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-6">
              {POR_QUE.map(p => (
                <ItemEscalonado key={p.titulo}>
                  <TarjetaCategoria categoria={p.categoria} className="p-7 md:p-8 md:flex md:items-start md:gap-6 lg:block transition-transform duration-300 hover:-translate-y-1">
                    <div className={`w-12 h-12 flex-shrink-0 rounded-2xl grid place-items-center mb-6 md:mb-0 lg:mb-6 ${CATEGORIAS[p.categoria].icono}`}>
                      <p.icon size={24} strokeWidth={2} />
                    </div>
                    <div>
                      <h3 className="font-body text-[19px] font-semibold tracking-[-0.01em] text-marca-700 mb-2">{p.titulo}</h3>
                      <p className="text-[15px] leading-relaxed text-suave">{p.desc}</p>
                    </div>
                  </TarjetaCategoria>
                </ItemEscalonado>
              ))}
            </Escalonado>
          </div>
        </section>

        {/* ── EQUIPOS — borde y píldora del color de su categoría ── */}
        <section className="bg-white pt-20 md:pt-28 pb-16 md:pb-20" id="servicios">
          <div className={sitio.contenedor}>
            <div id="equipos">
              <EncabezadoSeccion
                titulo="Equipos disponibles"
                intro="Los que más solicitan nuestros clientes."
                accion={
                  <Link href="/portafolio" className={sitio.btnSecundario}>
                    Ver catálogo completo
                  </Link>
                }
              />
              {/* Celular: tarjetas horizontales (la píldora no cabe en media columna).
                  Desde sm: verticales. */}
              <Escalonado className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-9">
                {EQUIPOS.map(eq => (
                  <ItemEscalonado key={eq.nombre}>
                    <Inclinable className="h-full">
                      <Link href="/portafolio" className={`group block h-full rounded-[22px] ${sitio.enfoque}`}>
                        <TarjetaCategoria
                          categoria={eq.categoria}
                          etiqueta={eq.linea}
                          className="flex sm:flex-col items-center gap-4 sm:gap-0 p-3.5 pt-6 sm:p-[18px] sm:pt-7 transition-shadow duration-300 group-hover:shadow-[0_24px_48px_-28px_rgba(27,58,107,0.5)]"
                        >
                          <div className={`relative w-28 sm:w-full flex-shrink-0 aspect-square rounded-[16px] overflow-hidden ${CATEGORIAS[eq.categoria].suave}`}>
                            {/* alt vacío: el nombre ya está escrito al lado; si no, se lee dos veces */}
                            <Image src={eq.img} alt="" fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 112px" className="object-contain p-3 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.06]" />
                          </div>
                          <div className="sm:mt-4 sm:text-center font-body text-[16px] font-medium text-marca-700">{eq.nombre}</div>
                        </TarjetaCategoria>
                      </Link>
                    </Inclinable>
                  </ItemEscalonado>
                ))}
              </Escalonado>
            </div>
          </div>
        </section>

        {/* ── CTA COTIZACIÓN ── */}
        <div className="bg-white pb-20 md:pb-28" id="contacto">
          <div className={sitio.contenedor}>
            <Revelar variante="escala" className="relative overflow-hidden rounded-[28px] bg-rojo px-7 py-10 md:px-14 md:py-14 flex items-center justify-between gap-8 flex-wrap">
              <Particulas tono="claro" />
              <div className="relative max-w-2xl">
                <h2 className="font-titulo font-semibold text-white text-[28px] md:text-[36px] 2xl:text-[42px] leading-[1.1] tracking-[-0.03em] text-balance">¿Necesitas un equipo o servicio técnico?</h2>
                <p className="mt-3 text-[16px] text-white">Cuéntanos qué necesitas y te respondemos con una cotización.</p>
              </div>
              <Link href="/contacto" className={`${sitio.btnClaro} relative flex-shrink-0`}>
                Solicita tu cotización
              </Link>
            </Revelar>
          </div>
        </div>

        {/* ── FAQ ── */}
        <section className={`bg-fondo ${sitio.seccion}`}>
          <div className={sitio.contenedor}>
            <div className="text-center max-w-2xl mx-auto mb-12 flex flex-col items-center">
              <div className={sitio.raya} aria-hidden="true" />
              <TituloPalabras texto="Preguntas frecuentes" className={sitio.tituloSeccion} />
              <Revelar como="p" retraso={0.15} className={`mt-4 ${sitio.introSeccion}`}>Resolvemos las dudas más comunes sobre nuestros servicios y equipos médicos.</Revelar>
            </div>

            {/* Dos columnas independientes: abrir una pregunta solo empuja las de su columna */}
            <Revelar className="grid md:grid-cols-2 gap-3 md:gap-x-5 items-start">
              {[0, Math.ceil(FAQS.length / 2)].map(inicio => (
                <div key={inicio} className="space-y-3">
                  {FAQS.slice(inicio, inicio ? FAQS.length : Math.ceil(FAQS.length / 2)).map((f, j) => {
                    const i = inicio + j
                    const abierta = faqAbierta === i
                    return (
                      <div key={f.q} className={`rounded-[18px] border-2 bg-white overflow-hidden transition-colors duration-300 ${abierta ? 'border-marca-200' : 'border-transparent'}`}>
                        <button onClick={() => setFaqAbierta(abierta ? -1 : i)} aria-expanded={abierta}
                          className={`w-full flex items-center justify-between gap-4 px-5 md:px-6 py-[18px] text-left rounded-[16px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cian`}>
                          <span className="text-[15px] font-medium text-marca-700">{f.q}</span>
                          <span aria-hidden="true" className={`w-7 h-7 rounded-full grid place-items-center flex-shrink-0 transition-[transform,background-color,color] duration-300 ${abierta ? 'bg-marca-700 text-white rotate-180' : 'bg-marca-50 text-marca-700'}`}>
                            <ChevronDown size={15} />
                          </span>
                        </button>
                        {/* Siempre montada: la altura se anima con grid-rows 0fr → 1fr,
                            que funciona sin conocer el alto de la respuesta. */}
                        <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${abierta ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                          <div className="overflow-hidden">
                            <div className={`px-5 md:px-6 pb-5 text-[14.5px] leading-relaxed text-suave transition-opacity duration-300 ${abierta ? 'opacity-100' : 'opacity-0'}`}>
                              {f.a}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ))}
            </Revelar>
          </div>
        </section>

        <Footer />
      </div>
    </MotionConfig>
  )
}
