'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X, Heart } from 'lucide-react'
import Image from 'next/image'
import { PORTAL_URL } from '@/lib/sitio'
import { clicWhatsapp } from '@/lib/analitica'
import { AnimatePresence, MotionConfig, motion, useMotionValueEvent, useScroll } from 'motion/react'
import IconoWhatsapp from '@/components/sitio/IconoWhatsapp'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const LOGO_URL = SUPABASE_URL
  ? `${SUPABASE_URL}/storage/v1/object/public/logos/logo-ingemedic.png`
  : '/images/logo.png'

// El panel está en portal.ingemedic.com.co. En local no hay subdominio: el
// login se sirve en el mismo localhost.
const URL_PORTAL = process.env.NODE_ENV === 'development' ? '/login' : PORTAL_URL

// Crédito del desarrollador. En el header se oculta entre lg y xl: ahí el menú
// y el botón de acceso ya ocupan casi todo el ancho.
function PorSodet({ className = '' }) {
  return (
    <a href="https://sodet.co" target="_blank" rel="noopener noreferrer"
      aria-label="Desarrollado por Sodet"
      className={`group font-body items-center gap-2 rounded-full border border-[#E7DCF1] bg-[#FAF6FD] pl-1.5 pr-3 py-1 text-[12.5px] text-[#6B5A7B] hover:border-[#C9A9E0] hover:bg-[#F4EBFB] transition-colors ${className}`}>
      <Image src="/images/sodet-icono.png" alt="" width={22} height={22} className="rounded-md" />
      <span>
        Software by <span className="font-semibold text-[#5B1A7A]">Sodet</span>
      </span>
      <Heart size={12} className="text-[#8E1F78] fill-[#8E1F78] transition-transform group-hover:scale-125" aria-hidden="true" />
    </a>
  )
}

export function Logo({ size = 34 }) {
  return (
    <Link href="/" className="flex items-center gap-2 cursor-pointer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={LOGO_URL}
        alt="Ingemedic de Colombia"
        style={{ height: size }}
        className="w-auto object-contain"
      />
    </Link>
  )
}

const NAV_LINKS = [
  { name: 'Inicio', href: '/' },
  { name: 'Nosotros', href: '/quienes-somos' },
  { name: 'Portafolio', href: '/portafolio' },
  { name: 'Contáctenos', href: '/contacto' },
]

export default function Header() {
  const pathname = usePathname()
  const [menuAbierto, setMenuAbierto] = useState(false)
  // Al bajar: sombra y logo un poco más pequeño (transform, sin cambiar la altura)
  const [conScroll, setConScroll] = useState(false)
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', y => setConScroll(y > 12))
  // Píldora que sigue al mouse entre los enlaces del menú
  const [sobre, setSobre] = useState(null)

  return (
    <MotionConfig reducedMotion="user">
      <header className={`sticky top-0 w-full z-50 backdrop-blur-md border-b transition-[background-color,box-shadow,border-color] duration-300 ${
        conScroll ? 'bg-white/90 border-linea shadow-[0_10px_30px_-18px_rgba(27,58,107,0.35)]' : 'bg-white/95 border-transparent'
      }`}>
        <div className="max-w-[1920px] mx-auto px-5 md:px-10 2xl:px-16 h-[72px] md:h-[76px] flex items-center gap-8">
          <div className={`origin-left transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${conScroll ? 'scale-[0.88]' : 'scale-100'}`}>
            <Logo size={40} />
          </div>

          <nav className="hidden lg:flex items-center gap-1 ml-1" onMouseLeave={() => setSobre(null)}>
            {NAV_LINKS.map(link => {
              const activo = pathname === link.href
              return (
                <Link key={link.href} href={link.href}
                  onMouseEnter={() => setSobre(link.href)}
                  aria-current={activo ? 'page' : undefined}
                  className={`relative font-body text-[14.5px] font-medium px-4 py-2 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cian ${
                    activo ? 'text-marca-700' : 'text-suave hover:text-marca-700'
                  }`}>
                  {sobre === link.href && (
                    <motion.span layoutId="nav-sobre" aria-hidden="true" className="absolute inset-0 rounded-full bg-marca-50"
                      transition={{ type: 'spring', bounce: 0, duration: 0.4 }} />
                  )}
                  <span className="relative">{link.name}</span>
                  {activo && <span aria-hidden="true" className="absolute left-4 right-4 -bottom-0.5 h-[3px] rounded-full bg-cian" />}
                </Link>
              )
            })}
          </nav>

          <div className="hidden md:flex items-center gap-3 ml-auto">
            <Link href={URL_PORTAL}
              className="font-body inline-flex items-center text-[14px] font-medium text-marca-700 border-2 border-marca-700 hover:bg-marca-700 hover:text-white px-5 h-11 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-cian">
              Acceso al portal
            </Link>
            <PorSodet className="inline-flex lg:hidden xl:inline-flex ml-1" />
          </div>

          <div className="flex lg:hidden items-center ml-auto">
            <button onClick={() => setMenuAbierto(v => !v)} className="p-2 text-marca-700 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cian" aria-label="Abrir menú" aria-expanded={menuAbierto}>
              {menuAbierto ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      {/* Drawer móvil — hermano de <header>, no descendiente: si el header lleva
          backdrop-blur (siempre, ahora), ese backdrop-filter crea un nuevo
          "containing block" para descendientes fixed, y el drawer terminaba
          anclado al recuadro del header en vez de a todo el viewport. */}
      <AnimatePresence>
        {menuAbierto && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
            className="lg:hidden fixed inset-x-0 top-[72px] bottom-0 overflow-y-auto border-t border-linea px-5 py-5 bg-white shadow-xl z-40"
          >
            <motion.div
              initial="hidden" animate="visible"
              variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.05, delayChildren: 0.05 } } }}
              className="space-y-2"
            >
              {NAV_LINKS.map(link => (
                <motion.div key={link.href} variants={{ hidden: { opacity: 0, x: -12 }, visible: { opacity: 1, x: 0 } }}>
                  <Link href={link.href} onClick={() => setMenuAbierto(false)}
                    aria-current={pathname === link.href ? 'page' : undefined}
                    className={`font-body block text-[16px] font-medium py-3 px-4 rounded-xl ${
                      pathname === link.href ? 'text-marca-700 bg-marca-50' : 'text-suave hover:bg-fondo'
                    }`}>
                    {link.name}
                  </Link>
                </motion.div>
              ))}
            </motion.div>
            <div className="pt-4 flex flex-col gap-2.5">
              <Link href={URL_PORTAL} onClick={() => setMenuAbierto(false)}
                className="font-body w-full inline-flex items-center justify-center text-[15px] font-medium text-marca-700 border-2 border-marca-700 px-5 h-12 rounded-full">
                Acceso al portal
              </Link>
            </div>
            <div className="flex justify-center pt-5">
              <PorSodet className="inline-flex" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bolita flotante de WhatsApp — reemplaza el botón "Consultar catálogo" que
          antes vivía dentro del header, para no gastarle espacio a la barra. */}
      <a
        href="https://wa.me/573103861480?text=Hola,%20requiero%20información%20sobre%20el%20catálogo%20de%20productos"
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => clicWhatsapp('flotante')}
        aria-label="Consultar catálogo por WhatsApp"
        className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#128C7E] shadow-lg flex items-center justify-center transition-[transform,background-color] duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-marca-700"
      >
        <IconoWhatsapp size={27} className="text-white" />
      </a>
    </MotionConfig>
  )
}
