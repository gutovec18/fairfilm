// Where did this visitor come from? Captured once per browser session (first touch) and attached to the enquiry,
// so every enquiry says which campaign / site / page brought it in, with or without analytics consent.
//
// Privacy: sessionStorage only (gone when the tab/browser session ends), first-party, never sent anywhere except
// inside the enquiry the visitor sends themselves. No identifiers: click ids (gclid/fbclid) are stored as
// "present" only, the referrer as a host name only, pages as paths without query strings.
// SSR-safe: nothing touches `window` at import time.

const KEY = 'ff_source'
const PAGES_KEY = 'ff_pages'
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const
const MAX = 100 // GA4 parameter values are capped at 100 characters; keep stored values short in general

export type UtmKey = (typeof UTM)[number]

export type VisitSource = Partial<Record<UtmKey, string>> & {
  /** Arrived via a Google Ads click (gclid / gbraid / wbraid present) */
  gclid?: boolean
  /** Arrived via a Meta (Facebook/Instagram) ad or link (fbclid present) */
  fbclid?: boolean
  /** External referrer host, e.g. "www.google.com" ("" = direct / unknown) */
  referrer: string
  /** First page of the session (path) */
  landing: string
}

type Pages = { cur?: string; prev?: string }

function read<T>(key: string): T | undefined {
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : undefined
  } catch {
    return undefined
  }
}

function write(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage disabled / full: the enquiry simply carries less context */
  }
}

const clip = (v: string) => v.trim().slice(0, MAX)

/** Call once on app start. Stores the first-touch source of this session; later calls are no-ops. */
export function captureSource() {
  if (typeof window === 'undefined' || read<VisitSource>(KEY)) return
  const url = new URL(window.location.href)
  const q = url.searchParams
  const src: VisitSource = { referrer: '', landing: url.pathname }
  for (const k of UTM) {
    const v = q.get(k)
    if (v?.trim()) src[k] = clip(v)
  }
  if (q.has('gclid') || q.has('gbraid') || q.has('wbraid')) src.gclid = true
  if (q.has('fbclid')) src.fbclid = true
  try {
    const ref = document.referrer ? new URL(document.referrer) : undefined
    if (ref && ref.host !== url.host && /^https?:$/.test(ref.protocol)) src.referrer = ref.host
  } catch {
    /* malformed referrer */
  }
  write(KEY, src)
}

/** Call on every page view (path only). Remembers the previous page, i.e. where the visitor opened the form from. */
export function notePage(path: string) {
  if (typeof window === 'undefined') return
  const p = read<Pages>(PAGES_KEY) ?? {}
  if (p.cur === path) return // reload of the same page
  write(PAGES_KEY, { prev: p.cur, cur: path } satisfies Pages)
}

export type EnquirySource = VisitSource & {
  /** Page the visitor was on before the contact form ("" = they landed on the form directly) */
  formFrom: string
}

/** Read at submit time. */
export function readSource(): EnquirySource {
  const src = read<VisitSource>(KEY) ?? { referrer: '', landing: typeof location === 'undefined' ? '' : location.pathname }
  const pages = read<Pages>(PAGES_KEY)
  return { ...src, formFrom: pages?.prev ?? '' }
}

/** The source as flat form fields (for the POST body and analytics). Empty values are left out. */
export function sourceFields(src: EnquirySource): Record<string, string> {
  const out: Record<string, string> = {}
  for (const k of UTM) if (src[k]) out[k] = src[k]
  const clicks = [src.gclid && 'gclid', src.fbclid && 'fbclid'].filter(Boolean).join(', ')
  if (clicks) out.ad_click = clicks
  if (src.referrer) out.referrer = src.referrer
  if (src.landing) out.landing_page = src.landing
  if (src.formFrom) out.form_from = src.formFrom
  return out
}
