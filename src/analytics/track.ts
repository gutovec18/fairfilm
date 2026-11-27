// Tiny, always-bundled analytics facade. Components call `track()`; nothing happens unless analytics is configured
// (content/site.json → analytics.ga4MeasurementId) AND the visitor has accepted it, in which case the lazily loaded
// analytics chunk (src/components/analytics/Analytics.tsx) registers a sink. Events before consent are dropped.

export type AnalyticsEvents = {
  page_view: { page_path: string; page_title: string; page_location: string; page_referrer?: string; site_language: string }
  /** An enquiry was sent (method "form") or handed over to the visitor's mail app (method "mailto") */
  generate_lead: { method: 'form' | 'mailto'; interest: string; site_language: string } & Record<string, string>
  phone_click: { link_url: string; page_path: string }
  email_click: { link_url: string; page_path: string }
  video_start: { video_title: string; video_url: string; video_provider: 'self'; page_path: string }
}
export type AnalyticsEventName = keyof AnalyticsEvents

type Sink = <K extends AnalyticsEventName>(name: K, params: AnalyticsEvents[K]) => void

let sink: Sink | undefined

/** Registered by the analytics chunk once gtag is loaded with consent; `undefined` when consent is withdrawn. */
export function setAnalyticsSink(next: Sink | undefined) {
  sink = next
}

export function track<K extends AnalyticsEventName>(name: K, params: AnalyticsEvents[K]) {
  sink?.(name, params)
}

/** Window event that re-opens the consent bar (footer "Cookie settings"). */
export const CONSENT_OPEN_EVENT = 'ff:consent-open'
export const openConsentSettings = () => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))

/** Path of the current page, for event parameters (SSR-safe). */
export const currentPath = () => (typeof location === 'undefined' ? '' : location.pathname)
