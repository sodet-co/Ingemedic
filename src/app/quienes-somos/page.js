'use client'
import { useRef } from 'react'
import { MotionConfig, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { sitio } from '@/components/sitio/estilos'
import { CATEGORIAS } from '@/components/sitio/categorias'
import { Revelar, Escalonado, ItemEscalonado, TituloPalabras } from '@/components/sitio/Revelar'
import EncabezadoPagina from '@/components/sitio/EncabezadoPagina'
import TarjetaCategoria from '@/components/sitio/TarjetaCategoria'
import EncabezadoSeccion from '@/components/sitio/EncabezadoSeccion'
import {
  Target, Eye, ShieldCheck, Clock, Users, FileText,
  Headphones, ClipboardCheck, Truck, GraduationCap
} from 'lucide-react'

const POR_QUE = [
  {
    icon: ShieldCheck,
    categoria: 'ventilacion',
    titulo: 'Calidad y seguridad en cada servicio',
    desc: 'Revisamos cada equipo antes de entregarlo y manejamos el oxígeno medicinal con protocolos de seguridad en su envasado, transporte e instalación.',
  },
  {
    icon: Clock,
    categoria: 'tecnico',
    titulo: 'Atención de lunes a sábado',
    desc: 'Lunes de 8:00 a.m. a 12:00 p.m. y de 2:00 a 6:00 p.m.; martes a viernes de 8:00 a.m. a 12:00 p.m. y de 2:00 a 5:30 p.m.; sábados de 8:00 a.m. a 12:00 p.m.',
  },
  {
    icon: Users,
    categoria: 'oxigeno',
    titulo: 'Equipo técnico especializado',
    desc: 'Contamos con personal capacitado en el manejo, mantenimiento y asesoría de equipos médicos domiciliarios, garantizando una atención segura, precisa y humanizada en cada visita.',
  },
]

const PASOS = [
  {
    icon: Headphones,
    titulo: 'Contacto Inicial y Asesoría Personalizada',
    desc: 'El cliente se comunica con nosotros a través de nuestros canales de atención disponibles. Nuestro equipo especializado escucha la necesidad del paciente, ya sea por prescripción médica o requerimiento institucional, y orienta sobre el servicio más adecuado según su condición clínica.',
  },
  {
    icon: ClipboardCheck,
    titulo: 'Evaluación y Verificación de Requisitos',
    desc: 'Se verifican los documentos necesarios para la prestación del servicio, incluyendo la orden médica o fórmula que justifica el suministro de oxígeno medicinal o el uso de equipos domiciliarios, conforme a la normativa sanitaria vigente.',
  },
  {
    icon: FileText,
    titulo: 'Cotización y Acuerdo del Servicio',
    desc: 'Se presenta al cliente una propuesta clara con las condiciones del servicio, tarifas de alquiler o venta de equipos y frecuencia de suministro de oxígeno, asegurando transparencia y cumplimiento regulatorio en cada acuerdo.',
  },
  {
    icon: Truck,
    titulo: 'Instalación y Entrega',
    desc: 'Nuestro equipo técnico realiza la entrega e instalación de los equipos médicos directamente en el domicilio del paciente, verificando su correcto funcionamiento y garantizando condiciones seguras de uso. El suministro de oxígeno medicinal se realiza bajo protocolos estrictos de transporte y manipulación.',
  },
  {
    icon: GraduationCap,
    titulo: 'Capacitación al Paciente y su Familia',
    desc: 'Brindamos una inducción completa al paciente y sus cuidadores sobre el manejo adecuado de los equipos, medidas de seguridad en el hogar y uso correcto del oxígeno medicinal, promoviendo una atención domiciliaria segura y efectiva.',
  },
  {
    icon: Clock,
    titulo: 'Seguimiento y Soporte Continuo',
    desc: 'Realizamos acompañamiento periódico para verificar el estado de los equipos, la evolución del servicio y la satisfacción del paciente. Ante cualquier eventualidad, nuestro equipo técnico responde de manera oportuna dentro de nuestro horario de atención, de lunes a sábado.',
  },
]
// Color del ícono de cada paso, en orden (ritmo visual)
const COLORES_PASOS = ['oxigeno', 'ventilacion', 'tecnico', 'succion', 'oxigeno', 'ventilacion']

// Línea de tiempo de "¿Cómo funciona?": la línea se llena con el scroll
// (patrón de la referencia fymebill). Con movimiento reducido queda llena.
function LineaDeTiempo() {
  const ref = useRef(null)
  const reducir = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] })
  const llenado = useTransform(scrollYProgress, [0, 1], reducir ? [1, 1] : [0, 1])

  return (
    <ol ref={ref} className="relative space-y-5 md:space-y-6">
      {/* Riel y su relleno, centrados con los círculos de número (w-10/w-12) */}
      <span aria-hidden="true" className="absolute left-[19px] md:left-[23px] top-5 md:top-6 bottom-5 w-[2px] rounded-full bg-linea" />
      <motion.span aria-hidden="true" style={{ scaleY: llenado }} className="absolute left-[19px] md:left-[23px] top-5 md:top-6 bottom-5 w-[2px] rounded-full bg-cian origin-top" />
      {PASOS.map((paso, i) => {
        const cat = CATEGORIAS[COLORES_PASOS[i]]
        return (
          <Revelar key={paso.titulo} como="li" className="relative flex gap-3 md:gap-6">
            {/* En el último paso, tapa el riel por debajo del círculo: la línea termina en el 06 */}
            {i === PASOS.length - 1 && <span aria-hidden="true" className="absolute left-[16px] md:left-[20px] top-10 md:top-12 bottom-0 w-2 bg-fondo" />}
            <span className="relative z-10 flex-shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white border-2 border-marca-700 grid place-items-center font-titulo font-semibold text-[14px] md:text-[16px] text-marca-700">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="flex-1 min-w-0 rounded-[22px] border-2 border-linea bg-white p-5 md:p-7 transition-colors duration-300 hover:border-marca-200">
              <div className="flex items-start gap-4">
                <div className={`hidden sm:grid w-12 h-12 flex-shrink-0 rounded-2xl place-items-center ${cat.icono}`}>
                  <paso.icon size={24} strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-body text-[18px] md:text-[19px] font-semibold tracking-[-0.01em] text-marca-700 mb-2 leading-snug">{paso.titulo}</h3>
                  <p className="text-[15px] leading-relaxed text-suave">{paso.desc}</p>
                </div>
              </div>
            </div>
          </Revelar>
        )
      })}
    </ol>
  )
}

