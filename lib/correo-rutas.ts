// 23-nov-2026. Reparto del formulario de contacto según el servicio elegido.
// Cada lead va a la responsable del área, con copia a Alejandro y Piero.
// Para cambiar quién recibe qué, se edita solo este archivo.

export interface Responsable {
  nombre: string;
  email: string;
}

export const EQUIPO = {
  karla: { nombre: 'Karla Toscano', email: 'karla.toscano@3rcore.com' },
  mafer: { nombre: 'Mafer Tafur', email: 'mafer.tafur@3rcore.com' },
  alejandro: { nombre: 'Alejandro Roque', email: 'alejandro.roque@3rcore.com' },
  piero: { nombre: 'Piero Roque', email: 'piero.roque@3rcore.com' },
} satisfies Record<string, Responsable>;

export interface Destinatarios {
  responsable: Responsable;
  para: string[];
  copia: string[];
}

// Valores exactos del <select> de components/layout/ContactForm.tsx (SERVICIOS).
const AREA_WEB_SEO = ['Desarrollo web y tiendas virtuales', 'Google SEO / SEM'];
const AREA_SOCIAL_BRANDING = ['Social media ADS', 'Branding'];

// 11-dic-2026. Agenda de Calendly de cada responsable: después de un formulario
// (contacto o WhatsApp) la persona elige día y hora con quien le corresponde.
export type QuienAgenda = 'karla' | 'mafer';
export const CALENDLY: Record<QuienAgenda, string> = {
  karla: 'https://calendly.com/karla-toscano-3rcore/30min',
  mafer: 'https://calendly.com/mafer-tafur-3rcore/30min',
};

/**
 * Con quién agenda según el servicio. Los formularios de WhatsApp mandan textos
 * libres («Cotizador: Tienda virtual + SEO», «Servicio: Branding · …»), así que
 * se busca por palabras, en el mismo orden que el área del CRM
 * (crm-3rcore/…/_lib/seguimiento.php): web → SEO/Google → branding → redes/ads.
 * Sin servicio o «Otro» → Karla.
 */
export function quienAgenda(servicio: string | undefined | null): QuienAgenda {
  const s = String(servicio ?? '').toLowerCase();
  if (AREA_WEB_SEO.some((x) => s === x.toLowerCase())) return 'karla';
  if (AREA_SOCIAL_BRANDING.some((x) => s === x.toLowerCase())) return 'mafer';
  if (/web|tienda|landing|ecommerce|e-commerce|seo|sem\b|google/.test(s)) return 'karla';
  if (/brand|marca|logo|social|redes|ads|meta|tiktok|ugc|contenido/.test(s)) return 'mafer';
  return 'karla';
}

export function nombreDeAgenda(q: QuienAgenda): string {
  return q === 'mafer' ? EQUIPO.mafer.nombre : EQUIPO.karla.nombre;
}

/** Para quién va el correo interno del formulario de contacto. */
export function destinatariosContacto(servicio: string | undefined | null): Destinatarios {
  const s = String(servicio ?? '').trim();
  const copia = [EQUIPO.alejandro.email, EQUIPO.piero.email];
  if (AREA_WEB_SEO.includes(s)) return { responsable: EQUIPO.karla, para: [EQUIPO.karla.email], copia };
  if (AREA_SOCIAL_BRANDING.includes(s)) return { responsable: EQUIPO.mafer, para: [EQUIPO.mafer.email], copia };
  // Sin servicio (p. ej. el formulario del blog): como hasta ahora, a Alejandro, con copia a Piero.
  return { responsable: EQUIPO.alejandro, para: [EQUIPO.alejandro.email], copia: [EQUIPO.piero.email] };
}
