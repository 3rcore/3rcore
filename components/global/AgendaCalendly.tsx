'use client'

/**
 * AgendaCalendly — modal global con el Calendly de quien atiende el lead.
 * Lo abre cualquier formulario con `abrirAgenda()` (lib/agenda.ts) cuando su
 * envío terminó. Se monta una vez en app/[locale]/layout.tsx y en
 * app/(landing)/layout.tsx.
 *
 * Calendly va en un iframe propio (sin su widget.js): con `embed_domain` y
 * `embed_type=Inline` la página de Calendly avisa por postMessage al reservar
 * (`calendly.event_scheduled`, con las URIs del evento y del invitado). Esas
 * URIs se mandan a /api/agenda, que lee la cita en la API de Calendly y la
 * guarda en el CRM.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { EVENTO_AGENDA, completarAgenda, type AgendaRespuesta, type PedidoAgenda } from '@/lib/agenda'

const NOMBRES = { karla: 'Karla Toscano', mafer: 'Mafer Tafur' } as const

const COPY = {
  es: {
    titulo: (n: string) => `Agenda tu reunión con ${n}`,
    sub: 'Elige el día y la hora que te acomoden: la reunión queda en su calendario y te llega la confirmación por correo.',
    cerrar: 'Cerrar',
    guardando: 'Guardando tu reunión…',
    listo: '¡Reunión agendada!',
    listoSub: (n: string) => `${n} te espera. Te llegó la confirmación por correo, con el enlace para reprogramar si lo necesitas.`,
    continuarWa: 'Continuar a WhatsApp',
  },
  en: {
    titulo: (n: string) => `Book your meeting with ${n}`,
    sub: 'Pick a day and time that works for you: it goes straight to the calendar and you will get an email confirmation.',
    cerrar: 'Close',
    guardando: 'Saving your meeting…',
    listo: 'Meeting booked!',
    listoSub: (n: string) => `${n} will be there. Check your email for the confirmation and the reschedule link.`,
    continuarWa: 'Continue to WhatsApp',
  },
} as const

type Paso = 'eligiendo' | 'guardando' | 'listo'

function urlCalendly(a: AgendaRespuesta, p: PedidoAgenda): string {
  const u = new URL(a.url)
  const q = u.searchParams
  q.set('embed_domain', window.location.host)
  q.set('embed_type', 'Inline')
  q.set('hide_gdpr_banner', '1')
  // Colores de marca (Calendly los aplica en los planes que lo permiten).
  q.set('primary_color', 'e61a80')
  if (p.nombre) q.set('name', p.nombre.slice(0, 120))
  if (p.email) q.set('email', p.email.slice(0, 190))
  // a1 = primera pregunta del evento («¿algo que nos ayude a preparar la reunión?»)
  const a1 = [p.resumen, p.telefono ? `WhatsApp: ${p.telefono}` : ''].filter(Boolean).join(' · ')
  if (a1) q.set('a1', a1.slice(0, 900))
  // Quedan guardados en la reserva de Calendly: de qué página y de qué lead vino.
  q.set('utm_source', '3rcore.com')
  q.set('utm_medium', 'formulario')
  q.set('utm_campaign', window.location.pathname.slice(0, 120))
  if (a.lead) q.set('utm_content', `lead-${a.lead}`)
  return u.toString()
}

function formatoFecha(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-PE', {
      weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return ''
  }
}

export default function AgendaCalendly() {
  // Sin next-intl: el modal también vive en la landing de Ads, que no tiene su proveedor.
  const [locale, setLocale] = useState('es')
  const t = COPY[locale === 'en' ? 'en' : 'es']
  const [pedido, setPedido] = useState<PedidoAgenda | null>(null)
  const [paso, setPaso] = useState<Paso>('eligiendo')
  const [fecha, setFecha] = useState('')
  const enviado = useRef(false)
  const pasoRef = useRef<Paso>('eligiendo')
  pasoRef.current = paso

  const agenda = useMemo(() => (pedido ? completarAgenda(pedido) : null), [pedido])
  const src = useMemo(() => (agenda && pedido ? urlCalendly(agenda, pedido) : ''), [agenda, pedido])
  const nombre = agenda ? NOMBRES[agenda.quien] : ''

  useEffect(() => {
    ;(window as any).__agenda3r = true
    const abrir = (e: Event) => {
      const p = (e as CustomEvent<PedidoAgenda>).detail
      if (!p) return
      enviado.current = false
      setLocale(/^\/(en|us)(\/|$)/.test(window.location.pathname) ? 'en' : 'es')
      setFecha('')
      setPaso('eligiendo')
      setPedido(p)
    }
    window.addEventListener(EVENTO_AGENDA, abrir)
    return () => {
      ;(window as any).__agenda3r = false
      window.removeEventListener(EVENTO_AGENDA, abrir)
    }
  }, [])

  // Aviso de Calendly al terminar la reserva.
  useEffect(() => {
    if (!pedido || !agenda) return
    const onMsg = async (e: MessageEvent) => {
      if (e.origin !== 'https://calendly.com') return
      const d = e.data as { event?: string; payload?: any } | null
      if (!d || d.event !== 'calendly.event_scheduled' || enviado.current) return
      enviado.current = true
      setPaso('guardando')
      try {
        ;(window as any).dataLayer = (window as any).dataLayer || []
        ;(window as any).dataLayer.push({ event: 'calendly_agendado', agenda_quien: agenda.quien, page_path: window.location.pathname })
      } catch {}
      try {
        const r = await fetch('/api/agenda', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({
            quien: agenda.quien,
            lead: agenda.lead,
            firma: agenda.firma,
            evento: d.payload?.event?.uri,
            invitado: d.payload?.invitee?.uri,
            nombre: pedido.nombre,
            email: pedido.email,
            telefono: pedido.telefono,
            servicio: pedido.servicio,
            origen: window.location.pathname,
          }),
        })
        const j = await r.json().catch(() => null)
        if (j?.inicio) setFecha(formatoFecha(j.inicio, locale))
      } catch {
        /* la reserva ya quedó en Calendly; el CRM es best-effort */
      }
      setPaso('listo')
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [pedido, agenda, locale])

  // Escape cierra (igual que la X).
  useEffect(() => {
    if (!pedido) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') terminar() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido])

  /**
   * Cierra el modal. Agendar es obligatorio: lo que sigue (abrir WhatsApp) solo
   * se hace con la reunión ya agendada, y siempre desde un clic.
   */
  function terminar() {
    const despues = pasoRef.current === 'listo' ? pedido?.despues : undefined
    setPedido(null)
    despues?.()
  }

  if (!pedido || !agenda) return null

  const textoSeguir = pedido.despuesTexto ?? (pedido.despues ? t.continuarWa : t.cerrar)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.titulo(nombre)}
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => { if (e.target === e.currentTarget && paso === 'listo') terminar() }}
    >
      <div className="relative flex flex-col w-full h-full sm:h-[min(860px,94vh)] sm:max-w-[1040px] sm:rounded-2xl border border-white/15 bg-[#150318] shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-5 sm:px-7 pt-5 pb-3">
          <div>
            <h2 className="text-white font-semibold text-lg sm:text-xl">{t.titulo(nombre)}</h2>
            {paso === 'eligiendo' && <p className="text-white/60 text-sm mt-1 max-w-2xl">{t.sub}</p>}
          </div>
          <button
            type="button"
            onClick={terminar}
            aria-label={t.cerrar}
            className="text-white/50 hover:text-white transition shrink-0"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {paso === 'listo' ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6 gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#FF2E88] to-[#A854F7] flex items-center justify-center">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            </div>
            <h3 className="text-white text-2xl font-semibold">{t.listo}</h3>
            {fecha && <p className="text-[#FF8BB3] text-lg capitalize">{fecha}</p>}
            <p className="text-white/70 max-w-md">{t.listoSub(nombre)}</p>
            <button
              type="button"
              onClick={terminar}
              className="mt-2 rounded-full px-8 py-3 bg-gradient-to-r from-[#FF2E88] to-[#A854F7] text-white font-semibold hover:brightness-110 transition"
            >
              {textoSeguir}
            </button>
          </div>
        ) : (
          <>
            <div className="relative flex-1 bg-white">
              <iframe
                key={src}
                src={src}
                title={t.titulo(nombre)}
                className="absolute inset-0 w-full h-full"
                style={{ border: 0 }}
              />
              {paso === 'guardando' && (
                <div className="absolute inset-0 bg-[#150318]/85 flex items-center justify-center text-white">{t.guardando}</div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