export default function QuienesSomosPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="font-body min-h-screen bg-white text-tinta">
        <Header />

        <EncabezadoPagina
          antetitulo="INGEMEDIC DE COLOMBIA S.A.S."
          titulo="Más de 13 años cuidando la salud de la región del Cesar"
          intro="Somos una empresa colombiana especializada en la producción de oxígeno medicinal y la comercialización de equipos biomédicos."
        />

        {/* ── HISTORIA ── */}
        <section className="bg-white pt-14 md:pt-20 pb-20 md:pb-28">
          <div className={`${sitio.contenedor} grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center`}>
            <div>
              <Revelar><span className={sitio.rotulo}>Nuestra Historia</span></Revelar>
              <TituloPalabras texto="Compromiso, Calidad y Humanización en la Salud" className={sitio.tituloSeccion} />
              <Revelar retraso={0.1} className="mt-6 space-y-4 text-[16px] md:text-[17px] leading-relaxed text-suave max-w-2xl">
                <p>
                  <strong className="font-semibold text-marca-700">INGEMEDIC DE COLOMBIA S.A.S.</strong> nació con la misión de proporcionar soluciones integrales de oxigenoterapia y tecnología biomédica para pacientes en hospitalización domiciliaria.
                </p>
                <p>
                  Con sede principal en Valledupar, cubrimos las necesidades respiratorias de más de 20.000 pacientes con un equipo técnico capacitado y vehículos adecuados para el transporte seguro de gases medicinales.
                </p>
              </Revelar>

              <Escalonado className="grid grid-cols-2 gap-4 mt-8 max-w-xl">
                {[['+ 20.000', 'Pacientes atendidos', 'oxigeno'], ['+ 13 Años', 'De experiencia en el sector', 'ventilacion']].map(([valor, label, c]) => (
                  <ItemEscalonado key={label}>
                    <div className={`h-full rounded-[20px] border-2 bg-white p-5 ${CATEGORIAS[c].borde}`}>
                      <span aria-hidden="true" className={`block w-9 h-1.5 rounded-full mb-4 ${CATEGORIAS[c].barra}`} />
                      <span className="block font-titulo font-semibold text-marca-700 text-[26px] min-[400px]:text-[30px] md:text-[34px] leading-none tracking-[-0.035em] whitespace-nowrap">{valor}</span>
                      <span className="block mt-2 text-[14px] leading-snug text-suave">{label}</span>
                    </div>
                  </ItemEscalonado>
                ))}
              </Escalonado>
            </div>

            <Revelar variante="escala" className="relative">
              <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-3 md:translate-x-5 md:translate-y-5 rounded-[28px] border-2 border-cian" />
              <div className="relative rounded-[28px] overflow-hidden border border-linea aspect-[4/3] shadow-[0_32px_64px_-32px_rgba(27,58,107,0.5)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/ingemedic-senor.jpg"
                  alt="Atención médica Ingemedic"
                  className="w-full h-full object-cover"
                />
              </div>
            </Revelar>
          </div>
        </section>

        {/* ── MISIÓN Y VISIÓN ── */}
        <section className={`bg-fondo ${sitio.seccion}`}>
          <Escalonado className={`${sitio.contenedor} grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6`}>
            {[
              { icon: Target, titulo: 'MISIÓN', categoria: 'ventilacion', texto: 'Somos una empresa especializada en el suministro y comercialización de oxígeno medicinal y en el alquiler, mantenimiento y calibración de equipos Biomédicos para la hospitalización domiciliaria, enfocada en mejorar la calidad de vida de las personas en el departamento del Cesar.' },
              { icon: Eye, titulo: 'VISIÓN', categoria: 'oxigeno', texto: 'Para el año 2027 Ingemedic planea ser la empresa líder en el departamento del Cesar en el suministro y comercialización de oxígeno medicinal y equipos biomédicos para la hospitalización domiciliaria.' },
            ].map(b => (
              <ItemEscalonado key={b.titulo}>
                <TarjetaCategoria categoria={b.categoria} className="p-7 md:p-10">
                  <div className="flex items-center gap-4 mb-5">
                    <div className={`w-12 h-12 flex-shrink-0 rounded-2xl grid place-items-center ${CATEGORIAS[b.categoria].icono}`}>
                      <b.icon size={24} strokeWidth={2} />
                    </div>
                    <h3 className="font-titulo text-[22px] md:text-[24px] font-semibold tracking-[0.02em] text-marca-700">{b.titulo}</h3>
                  </div>
                  <p className="text-[16px] md:text-[17px] leading-relaxed text-suave">{b.texto}</p>
                </TarjetaCategoria>
              </ItemEscalonado>
            ))}
          </Escalonado>
        </section>

        {/* ── ¿POR QUÉ ELEGIRNOS? ── */}
        <section className={`bg-white ${sitio.seccion}`}>
          <div className={sitio.contenedor}>
            <EncabezadoSeccion
              titulo="¿Por qué elegirnos?"
              intro="En Ingemedic de Colombia S.A.S. nos diferenciamos por ofrecer un servicio responsable, técnicamente respaldado y orientado al bienestar del paciente. Estas son las razones por las que clientes, instituciones de salud y familias colombianas confían en nosotros:"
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

        {/* ── ¿CÓMO FUNCIONA? — título fijo a la izquierda (desktop) y línea de tiempo ── */}
        <section className={`bg-fondo ${sitio.seccion}`}>
          <div className={`${sitio.contenedor} grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-16 items-start`}>
            <div className="lg:sticky lg:top-28">
              <div className={sitio.raya} aria-hidden="true" />
              <TituloPalabras texto="¿CÓMO FUNCIONA?" className={sitio.tituloSeccion} />
              <Revelar como="p" retraso={0.15} className={`mt-4 ${sitio.introSeccion}`}>
                En <span className="font-medium text-marca-700">Ingemedic de Colombia S.A.S.</span> acompañamos al paciente y su familia desde el primer contacto hasta la entrega y seguimiento del servicio. Nuestro proceso es <strong className="font-semibold text-marca-700">simple, ágil y seguro</strong>.
              </Revelar>
            </div>
            <LineaDeTiempo />
          </div>
        </section>

        <Footer />
      </div>
    </MotionConfig>
  )
}
