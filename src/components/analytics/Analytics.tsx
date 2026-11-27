// Google Analytics 4 with consent. Lazily loaded by App only when content/site.json → analytics.ga4MeasurementId is
// set, and only after hydration. Nothing is requested from Google until the visitor presses "Accept".
//
// - choice is remembered in localStorage ("ff_consent": "granted" | "denied"); the footer can reopen the bar
// - on accept: gtag.js is injected (Consent Mode v2: ads denied, analytics granted), then events flow through
//   the `track()` facade (src/analytics/track.ts)
// - on later reject: consent is updated to denied, the facade is disconnected and the _ga cookies are removed
import { AnimatePresence, m } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { readSource } from '../../analytics/source'
import { CONSENT_OPEN_EVENT, currentPath, setAnalyticsSink, track } from '../../analytics/track'
import { useCommon } from '../../i18n/copy'
import { useRoute } from '../../i18n/locale'
import { EASE_OUT } from '../../lib'
import { headFor } from '../../seo/head'
import s from './ConsentBar.module.scss'

type Consent = 'granted' | 'denied'
const STORAGE_KEY = 'ff_consent'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

function readConsent(): Consent | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === 'granted' || v === 'denied' ? v : null
  } catch {
    return null
  }
}

function storeConsent(v: Consent) {
  try {
    localStorage.setItem(STORAGE_KEY, v)
  } catch {
    /* private mode: the choice lasts for this page load */
  }
}

/** Query parameters that may reach GA: campaign tags and ad click ids. Anything else (newsletter ids, e-mail
 *  addresses in links, tokens) is dropped, and so is the #fragment. */
const KEEP_PARAM = /^(utm_[a-z_]+|gclid|gbraid|wbraid|fbclid)$/i

/** The current URL as sent to GA (page_location). */
function safeLocation(): string {
  const url = new URL(window.location.href)
  for (const k of [...url.searchParams.keys()]) if (!KEEP_PARAM.test(k)) url.searchParams.delete(k)
  url.hash = ''
  return url.toString()
}

/** Injects gtag.js once. First-touch campaign data from this session is passed on, so GA attributes the visit
 *  correctly even when consent is given on a later page than the landing page. */
function loadGtag(id: string) {
  if (window.gtag) {
    window.gtag('consent', 'update', { analytics_storage: 'granted' })
    return
  }
  window.dataLayer = window.dataLayer ?? []
  window.gtag = function gtag() {
    // gtag.js expects the `arguments` object itself
    // oxlint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  const gtag = window.gtag
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' })
  gtag('js', new Date())
  const src = readSource()
  const campaign = Object.fromEntries(
    (
      [
        ['campaign_source', src.utm_source],
        ['campaign_medium', src.utm_medium],
        ['campaign_name', src.utm_campaign],
        ['campaign_term', src.utm_term],
        ['campaign_content', src.utm_content],
      ] as const
    ).filter(([, v]) => v),
  )
  // page_location here (and `set` on every page view) so that gtag never falls back to the raw document URL
  gtag('config', id, { send_page_view: false, page_location: safeLocation(), ...campaign })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`
  document.head.appendChild(script)
}

/** Removes GA cookies (_ga, _ga_<id>) on this host and its parent domains. */
function clearGaCookies() {
  const names = document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga(_|$)/.test(n))
  const parts = location.hostname.split('.')
  const domains = parts.map((_, i) => parts.slice(i).join('.')).filter((d) => d.includes('.'))
  for (const n of names) {
    document.cookie = `${n}=; Max-Age=0; path=/`
    for (const d of domains) document.cookie = `${n}=; Max-Age=0; path=/; domain=.${d}`
  }
}

export default function Analytics({ id }: { id: string }) {
  const t = useCommon().consent
  const route = useRoute()
  const { pathname } = useLocation()
  // Mounted only on the client after hydration, so reading storage during the first render is safe
  const [consent, setConsent] = useState<Consent | null>(readConsent)
  const [open, setOpen] = useState(consent === null)
  const granted = consent === 'granted'
  const barRef = useRef<HTMLDivElement>(null)
  const focusBar = useRef(false)
  const lastUrl = useRef<string | undefined>(undefined)

  // Connect / disconnect the track() facade
  useEffect(() => {
    if (!granted) return
    loadGtag(id)
    setAnalyticsSink((name, params) => window.gtag?.('event', name, params))
    return () => {
      setAnalyticsSink(undefined)
      window.gtag?.('consent', 'update', { analytics_storage: 'denied' })
    }
  }, [granted, id])

  // page_view: on consent (for the current page) and on every client-side navigation
  const { id: routeId, locale } = route
  useEffect(() => {
    if (!granted) return
    const url = safeLocation()
    // also for the events that follow (generate_lead, phone_click…): gtag would otherwise send the raw URL
    window.gtag?.('set', { page_location: url })
    track('page_view', {
      page_path: pathname,
      page_title: headFor({ id: routeId, locale }).title,
      page_location: url,
      site_language: locale,
      // after the first view, the referrer is the previous page of this site
      ...(lastUrl.current ? { page_referrer: lastUrl.current } : {}),
    })
    lastUrl.current = url
  }, [granted, pathname, routeId, locale])

  // Clicks on tel: / mailto: links anywhere on the site (one delegated listener)
  useEffect(() => {
    if (!granted) return
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="tel:"], a[href^="mailto:"]')
      if (!a) return
      // without the query string: a prepared mailto body may contain the visitor's own message
      const href = (a.getAttribute('href') ?? '').split('?')[0]
      const params = { link_url: href, page_path: currentPath() }
      if (href.startsWith('tel:')) track('phone_click', params)
      else track('email_click', params)
    }
    document.addEventListener('click', onClick, { capture: true })
    return () => document.removeEventListener('click', onClick, { capture: true })
  }, [granted])

  // Footer "Cookie settings"
  useEffect(() => {
    const reopen = () => {
      focusBar.current = true
      setOpen(true)
    }
    window.addEventListener(CONSENT_OPEN_EVENT, reopen)
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, reopen)
  }, [])

  // Reopened from the footer: move focus into the bar so keyboard users land on the choice
  useEffect(() => {
    if (open && focusBar.current) {
      focusBar.current = false
      barRef.current?.querySelector('button')?.focus({ preventScroll: true })
    }
  }, [open])

  const choose = (v: Consent) => {
    storeConsent(v)
    if (v === 'denied' && consent === 'granted') clearGaCookies()
    setConsent(v)
    setOpen(false)
  }

  return (
    <AnimatePresence>
      {open && (
        <m.div
          ref={barRef}
          className={s.bar}
          role="region"
          aria-label={t.label}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
        >
          <p className={s.title}>{t.title}</p>
          <p className={s.text}>{t.text}</p>
          <div className={s.actions}>
            <button type="button" className={s.accept} onClick={() => choose('granted')}>
              {t.accept}
            </button>
            <button type="button" className={s.reject} onClick={() => choose('denied')}>
              {t.reject}
            </button>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  )
}
