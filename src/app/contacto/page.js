'use client'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { MapPin, Phone, Mail, Clock, Headphones, Send, CheckCircle2, MessageSquare, Loader2 } from 'lucide-react'
import { useState } from 'react'
import Link from 'next/link'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { clicWhatsapp, formularioEnviado } from '@/lib/analitica'
import { sitio } from '@/components/sitio/estilos'
import { CATEGORIAS } from '@/components/sitio/categorias'
import { Revelar, Escalonado, ItemEscalonado, TituloPalabras } from '@/components/sitio/Revelar'
import EncabezadoPagina from '@/components/sitio/EncabezadoPagina'
import IconoWhatsapp from '@/components/sitio/IconoWhatsapp'

// Campos del formulario: 16px en el celular (con menos, el iPhone hace zoom
// al tocarlos y no lo devuelve), 15px desde md.
const campo = 'w-full h-12 px-4 rounded-xl border-2 border-linea bg-white text-[16px] md:text-[15px] text-tinta placeholder:text-[#677689] transition-colors hover:border-marca-200 focus:border-marca-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cian/40'
const etiqueta = 'block text-[14px] font-medium text-tinta mb-1.5'

// Bloques de información de contacto (mismo contenido de antes)
function BloqueInfo({ icon: Icono, categoria, titulo, children, className = '' }) {
  return (
    <div className={`h-full rounded-[20px] border-2 bg-white p-5 flex items-start gap-4 ${CATEGORIAS[categoria].borde} ${className}`}>
      <div className={`w-11 h-11 rounded-2xl grid place-items-center flex-shrink-0 ${CATEGORIAS[categoria].icono}`}>
        <Icono size={20} />
      </div>
      <div className="min-w-0">
        <h3 className="text-[12.5px] font-semibold text-suave uppercase tracking-[0.08em] mb-1">{titulo}</h3>
        {children}
      </div>
    </div>
  )
}

