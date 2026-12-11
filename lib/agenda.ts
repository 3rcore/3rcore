/**
 * 11-dic-2026. Paso de agenda después de un formulario (contacto o WhatsApp).
 *
 * Cada formulario, cuando su envío terminó, llama a `abrirAgenda()` con lo que
 * le devolvió /api/contact o /api/wa-lead (`agenda`: con quién agendar y el id
 * firmado del lead). El modal global (components/global/AgendaCalendly.tsx)
 * muestra el Calendly de Karla (web, tiendas, SEO) o de Mafer (social media,
 * branding) con el nombre y el correo ya puestos. Al agendar, la cita se guarda
 * en el CRM (vía /api/agenda) y el lead pasa a «Agendado».
 *
 * `despues` es lo que el formulario hacía antes (abrir WhatsApp): se ejecuta
 * con un clic dentro del modal («Continuar a WhatsApp»), así el navegador no
 * lo bloquea como ventana emergente. Si el modal no está montado en la página,
 * `despues` se ejecuta enseguida y todo sigue como antes.
 */

export type QuienAgenda = 'karla' | 'mafer';

export interface AgendaRespuesta {
  quien: QuienAgenda;
  url: string;
  lead?: number;
  firma?: string;
}

export interface PedidoAgenda {
  /** Lo que devolvió la API del formulario (`json.agenda`). */
  agenda?: AgendaRespuesta | null;
  /** Por si la API no respondió: se decide con el servicio (mismas reglas que el servidor). */
  servicio?: string;
  nombre?: string;
  email?: string;
  telefono?: string;
  /** Texto para la pregunta de Calendly «¿algo que debamos saber?» (servicio, mensaje…). */
  resumen?: string;
  /** Acción que sigue al agendar u omitir (p. ej. abrir WhatsApp). */
  despues?: () => void;
  /** Texto del botón que ejecuta `despues` (por defecto «Continuar a WhatsApp»). */
  despuesTexto?: string;
}

export const EVENTO_AGENDA = '3r:agenda';

const CALENDLY: Record<QuienAgenda, string> = {
  karla: 'https://calendly.com/karla-toscano-3rcore/30min',
  mafer: 'https://calendly.com/mafer-tafur-3rcore/30min',
};

/** Copia en el navegador de lib/correo-rutas.ts → quienAgenda (por si la API no respondió). */
export function quienAgendaCliente(servicio?: string | null): QuienAgenda {
  const s = String(servicio ?? '').toLowerCase();
  if (s === 'social media ads' || s === 'branding') return 'mafer';
  if (/web|tienda|landing|ecommerce|e-commerce|seo|sem\b|google/.test(s)) return 'karla';
  if (/brand|marca|logo|social|redes|ads|meta|tiktok|ugc|contenido/.test(s)) return 'mafer';
  return 'karla';
}

export function completarAgenda(p: PedidoAgenda): AgendaRespuesta {
  if (p.agenda && (p.agenda.quien === 'karla' || p.agenda.quien === 'mafer')) {
    return { ...p.agenda, url: CALENDLY[p.agenda.quien] };
  }
  const quien = quienAgendaCliente(p.servicio);
  return { quien, url: CALENDLY[quien] };
}

/** Abre el modal de Calendly. Devuelve false si no está montado (y entonces ya corrió `despues`). */
export function abrirAgenda(p: PedidoAgenda): boolean {
  if (typeof window === 'undefined') return false;
  if (!(window as any).__agenda3r) {
    p.despues?.();
    return false;
  }
  window.dispatchEvent(new CustomEvent<PedidoAgenda>(EVENTO_AGENDA, { detail: p }));
  return true;
}

/** Lee `agenda` de la respuesta de /api/contact o /api/wa-lead sin romper si no es JSON. */
export async function leerAgenda(r: Response | null | undefined): Promise<AgendaRespuesta | null> {
  if (!r) return null;
  try {
    const d = await r.clone().json();
    return d && typeof d === 'object' && d.agenda ? (d.agenda as AgendaRespuesta) : null;
  } catch {
    return null;
  }
}
