import { NextResponse } from 'next/server';
import { firmaValida } from '@/lib/agenda-servidor';
import { nombreDeAgenda, type QuienAgenda } from '@/lib/correo-rutas';
import { registrarCitaEnCrm } from '@/lib/crm-lead';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 11-dic-2026. La persona terminó de agendar en el Calendly embebido (modal
// AgendaCalendly): el navegador recibe de Calendly solo las URIs del evento y
// del invitado. Aquí se completan con la API de Calendly (fecha, hora, enlaces
// para reprogramar/cancelar) y se guarda la cita en el CRM: el lead pasa a
// «Agendado» con la fecha de la cita y el recordatorio de la llamada.
//
// La API de Calendly necesita el token personal de cada cuenta:
//   CALENDLY_TOKEN_KARLA, CALENDLY_TOKEN_MAFER  (Calendly → Integraciones → API y webhooks)
// Sin token, la cita igual entra al CRM como «Agendado», pero sin la hora
// (queda en la nota: «ver la hora en Calendly»).

const URI_EVENTO = /^https:\/\/api\.calendly\.com\/scheduled_events\/[A-Za-z0-9-]{8,64}$/;
const URI_INVITADO = /^https:\/\/api\.calendly\.com\/scheduled_events\/[A-Za-z0-9-]{8,64}\/invitees\/[A-Za-z0-9-]{8,64}$/;

const txt = (v: unknown, max: number): string | null =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;

function tokenDe(quien: QuienAgenda): string | null {
  const t = quien === 'mafer' ? process.env.CALENDLY_TOKEN_MAFER : process.env.CALENDLY_TOKEN_KARLA;
  return t && t.length > 20 ? t : null;
}

async function leerCalendly(uri: string, token: string): Promise<any | null> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(uri, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      signal: ctl.signal,
      cache: 'no-store',
    });
    if (!r.ok) {
      console.error('Calendly API', r.status, uri);
      return null;
    }
    const d = await r.json().catch(() => null);
    return d?.resource ?? null;
  } catch (e) {
    console.error('Calendly API: fallo', uri, e);
    return null;
  } finally {
    clearTimeout(t);
  }
}

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'json_invalido' }, { status: 400 });
  }

  const quien: QuienAgenda = body?.quien === 'mafer' ? 'mafer' : 'karla';
  const eventoUri = txt(body?.evento, 300);
  const invitadoUri = txt(body?.invitado, 400);
  if (!eventoUri || !invitadoUri || !URI_EVENTO.test(eventoUri) || !URI_INVITADO.test(invitadoUri) || !invitadoUri.startsWith(eventoUri + '/')) {
    return NextResponse.json({ ok: false, error: 'cita_invalida' }, { status: 400 });
  }

  // El id del lead solo se usa si viene con la firma que le dio el servidor.
  const leadId = firmaValida(body?.lead, body?.firma) ? (body.lead as number) : null;

  let verificada = false;
  let inicio: string | null = null;
  let fin: string | null = null;
  let eventoNombre: string | null = null;
  let reunionUrl: string | null = null;
  let cancelarUrl: string | null = null;
  let reprogramarUrl: string | null = null;
  let nombre = txt(body?.nombre, 160);
  let email = txt(body?.email, 190);

  const token = tokenDe(quien);
  if (token) {
    const [evento, invitado] = await Promise.all([leerCalendly(eventoUri, token), leerCalendly(invitadoUri, token)]);
    if (evento && invitado) {
      verificada = true;
      inicio = txt(evento.start_time, 40);
      fin = txt(evento.end_time, 40);
      eventoNombre = txt(evento.name, 160);
      reunionUrl = txt(evento.location?.join_url, 500);
      cancelarUrl = txt(invitado.cancel_url, 500);
      reprogramarUrl = txt(invitado.reschedule_url, 500);
      // lo que la persona escribió en Calendly manda sobre lo del formulario
      nombre = txt(invitado.name, 160) ?? nombre;
      email = txt(invitado.email, 190) ?? email;
    } else {
      // Token puesto pero la cita no se pudo leer (otra cuenta, token vencido…): se guarda sin verificar.
      console.error('Cita de Calendly sin verificar', quien, invitadoUri);
    }
  }

  const id = await registrarCitaEnCrm({
    lead_id: leadId,
    responsable: nombreDeAgenda(quien),
    verificada,
    inicio,
    fin,
    evento_uri: eventoUri,
    invitado_uri: invitadoUri,
    evento_nombre: eventoNombre,
    reunion_url: reunionUrl,
    cancelar_url: cancelarUrl,
    reprogramar_url: reprogramarUrl,
    nombre,
    email,
    telefono: txt(body?.telefono, 40),
    servicio: txt(body?.servicio, 160),
    origen: txt(body?.origen, 300),
  });

  return NextResponse.json({ ok: id !== null, inicio, fin, reunion_url: reunionUrl });
}
