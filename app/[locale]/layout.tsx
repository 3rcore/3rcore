import { poppins } from "@/lib/fonts"
import type { Metadata } from "next";
import "./globals.css";
import Footer from "@/components/layout/Footer";
import Navbar from "@/components/layout/Navbar";
import CookieBanner from "@/components/layout/CookieBanners";
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { getMessages, setRequestLocale } from "next-intl/server";
import { omitMessages, omitSectorMessages } from "@/lib/pickMessages"
import ParticlesBackground from "@/components/ui/AnimatedBackground";
import WhatsAppBtn from "@/components/ui/WhatsAppBtn";
import CustomCursor from "@/components/ui/CustomCursor";
import WhatsAppLeadGate from "@/components/global/WhatsAppLeadGate";
import AgendaCalendly from "@/components/global/AgendaCalendly";
import AttributionCapture from "@/components/global/AttributionCapture";
import WTrack from "@/components/global/WTrack";
import { TEL_MAIN } from "@/lib/contact";
import { localizedUrl } from "@/lib/metadata";
import ReactLenis from "lenis/react";
import Script from "next/script";
import { getReviews, buildRatingNodes, reviewsForLocale } from "@/lib/reviews"
import { POSTAL_ADDRESS } from "@/lib/nap"


const lenisOptions = {
  lerp: 0.1,
  duration: 1.5,
  smoothWheel: true,
  wheelMultiplier: 0.5,
  touchMultiplier: 2,
  infinite: false,
}

const BASE_URL = 'https://3rcore.com'

// Un solo sitio, tres audiencias distintas:
//   /es → Perú (es-PE): soles, RUC, Yape/Plin.
//   /en → marcas de EE.UU. que compran producción nearshore en inglés.
//   /us → negocio hispano en EE.UU. (es-US): español, USD, sin referencias peruanas.
// El bloque hreflang es idéntico en las tres para que Google resuelva el cluster.
export const HREFLANG = (path = '') => ({
  'es': `${BASE_URL}/es${path}`,
  'es-PE': `${BASE_URL}/es${path}`,
  'es-US': `${BASE_URL}/us${path}`,
  'en': `${BASE_URL}/en${path}`,
  'en-US': `${BASE_URL}/en${path}`,
  // x-default pasa de /es a /en: el visitante sin idioma resuelto es, por
  // volumen, internacional (USA = 400 sesiones/89 d sin trabajar el mercado).
  'x-default': `${BASE_URL}/en${path}`,
})

