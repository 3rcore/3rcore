import { createHmac, timingSafeEqual } from 'crypto';
import { CALENDLY, quienAgenda, type QuienAgenda } from '@/lib/correo-rutas';

// 11-dic-2026. Paso de agenda (Calendly) después de los formularios.
// /api/contact y /api/wa-lead devuelven al navegador con quién agendar y el id
// del lead en el CRM, firmado: así /api/agenda solo marca como «Agendado» el
// lead que de verdad acaba de enviar esa persona, no cualquier id inventado.

/** Lo que recibe el navegador para abrir el Calendly que corresponde. */
export interface AgendaPublica {
  quien: QuienAgenda;
  url: string;
  lead?: number;
  firma?: string;
}

function secreto(): string | null {
  const s = process.env.CRM_INGEST_KEY;
  return s && s.length >= 24 ? s : null;
}

export function firmarLead(id: number): string | undefined {
  const s = secreto();
  if (!s) return undefined;
  return createHmac('sha256', s).update(`agenda:${id}`).digest('base64url').slice(0, 32);
}

export function firmaValida(id: unknown, firma: unknown): id is number {
  if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0 || typeof firma !== 'string') return false;
  const esperada = firmarLead(id);
  if (!esperada || esperada.length !== firma.length) return false;
  return timingSafeEqual(Buffer.from(esperada), Buffer.from(firma));
}

export function agendaPara(servicio: string | undefined | null, leadId: number | null): AgendaPublica {
  const quien = quienAgenda(servicio);
  const out: AgendaPublica = { quien, url: CALENDLY[quien] };
  if (leadId) {
    out.lead = leadId;
    out.firma = firmarLead(leadId);
  }
  return out;
}