const aparecerAviso = {
  initial: { opacity: 0, y: -8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { type: 'spring', bounce: 0, duration: 0.4 },
}

export default function ContactoPage() {
  const FORM_VACIO = { nombre: '', telefono: '', correo: '', servicio: 'Suministro de Oxígeno', mensaje: '', sitio_web: '', autoriza: false }
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(FORM_VACIO)

  // Envía a /api/contacto: valida y responde al instante; el correo (Google Apps
  // Script) sale en segundo plano desde el servidor.
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (enviando) return
    setEnviando(true)
    setError('')
    setEnviado(false)
    try {
      const res = await fetch('/api/contacto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.ok) {
        setError(res.status === 400 && data.error ? data.error : 'No pudimos enviar tu mensaje.')
        return
      }
      setEnviado(true)
      formularioEnviado(form.servicio)
      setForm(FORM_VACIO)
    } catch {
      setError('No pudimos enviar tu mensaje. Revisa tu conexión.')
    } finally {
      setEnviando(false)
    }
  }

  // Si el envío falla, el cliente no pierde lo que escribió: se lo llevamos a WhatsApp
  const waFallback = 'https://wa.me/573103861480?text=' + encodeURIComponent(
    `Hola, soy ${form.nombre || '—'}. ${form.servicio ? `Me interesa: ${form.servicio}. ` : ''}${form.mensaje}`
  )

  return (
    <MotionConfig reducedMotion="user">
      <div className="font-body min-h-screen bg-white text-tinta">
        <Header />

        <EncabezadoPagina
          fondo="fondo"
          antetitulo="CANALES DE ATENCIÓN DIRECTA Y ASESORÍA"
          titulo="Estamos listos para atender tu consulta"
          intro="Contáctanos de inmediato para alquiler de equipos biomédicos, suministro de oxígeno medicinal o asesoría técnica para la oxigenoterapia en el hogar."
        />

        {/* Sección Principal: Información de Contacto + Formulario Interactivo */}
        <section className="bg-fondo pt-12 md:pt-16 pb-20 md:pb-28">
          <div className={`${sitio.contenedor} grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start`}>

            {/* Columna Izquierda: Información de Contacto + Asesoría */}
            <div className="lg:col-span-6 space-y-6">
              <div>
                <Revelar><span className={sitio.rotulo}>Atención Inmediata</span></Revelar>
                <TituloPalabras texto="Información de Contacto" className={sitio.tituloSeccion} />
              </div>

              <Escalonado className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ItemEscalonado>
                  <BloqueInfo icon={Phone} categoria="ventilacion" titulo="Teléfonos Directos">
                    <p className="text-[16px] font-medium text-marca-700 leading-snug">310 3636481</p>
                    <p className="text-[16px] font-medium text-marca-700 leading-snug">310 3861480</p>
                  </BloqueInfo>
                </ItemEscalonado>

                <ItemEscalonado>
                  <BloqueInfo icon={Mail} categoria="oxigeno" titulo="Correo Electrónico">
                    <p className="text-[15px] font-medium text-marca-700 break-all">ingemedicsas@hotmail.com</p>
                    <p className="text-[13px] text-suave mt-1">Atención administrativa</p>
                  </BloqueInfo>
                </ItemEscalonado>

                <ItemEscalonado className="sm:col-span-2">
                  <BloqueInfo icon={MapPin} categoria="succion" titulo="Sede Principal">
                    <p className="text-[16px] font-medium text-marca-700">Calle 14C # 20-14 Barrio la Popa</p>
                    <p className="text-[14px] text-suave">Valledupar - Cesar, Colombia</p>
                  </BloqueInfo>
                </ItemEscalonado>

                <ItemEscalonado className="sm:col-span-2">
                  <BloqueInfo icon={Clock} categoria="tecnico" titulo="Horarios de Atención">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-2 mt-1">
                      {[['Lunes', '8:00 am - 12:00 pm · 2:00 pm - 6:00 pm'], ['Martes a viernes', '8:00 am - 12:00 pm · 2:00 pm - 5:30 pm'], ['Sábados', '8:00 am - 12:00 pm']].map(([dia, horas]) => (
                        <p key={dia} className="text-[14px] text-tinta"><span className="font-semibold text-marca-700">{dia}</span><span className="block text-suave">{horas}</span></p>
                      ))}
                    </div>
                  </BloqueInfo>
                </ItemEscalonado>
              </Escalonado>

              {/* Asesoría personalizada */}
              <Revelar className="relative rounded-[22px] overflow-hidden bg-marca-700 text-white p-6 md:p-7 flex items-center gap-5">
                <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-white text-marca-700 grid place-items-center flex-shrink-0">
                  <Headphones size={28} />
                </div>
                <div>
                  <span className="text-[12px] font-semibold text-marca-100 uppercase tracking-[0.1em] block mb-1">Lunes a sábado</span>
                  <h3 className="text-[18px] font-semibold text-white">Asesoría Personalizada</h3>
                  <p className="text-[14.5px] text-white mt-1 leading-relaxed">
                    Te orientamos en la selección de concentradores, cilindros de oxígeno y repuestos médicos.
                  </p>
                </div>
              </Revelar>

              <Revelar>
                <a
                  href="https://wa.me/573103861480?text=Hola,%20requiero%20información%20y%20asesoría%20técnica"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => clicWhatsapp('contacto')}
                  className={`${sitio.btnWhatsapp} w-full`}
                >
                  <IconoWhatsapp size={18} /> Escribir a WhatsApp
                </a>
              </Revelar>
            </div>

            {/* Columna Derecha: Formulario */}
            <Revelar variante="escala" className="lg:col-span-6 rounded-[26px] border-2 border-marca-200 bg-white p-6 sm:p-9 shadow-[0_32px_64px_-40px_rgba(27,58,107,0.45)]">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-2xl bg-marca-700 text-white grid place-items-center flex-shrink-0">
                  <MessageSquare size={20} />
                </div>
                <h2 className="font-titulo text-[24px] md:text-[28px] font-semibold tracking-[-0.025em] text-marca-700">Envíanos un Mensaje</h2>
              </div>
              <p className="text-[15px] text-suave mb-7 leading-relaxed">
                Completa el formulario a continuación y uno de nuestros especialistas se pondrá en contacto contigo de forma prioritaria.
              </p>

              <AnimatePresence initial={false}>
                {enviado && (
                  <motion.div key="enviado" {...aparecerAviso} role="status" className="p-4 rounded-2xl bg-verde-50 border-2 border-verde text-verde-tinta text-[14.5px] font-medium mb-6 flex items-center gap-3">
                    <CheckCircle2 size={20} className="flex-shrink-0" />
                    <span>¡Mensaje recibido con éxito! Te contactaremos al número indicado en breve.</span>
                  </motion.div>
                )}

                {error && (
                  <motion.div key="error" {...aparecerAviso} role="alert" className="p-4 rounded-2xl bg-red-50 border-2 border-rojo text-red-900 text-[14.5px] font-medium mb-6">
                    {error}{' '}
                    <a href={waFallback} target="_blank" rel="noopener noreferrer" onClick={() => clicWhatsapp('contacto_error_formulario')} className="underline">
                      Envíalo por WhatsApp
                    </a>{' '}
                    o llámanos al 310 3861480.
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Honeypot anti-spam: oculto para personas, los bots lo llenan */}
                <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                  <label>
                    No llenar
                    <input type="text" tabIndex={-1} autoComplete="off"
                      value={form.sitio_web} onChange={(e) => setForm({ ...form, sitio_web: e.target.value })} />
                  </label>
                </div>

                <div>
                  <label htmlFor="contacto-nombre" className={etiqueta}>Nombre Completo *</label>
                  <input
                    id="contacto-nombre"
                    type="text"
                    required
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    placeholder="Ej. María Pérez"
                    className={campo}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="contacto-telefono" className={etiqueta}>Teléfono / WhatsApp *</label>
                    <input
                      id="contacto-telefono"
                      type="tel"
                      required
                      value={form.telefono}
                      onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                      placeholder="Ej. 310 1234567"
                      className={campo}
                    />
                  </div>

                  <div>
                    <label htmlFor="contacto-correo" className={etiqueta}>Correo Electrónico</label>
                    <input
                      id="contacto-correo"
                      type="email"
                      value={form.correo}
                      onChange={(e) => setForm({ ...form, correo: e.target.value })}
                      placeholder="ejemplo@correo.com"
                      className={campo}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contacto-servicio" className={etiqueta}>Servicio o Equipo de Interés</label>
                  <select
                    id="contacto-servicio"
                    value={form.servicio}
                    onChange={(e) => setForm({ ...form, servicio: e.target.value })}
                    className={`${campo} font-medium pr-10 truncate`}
                  >
                    <option value="Suministro de Oxígeno">Suministro de Oxígeno Medicinal</option>
                    <option value="Concentrador Respironics">Alquiler / Venta Concentrador Respironics</option>
                    <option value="Aspirador ADS100">Aspirador de Secreciones ADS100</option>
                    <option value="CPAP / BiPAP">Soporte Ventilatorio CPAP / BiPAP</option>
                    <option value="Concentrador Portátil">Concentrador de Oxígeno Portátil O2</option>
                    <option value="Mantenimiento o Asesoría">Mantenimiento de Equipos o Asesoría Técnica</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="contacto-mensaje" className={etiqueta}>Mensaje o Detalle del Requerimiento *</label>
                  <textarea
                    id="contacto-mensaje"
                    rows={4}
                    required
                    value={form.mensaje}
                    onChange={(e) => setForm({ ...form, mensaje: e.target.value })}
                    placeholder="Cuéntanos qué equipo o servicio necesitas y en qué municipio..."
                    className={`${campo} h-auto py-3 resize-none`}
                  />
                  <p className="text-[13px] text-suave mt-1.5">
                    No hace falta incluir información médica para cotizar.
                  </p>
                </div>

                {/* Autorización de tratamiento de datos (Ley 1581 de 2012) — también se valida en /api/contacto */}
                <label className="flex items-start gap-3 text-[14px] text-suave leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={form.autoriza}
                    onChange={(e) => setForm({ ...form, autoriza: e.target.checked })}
                    className="mt-0.5 w-5 h-5 flex-shrink-0 accent-marca-700"
                  />
                  <span>
                    Autorizo a Ingemedic de Colombia S.A.S. a tratar mis datos para responder esta solicitud, según su{' '}
                    <Link href="/politica-de-datos" target="_blank" className="font-medium text-marca-700 underline">
                      política de tratamiento de datos
                    </Link>. *
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={enviando}
                  className={`${sitio.btnMarca} w-full disabled:opacity-70 disabled:cursor-wait disabled:active:scale-100`}
                >
                  {enviando
                    ? <><Loader2 size={18} className="animate-spin" /> Enviando…</>
                    : <><Send size={18} /> Enviar Solicitud de Información</>}
                </button>
              </form>
            </Revelar>

          </div>
        </section>

        <Footer />
      </div>
    </MotionConfig>
  )
}