// Prerrenderiza los tres idiomas en el build (antes cada visita se calculaba
// en caliente porque `[locale]` no tenía params estáticos).
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: any }): Promise<Metadata> {
  const { locale } = await params;

  // Renderizado estático: sin esto next-intl marca la ruta como dinámica y
  // Vercel devuelve `no-store` en cada visita.
  setRequestLocale(locale);

  // 13-sep-2026. Planes de reposicionamiento de 3R Core (Piero Roque):
  //  - /es: de «Agencia de Marketing Digital en Lima, Perú» a «Agencia de SEO,
  //    SEM y Google Ads». Sin montos: el precio se conversa en la reunión.
  //  - /en: «SEO, Web Development & Online Stores Agency», para todo EE. UU. y
  //    sin ninguna referencia a Perú, Lima ni facturación peruana.
  //  - /us se queda como estaba.
  // 6-nov-2026. Piero Roque: «3R CORE USA es para MIAMI» (3-nov: «agencia de
  //  marketing digital que hace diseño web y tiendas virtuales»). /en y /us
  //  apuntan a Miami. Semrush US: «digital marketing agency miami» 1.300/mes
  //  (KD 32), «agencia de marketing digital en miami» 170 (KD 33). El diseño web
  //  de Miami lo ataca /diseno-web-miami para no disputar la misma consulta.
  const title = locale === 'en'
    ? "Miami Digital Marketing Agency: Web Design & Stores | 3R Core"
    : locale === 'us'
      ? "Agencia de Marketing Digital en Miami: Webs y Tiendas | 3R Core"
      // 5-nov-2026. Piero Roque: la keyword principal pasa a ser «agencia de
      // marketing digital». El home es la de Perú; la variante local (Lima) es
      // /es/agencia-marketing-digital-lima, para que no se disputen la consulta.
      // 5-nov-2026 (tarde). Piero: «recuerda colocar en Lima también» → el home
      // lleva Lima y Perú; la landing de Lima sigue con La Molina.
      // 16-nov-2026. GSC 18-oct→14-nov: «agencia de marketing digital (en) lima»
      // se reparte entre el home (pos. 28-64) y /es/agencia-marketing-digital-lima
      // (38-45). El title del home vuelve a «Perú»; Lima sigue en el home (meta y
      // schema: equipo propio en Lima) y la consulta local es de la landing de Lima.
      : "Agencia de Marketing Digital en Perú | 3R Core"

  const description = locale === 'en'
    ? "Miami digital marketing agency: web design, Shopify and WooCommerce stores, and SEO. In-house team on Eastern Time, fixed scopes in USD. 4.7 stars, 42 reviews."
    : locale === 'us'
      ? "Agencia de marketing digital en Miami: diseño web bilingüe, tiendas virtuales Shopify o WooCommerce y SEO en español. Precios en dólares."
      : "Agencia de marketing digital en Perú con equipo propio en Lima: Google Ads, SEO, desarrollo web y redes sociales. Reportes cada mes y 4,7★ en 42 reseñas."

  return {
    title,
    description,
    alternates: {
      canonical: `${BASE_URL}/${locale}`,
      languages: HREFLANG(),
    },
    openGraph: {
      title: locale === 'en'
        ? "3R Core | Miami Digital Marketing Agency: Web Design & Online Stores"
        : locale === 'us'
          ? "3R Core | Agencia de Marketing Digital en Miami"
          : "3R Core | Agencia de Marketing Digital en Perú",
      description: locale === 'en'
        ? "Web design, online stores and SEO for Miami and South Florida businesses, with contracts and invoicing through our U.S. subsidiary. Eastern Time, fixed scopes in USD."
        : locale === 'us'
          ? "Diseño web, tiendas virtuales y SEO en español para negocios de Miami y el sur de Florida. Precios en dólares."
          : "Agencia de marketing digital en Perú con equipo propio en Lima: posicionamiento en Google, campañas de Google Ads, desarrollo web y social media con resultados medibles.",
      url: `${BASE_URL}/${locale}`,
      siteName: "3R Core",
      locale: locale === 'en' ? 'en_US' : locale === 'us' ? 'es_US' : 'es_PE',
      type: 'website',
      images: [
        {
          url: `${BASE_URL}/og/default.jpg`,
          width: 1200,
          height: 630,
          alt: locale === 'en'
            ? '3R Core - SEO, Web Development & Online Stores'
            : locale === 'us'
              ? '3R Core - Agencia de Marketing Digital'
              : '3R Core - Agencia de Marketing Digital en Perú',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: locale === 'en'
        ? "3R Core - SEO, Web Development & Online Stores"
        : locale === 'us'
          ? "3R Core - Agencia de Marketing Digital"
          : "3R Core - Agencia de Marketing Digital en Perú",
      description: locale === 'en'
        ? "SEO, web development and online stores for businesses across the U.S. — in-house team, U.S. subsidiary, fixed scopes in USD."
        : locale === 'us'
          ? "Combinamos Experiencia, Visión y Tecnología en estrategias de marketing digital."
          : "Agencia de marketing digital en Perú: SEO, Google Ads y desarrollo web con equipo propio en Lima y resultados medibles.",
      images: [`${BASE_URL}/og/default.jpg`],
    },
    metadataBase: new URL(BASE_URL),
  }
}

export default async function RootLayout({
  children,
  params
}: {
  children: React.ReactNode,
  params: any
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Renderizado estático: sin esto next-intl marca TODO el subárbol como
  // dinámico y Vercel devuelve `no-store` en cada visita, que es exactamente lo
  // que se midió el 25-ago (x-vercel-cache: MISS siempre).
  setRequestLocale(locale);

  const messages = await getMessages();

  // 22-sep-2026. CAUSA RAIZ del leak de Peru/Lima en /en (por que el PR #96
  // no basto): este layout raiz es el UNICO NextIntlClientProvider real --
  // envuelve TODO (Navbar, {children}, Footer...). getMessages() trae el
  // diccionario COMPLETO del locale y ese objeto se incrusta tal cual en el
  // payload de hidratacion (self.__next_f.push) en cuanto este provider se
  // renderiza. Un NextIntlClientProvider ANIDADO mas abajo (home, /nosotros,
  // ambos del PR #96) ANADE un segundo payload mas pequeno para su propio
  // subarbol, pero NO elimina el primero: este provider raiz ya sirvio el
  // diccionario completo antes de que el hijo tenga oportunidad de recortar
  // nada. Google no lo nota (ejecuta JS y ve solo el DOM final), pero GPTBot
  // y ClaudeBot no ejecutan JS: leen ese <script> crudo y heredan namespaces
  // de paginas que si pueden mencionar Peru aunque la pagina visitada no los
  // use. El recorte tiene que pasar AQUI, no en cada pagina hija.
  //
  // /es no se toca (LEY). En /en se quitan los 3 namespaces exclusivos de
  // /en/nearshore-marketing-agency (esa ruta recibe el diccionario COMPLETO
  // desde su propio layout -- es la unica a la que la LEY le permite
  // mencionar Peru) y la unica clave de HiddenH1 que menciona Peru
  // ("nearshore", el h1 sr-only de esa misma pagina). Verificado por grep
  // contra messages/en.json que ningun otro namespace ni ninguna otra clave
  // de HiddenH1 mencionan "Peru"/"Lima" (22-sep-2026); MoreServices y
  // ServiceLinks tambien matchean el regex pero es la URL
  // "/tiendas-virtuales-lima" (slug de ruta compartido con /es y /us, no una
  // mencion de lugar) -- no se tocan.
  const EN_ONLY_NAMESPACES = ["NearshoreLanding", "NearshoreSEO", "NearshoreFAQ", "PrivacyPolicy", "Terms"]
  // 11-oct-2026: los namespaces de las páginas de sector solo van en su ruta
  // (ver omitSectorMessages en lib/pickMessages.ts).
  const clientMessages = omitSectorMessages(locale === 'en'
    ? (() => {
        const trimmed = omitMessages(messages, EN_ONLY_NAMESPACES) as Record<string, unknown>
        const { nearshore, ...hiddenH1Rest } = (trimmed.HiddenH1 as Record<string, string>) ?? {}
        return { ...trimmed, HiddenH1: hiddenH1Rest }
      })()
    : messages)

  // 4,7★ con 42 reseñas reales de la ficha de Google que hasta ahora ningún
  // marcado declaraba (0 de 27 páginas). Se leen en el servidor con caché de
  // 24 h; si la API falla se usa el último snapshot verificado.
  const reviewsData = await getReviews();
  const ratingNodes = buildRatingNodes(reviewsForLocale(reviewsData, locale));

  const organizationSchema = {
    "@context": "https://schema.org",
    // "MarketingAgency" NO existe en schema.org: el vocabulario oficial no lo
    // define y https://schema.org/MarketingAgency devuelve 404. Un @type
    // inventado no aporta y ensucia el grafo. El rubro se expresa con
    // additionalType, que sí es válido.
    // 13-sep-2026. Plan USA de 3R Core (Piero Roque): el /en no menciona Perú,
    // Lima ni facturación peruana. En /en el nodo va como Organization y sin los
    // datos de la sede física (dirección, coordenadas, RUC, horario de oficina,
    // ficha de Maps y zona de servicio en Lima), atendiendo a Estados Unidos.
    // /es y /us conservan el LocalBusiness completo.
    "@type": locale === 'en' ? "Organization" : ["ProfessionalService", "LocalBusiness"],
    "additionalType": "https://www.wikidata.org/wiki/Q679520",
    "@id": `${BASE_URL}/#organization`,
    "name": "3R Core - Agencia de Marketing Digital",
    "alternateName": ["3R Core Agencia de Marketing Digital", "3R Core Marketing Agency", "3R Core Agencia de Marketing", "3RCore"],
    "legalName": "3R Core Agencia de Marketing",
    "url": BASE_URL,
    "logo": {
      "@type": "ImageObject",
      "url": `${BASE_URL}/icons/LogoFull.webp`,
      "width": 600,
      "height": 300
    },
    "image": [
      `${BASE_URL}/icons/LogoFull.webp`,
      `${BASE_URL}/og/default.jpg`,
      `${BASE_URL}/og/branding.jpg`,
      `${BASE_URL}/og/web-development.jpg`,
      `${BASE_URL}/og/socialmedia.jpg`,
      `${BASE_URL}/og/google-ads.jpg`
    ],
    // 13-sep-2026. /es pasa a «agencia de SEO, SEM y Google Ads» (plan Perú).
    "description": locale === 'en'
      ? "SEO, web development and online stores agency serving businesses across the United States, with an in-house design, development and SEO team."
      : locale === 'us'
        ? "Agencia de marketing digital en Lima, Perú. Combinamos Experiencia, Visión y Tecnología en estrategias: Branding, Social Media, SEO, Google Ads y Desarrollo Web."
        : "Agencia de marketing digital en Perú con oficina en La Molina, Lima, y equipo propio de diseño, programación y posicionamiento: Google Ads, posicionamiento SEO, desarrollo web y social media.",
    "telephone": TEL_MAIN,
    "email": "info@3rcore.com",
    ...(locale === 'en' ? {} : {
      // Una sola fuente para el NAP (ver lib/nap.ts): la web llegó a publicar dos
      // direcciones distintas y eso rompe la coherencia que Google necesita.
      "address": POSTAL_ADDRESS,
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": -12.0913,
        "longitude": -76.9494
      },
      "identifier": {
        "@type": "PropertyValue",
        "propertyID": "RUC",
        "name": "RUC",
        "value": "20609008211"
      },
      "taxID": "20609008211",
      "vatID": "20609008211",
      "openingHoursSpecification": {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        "opens": "09:00",
        "closes": "18:00"
      },
      // 12-sep-2026. La ficha de Google (CID 15241385315569891224) es la entidad que
      // Google usa en el mapa; enlazarla aquí le confirma que web y ficha son la misma empresa.
      "hasMap": "https://maps.google.com/?cid=15241385315569891224",
      "serviceArea": {
        "@type": "GeoCircle",
        "geoMidpoint": {
          "@type": "GeoCoordinates",
          "latitude": -12.0913,
          "longitude": -76.9494
        },
        "geoRadius": 50000
      },
      "priceRange": "$$",
      // 29-ago-2026. Las 17 páginas de /us servían el nodo de Perú tal cual:
      // declaraban Yape, Plin, BCP e Interbank a un comprador estadounidense, y
      // más abajo el SEO en soles. /en sí estaba localizado; /us se quedó a medias.
      "currenciesAccepted": locale === 'es' ? "PEN, USD" : "USD",
      "paymentAccepted": locale === 'es'
        ? "Cash, Credit Card, Debit Card, Bank Transfer, Yape, Plin, BCP, Interbank, BBVA, Scotiabank"
        : "Credit Card, Debit Card, Bank Transfer, ACH, Wire Transfer",
    }),
    "contactPoint": [
      {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "telephone": TEL_MAIN,
        "email": "info@3rcore.com",
        "availableLanguage": ["Spanish", "English"],
        "areaServed": locale === 'en' ? ["US"] : ["PE", "US"]
      },
      {
        "@type": "ContactPoint",
        "contactType": "sales",
        "telephone": TEL_MAIN,
        "email": "info@3rcore.com",
        "availableLanguage": ["Spanish", "English"],
        "areaServed": locale === 'en' ? ["US"] : ["PE", "US"]
      }
    ],
    "sameAs": [
      ...(locale === 'en' ? [] : ["https://maps.google.com/?cid=15241385315569891224"]),
      "https://www.facebook.com/3Rcore/",
      "https://www.instagram.com/3rcore_/",
      "https://www.linkedin.com/company/3r-core/",
      "https://www.tiktok.com/@3rcore",
      // 9-oct-2026. Perfiles de terceros que la IA y Google leen como la misma
      // entidad (comprobados uno a uno ese día). Todos dicen Perú, La Molina o
      // Lima, así que solo van en /es: el /en no menciona Perú. Se quitó
      // pe.linkedin.com, que es la misma página que www.linkedin.com.
      ...(locale === 'en' ? [] : [
        "https://clutch.co/profile/3r-core-agencia-de-marketing",
        "https://themanifest.com/company/3r-core-agencia-de-marketing",
        "https://www.sortlist.com/es/agency/3r-core-agencia-de-marketing",
        "https://www.goodfirms.co/company/3r-core-marketing-agency",
        "https://www.behance.net/3rcore",
        "https://www.youtube.com/@3rcore606",
        "https://github.com/3rcore",
        "https://www.trustpilot.com/review/3rcore.com",
      ]),
    ],
    // 6-nov-2026. 3R Core USA = Miami: área de servicio, SIN dirección en EE. UU.
    // (no hay oficina confirmada allí; no se inventa una).
    "areaServed": locale !== 'es'
      ? [
          { "@type": "City", "name": "Miami", "containedInPlace": { "@type": "State", "name": "Florida" } },
          { "@type": "AdministrativeArea", "name": "Miami-Dade County" },
          { "@type": "AdministrativeArea", "name": "Broward County" },
          { "@type": "State", "name": "Florida" },
          { "@type": "Country", "name": "United States" }
        ]
      : [
          { "@type": "Country", "name": "Peru" },
          { "@type": "Country", "name": "United States" },
          { "@type": "City", "name": "Lima" },
          { "@type": "AdministrativeArea", "name": "Lima Metropolitana" }
        ],
    // Valoración y reseñas del perfil de empresa de Google, las mismas que
    // ReviewsSection pinta en la página (nunca datos inventados y nunca una
    // reseña que la web no muestre).
    "aggregateRating": ratingNodes.aggregateRating,
    "review": ratingNodes.review,
    "slogan": locale === 'en'
      ? "Experience, Vision & Technology"
      : "Experiencia, Visión y Tecnología",
    "knowsAbout": [
      "Branding",
      "Corporate Branding",
      "Brand Identity Design",
      "Logo Design",
      "Visual Identity",
      "Social Media Marketing",
      "Social Media Management",
      "Community Management",
      "Content Marketing",
      "Content Strategy",
      "Editorial Calendar",
      "Search Engine Optimization",
      "Local SEO",
      "Technical SEO",
      "Link Building",
      "Google Ads",
      "Search Engine Marketing",
      "Performance Marketing",
      "Pay-per-click Advertising",
      "Meta Ads",
      "Facebook Ads",
      "Instagram Ads",
      "TikTok Ads",
      "TikTok Advertising",
      "Email Marketing",
      "Email Marketing Automation",
      "Healthcare Marketing",
      "Marketing for Clinics",
      "Dental Marketing",
      "Real Estate Marketing",
      "Marketing for Real Estate",
      "E-commerce Marketing",
      "Web Development",
      "Web Design",
      "UX/UI Design",
      "E-commerce",
      "Shopify",
      "WooCommerce",
      "Next.js Development",
      "WordPress Development",
      "Landing Page Design",
      "Conversion Rate Optimization",
      "Marketing Automation",
      "Digital Marketing",
      "Inbound Marketing",
      "Brand Strategy",
      "Startup Marketing",
      "Tech Innovation"
    ],
    "founder": [
      {
        "@type": "Person",
        "name": "Alejandro Roque",
        "jobTitle": locale === 'en' ? "CEO" : "CEO / Director General",
        "worksFor": { "@id": `${BASE_URL}/#organization` }
      },
      {
        "@type": "Person",
        // 9-oct-2026. Mismo @id que el autor de los posts (lib/seoSchemas.ts).
        "@id": `${BASE_URL}/#piero-roque`,
        "name": "Piero Roque",
        "image": `${BASE_URL}/images/Fundadores/PieroAlta.webp`,
        "jobTitle": locale === 'en' ? "SEO / Ads Director" : "Director SEO / Ads",
        "worksFor": { "@id": `${BASE_URL}/#organization` }
      }
    ],
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": locale === 'en' ? "Digital Marketing Services" : "Servicios de Marketing Digital",
      "itemListElement": ([
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": locale === 'en' ? "Corporate Branding" : "Branding Corporativo",
            "url": localizedUrl('/servicios/branding', locale),
            "serviceType": "Branding / Visual Identity"
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": locale === 'en' ? "Social Media Management" : "Gestión de Redes Sociales",
            "url": localizedUrl('/servicios/socialmedia', locale),
            "serviceType": "Social Media Management"
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": locale === 'en' ? "Google Ads / SEM" : "Google Ads / SEM",
            "url": localizedUrl('/servicios/google-ads', locale),
            "serviceType": "Google Ads / SEM"
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": locale === 'en' ? "Web Development & E-commerce" : "Desarrollo Web y E-commerce",
            "url": localizedUrl('/servicios/web-development', locale),
            "serviceType": "Web Development / E-commerce"
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": locale === 'en' ? "SEO Positioning" : "Posicionamiento SEO",
            "url": localizedUrl('/posicionamiento-seo', locale),
            "serviceType": "SEO / Search Engine Optimization"
          },
          // 13-sep-2026. /es y /en ya no publican montos en el home (planes de
          // Piero Roque): el precio solo se declara en /us, que sí lo enseña.
          ...(locale === 'us' ? {
            "priceSpecification": {
              "@type": "PriceSpecification",
              "price": 500,
              "priceCurrency": "USD",
              "valueAddedTaxIncluded": false
            }
          } : {})
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": locale === 'en' ? "Meta Ads (Facebook & Instagram)" : "Meta Ads (Facebook e Instagram)",
            "url": localizedUrl('/servicios/meta-ads', locale),
            "serviceType": "Meta Ads / Facebook & Instagram Advertising"
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": "TikTok Ads",
            "url": localizedUrl('/servicios/tiktok-ads', locale),
            "serviceType": "TikTok Advertising"
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": "Performance Marketing",
            "url": localizedUrl('/servicios/performance-marketing', locale),
            "serviceType": "Performance Marketing / ROI-ROAS"
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": "Email Marketing",
            "url": localizedUrl('/servicios/email-marketing', locale),
            "serviceType": "Email Marketing / Automation"
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": locale === 'en' ? "Marketing for Clinics" : "Marketing para Clínicas",
            "url": localizedUrl('/servicios/marketing-clinicas', locale),
            "serviceType": "Healthcare Marketing"
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": locale === 'en' ? "Marketing for Real Estate" : "Marketing para Inmobiliarias",
            "url": localizedUrl('/servicios/marketing-inmobiliarias', locale),
            "serviceType": "Real Estate Marketing"
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": locale === 'en' ? "Marketing for E-commerce" : "Marketing para E-commerce",
            "url": localizedUrl('/servicios/marketing-ecommerce', locale),
            "serviceType": "E-commerce Marketing"
          }
        }
      ])
        // 29-ago-2026. El catálogo anunciaba los DOCE servicios en los tres
        // mercados. En /en y /us diez de ellos van con `noindex` porque en
        // Estados Unidos solo se venden tres: web, SEO y tiendas online. El
        // schema estaba ofreciendo a Google un catálogo que la propia web pide
        // no indexar, y repartiendo la señal entre doce destinos en vez de tres.
        .filter((o: any) => {
          if (locale === 'es') return true
          const url: string = o?.itemOffered?.url ?? ''
          return (
            url.includes('/servicios/web-development') ||
            url.includes('/servicios/desarrollo-web') ||
            url.includes('/services/web-development') ||
            url.includes('/posicionamiento-seo') ||
            url.includes('/seo-agency') ||
            url.includes('/tiendas-virtuales-lima') ||
            url.includes('/tiendas-online') ||
            url.includes('/ecommerce-development')
          )
        })
    }
  }

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${BASE_URL}/#website`,
    "name": "3R Core",
    "alternateName": "3R Core - Agencia de Marketing Digital",
    "url": BASE_URL,
    "publisher": { "@id": `${BASE_URL}/#organization` },
    "inLanguage": ["es", "en"],
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": `${BASE_URL}/${locale}/blogs?q={search_term_string}`
      },
      "query-input": "required name=search_term_string"
    }
  }

  // 28-ago-2026. El SiteNavigationElement declaraba los NUEVE servicios en los
  // tres mercados. En /en y /us seis de ellos van con `noindex` porque en EE.UU.
  // solo se venden tres (web, SEO y tiendas online): el schema estaba
  // anunciando a Google un catálogo que la propia web pide no indexar, y
  // repartiendo la señal de navegación entre nueve destinos en vez de tres.
  // Es el mismo fallo que se corrigió en los enlaces HTML, un nivel más abajo.
  // 13-sep-2026. Planes de reposicionamiento de 3R Core (Piero Roque): el
  // schema sigue al menú. /en ordena SEO, Web Development y Online Stores y
  // quita la página «Peruvian Agency for U.S. Brands»; /es lleva Google Ads y
  // Posicionamiento SEO al frente y deja en Servicios solo Desarrollo web,
  // Social Media y Branding.
  const navItems = locale === 'en'
    ? [
        { name: "Home", url: `${BASE_URL}/en` },
        { name: "About Us", url: localizedUrl('/nosotros', 'en') },
        { name: "Services", url: localizedUrl('/servicios', 'en') },
        { name: "SEO", url: localizedUrl('/posicionamiento-seo', 'en') },
        { name: "Web Development", url: localizedUrl('/servicios/web-development', 'en') },
        { name: "Online Stores", url: localizedUrl('/tiendas-virtuales-lima', 'en') },
        { name: "Spanish SEO Services", url: `${BASE_URL}/en/spanish-seo-services` },
        { name: "Hispanic Marketing Agency", url: `${BASE_URL}/en/hispanic-marketing-agency` },
        { name: "Bilingual Website Design", url: `${BASE_URL}/en/bilingual-website-design` },
        { name: "SEO for Hispanic Businesses", url: `${BASE_URL}/en/seo-for-hispanic-businesses` },
        { name: "Pricing", url: localizedUrl('/precios', 'en') },
        { name: "Blog", url: `${BASE_URL}/en/blogs` },
        { name: "FAQ", url: localizedUrl('/preguntas', 'en') },
      ]
    : locale === 'us'
    ? [
        { name: "Inicio", url: `${BASE_URL}/us` },
        { name: "Nosotros", url: localizedUrl('/nosotros', 'us') },
        { name: "Servicios", url: localizedUrl('/servicios', 'us') },
        { name: "Diseño y Desarrollo Web", url: localizedUrl('/servicios/web-development', 'us') },
        { name: "Posicionamiento SEO en Español", url: localizedUrl('/posicionamiento-seo', 'us') },
        { name: "Tiendas Online", url: localizedUrl('/tiendas-virtuales-lima', 'us') },
        { name: "Marketing para Negocios Hispanos", url: `${BASE_URL}/us/marketing-para-negocios-hispanos` },
        { name: "Precios", url: localizedUrl('/precios', 'us') },
        { name: "Blog", url: `${BASE_URL}/us/blogs` },
        { name: "Preguntas Frecuentes", url: localizedUrl('/preguntas', 'us') },
      ]
    : [
        { name: "Inicio", url: `${BASE_URL}/es` },
        { name: "Nosotros", url: localizedUrl('/nosotros', 'es') },
        { name: "Google Ads", url: localizedUrl('/servicios/google-ads', 'es') },
        { name: "Posicionamiento SEO", url: localizedUrl('/posicionamiento-seo', 'es') },
        { name: "Servicios", url: localizedUrl('/servicios', 'es') },
        { name: "Desarrollo Web", url: localizedUrl('/servicios/web-development', 'es') },
        { name: "Social Media", url: localizedUrl('/servicios/socialmedia', 'es') },
        { name: "Branding", url: localizedUrl('/servicios/branding', 'es') },
        { name: "Blog", url: `${BASE_URL}/es/blogs` },
        { name: "Preguntas Frecuentes", url: localizedUrl('/preguntas', 'es') },
      ]

  const siteNavigationSchema = navItems.map((item) => ({
    "@context": "https://schema.org",
    "@type": "SiteNavigationElement",
    "name": item.name,
    "url": item.url,
  }))

  return (
    <html lang={locale === 'us' ? 'es-US' : locale === 'es' ? 'es-PE' : 'en-US'}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify([organizationSchema, websiteSchema, ...siteNavigationSchema]) }}
        />
        {/* 3-nov-2026. Igual que flamacreators.com: el <head> anuncia el resumen
            para IA (llms.txt) y el RSS del blog, para que los rastreadores los
            encuentren sin adivinar la ruta. */}
        <link rel="alternate" type="text/plain" title="Resumen para IA (llms.txt)" href="/llms.txt" />
        <link rel="alternate" type="application/rss+xml" title="Blog de 3R Core" href="/feed.xml" />
      </head>
      <ReactLenis root options={lenisOptions}>
        <body className={`${poppins.className} text-white`} suppressHydrationWarning={true}>
          <div className="noise-overlay" />
          <ParticlesBackground />
          <NextIntlClientProvider locale={locale} messages={clientMessages}>
            <Navbar />
            <main className="flex flex-col relative z-10">
              <div className="noise-global" />
              {children}
            </main>
            <Footer />
            <CookieBanner />
            {/* Botón flotante de WhatsApp GLOBAL (con medición whatsapp_click).
                Se monta una sola vez aquí para cubrir TODAS las páginas —
                incluidos los 135 blogs y /tiendas-virtuales-lima, donde vive el
                tráfico orgánico y antes no había ninguna vía de contacto. */}
            <WhatsAppBtn />
            {/* Intercepta CUALQUIER clic a WhatsApp del sitio (enlaces y
                botones, incluidos los añadidos dinámicamente) y pide nombre +
                WhatsApp ANTES de abrir el chat. Ver el comentario del
                componente para el porqué. */}
            <WhatsAppLeadGate />
            {/* Después de cada formulario (contacto o WhatsApp): Calendly de
                Karla o Mafer según el servicio, y la cita al CRM (lib/agenda.ts). */}
            <AgendaCalendly />
            <AttributionCapture />
            <WTrack />
            {/* Cursor con los colores de 3R Core (solo con mouse) */}
            <CustomCursor />
          </NextIntlClientProvider>
          <noscript>
            <iframe
              src="https://www.googletagmanager.com/ns.html?id=GTM-54VJ6F97"
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
          <Script
            id="gtm"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','GTM-54VJ6F97');`
            }}
          />
          <Script
            id="ga4-loader"
            strategy="afterInteractive"
            src="https://www.googletagmanager.com/gtag/js?id=G-SQBPMGH3BM"
          />
          <Script
            id="ga4-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-SQBPMGH3BM');`
            }}
          />
        </body>
      </ReactLenis>
    </html>
  );
}
