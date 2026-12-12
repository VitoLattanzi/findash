import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Newsreader } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

const plexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-plex-mono",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FinDash — Terminal Financiera en Tiempo Real | Wall St, Cripto & BYMA",
  description:
    "Terminal financiera web con mapas de calor S&P 500 y Cripto, cotizaciones en vivo, ADRs argentinos, CEDEARs, Dólar MEP/CCL, Diario Financiero, Mi Cartera y calendario de balances.",
  metadataBase: new URL("https://findash-ecru-one.vercel.app"),
  openGraph: {
    title: "FinDash — Terminal Financiera en Tiempo Real",
    description:
      "Wall Street, Argentina & CEDEARs, Cripto 24/7, Diario Financiero, Mi Cartera y calendario dinámico de balances y macro en una sola pantalla.",
    url: "https://findash-ecru-one.vercel.app",
    siteName: "FinDash",
    locale: "es_AR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FinDash — Terminal Financiera en Tiempo Real",
    description:
      "Wall Street, Argentina & CEDEARs, Cripto 24/7, Diario Financiero, Mi Cartera y calendario dinámico de balances.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0c0f14",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      className={`${fraunces.variable} ${plexMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-bg text-text">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
