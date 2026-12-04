import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { SITIO_URL, EMPRESA } from "@/lib/sitio";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Solo para el sitio público (Header, Footer, páginas públicas) — el panel
// sigue con Geist (font-sans). Ver globals.css: font-display/font-body/font-titulo.
// Plus Jakarta Sans: títulos en 600, cuerpo en 400, introducciones en 300.
// Antes era Poppins: en títulos grandes se veía caricaturesca (letras muy redondas).
// Alojada en el proyecto (next/font/local), no con next/font/google: para esta
// fuente Google le responde a Next con URLs `font?kit=…` sin extensión y el
// build se cae ("Cannot read properties of null (reading '1')"). Es la versión
// variable (pesos 200–800, un solo archivo), subconjunto latino: cubre el
// español completo. Licencia OFL.
const jakarta = localFont({
  src: "./fuentes/PlusJakartaSans-latin.woff2",
  variable: "--font-jakarta",
  weight: "200 800",
  display: "swap",
});

// Solo tema claro — ver globals.css (evita el fondo negro en celulares en modo oscuro)
export const viewport = {
  colorScheme: 'only light',
  themeColor: '#1B3A6B',
}

// Valores por defecto del sitio público. Cada página pública define su propio
// title, description y alternates.canonical (no se pone canonical aquí: lo
// heredarían todas las páginas y le dirían a Google que todas son la home).
// La imagen para compartir es app/opengraph-image.jpg.
export const metadata = {
  metadataBase: new URL(SITIO_URL),
  title: {
    default: "Ingemedic de Colombia",
    template: "%s | Ingemedic",
  },
  description: EMPRESA.descripcion,
  applicationName: "Ingemedic",
  keywords: [
    "alquiler equipos biomédicos Valledupar",
    "oxígeno medicinal Valledupar",
    "oxígeno domiciliario Valledupar",
    "concentrador de oxígeno Valledupar",
    "alquiler CPAP BiPAP Valledupar",
    "equipos biomédicos Cesar",
    "Ingemedic de Colombia",
  ],
  openGraph: {
    siteName: "Ingemedic de Colombia",
    locale: "es_CO",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
  // Para verificar Google Search Console por etiqueta: pegar aquí el código
  // (verification: { google: '...' }). Si se verifica por DNS no hace falta.
};

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: el script del tema (layout del panel) agrega
    // la clase `tema-oscuro` a <html> antes de que React hidrate
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${jakarta.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
