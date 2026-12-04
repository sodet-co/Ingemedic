import Header from '@/components/Header'
import Footer from '@/components/Footer'
import EncabezadoPagina from '@/components/sitio/EncabezadoPagina'
import { sitio } from '@/components/sitio/estilos'
import { LEGAL_VIGENCIA } from '@/lib/sitio'

// Marco común de las páginas legales del sitio público (/politica-de-datos,
// /terminos). Server Component: el texto sale ya renderizado. Sin animación
// sobre el texto largo: solo la entrada del encabezado.

export function Seccion({ titulo, children }) {
  return (
    <section className="pt-10 first:pt-0">
      <h2 className="font-titulo text-[21px] md:text-[24px] font-semibold tracking-[-0.02em] text-marca-700 mb-3">{titulo}</h2>
      <div className="space-y-3 text-[16px] leading-relaxed text-suave [&_strong]:font-semibold [&_strong]:text-marca-700 [&_a]:font-medium [&_a]:text-marca-700 [&_a]:underline [&_a]:underline-offset-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_li::marker]:text-cian">
        {children}
      </div>
    </section>
  )
}

export default function PaginaLegal({ titulo, intro, children }) {
  return (
    <div className="font-body min-h-screen bg-white text-tinta">
      <Header />

      <EncabezadoPagina titulo={titulo} intro={intro}>
        <p className="mt-4 text-[14px] text-suave">Vigente desde el {LEGAL_VIGENCIA}</p>
      </EncabezadoPagina>

      <main className={`${sitio.contenedor} pt-10 md:pt-14 pb-20 md:pb-24`}>
        <div className="max-w-3xl">
          {children}
        </div>
      </main>

      <Footer />
    </div>
  )
}
