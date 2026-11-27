import { AnimatePresence, LazyMotion, m, MotionConfig, useIsPresent } from 'motion/react'
import { Component, createElement, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Navigate, useLocation, useNavigationType } from 'react-router-dom'
import { captureSource, notePage } from './analytics/source'
import { Shutter } from './components/layout/Effects'
import { Footer } from './components/layout/Footer'
import { Header } from './components/layout/Header'
import { site } from './data/site'
import { useCommon } from './i18n/copy'
import { RouteContext } from './i18n/locale'
import { isLocale, pagePath, resolveAlias, resolveRoute, type Route } from './i18n/pages'
import { afterLoadIdle } from './lib'
import { pageComponent, prefetchPages } from './pages/registry'
import { applyHead, headFor } from './seo/head'

// GA4 + consent bar: its own chunk, loaded only when a measurement id is configured (content/site.json)
const GA4_ID = site.analytics.ga4MeasurementId.trim()
const Analytics = lazy(() => import('./components/analytics/Analytics'))

// Lightweight `m` components everywhere; the animation engine loads in its own chunk after first paint.
const loadMotionFeatures = () => import('./motionFeatures').then((mod) => mod.default)

/** Unknown URLs: render the 404 in the language the (server-rendered) document is in, so hydration matches. */
function documentLocale() {
  if (typeof document === 'undefined') return undefined
  const lang = document.documentElement.lang
  return isLocale(lang) ? lang : undefined
}

export default function App() {
  const location = useLocation()
  const route = resolveRoute(location.pathname, documentLocale())
  const alias = resolveAlias(location.pathname)

  // The very first page shouldn't play the enter-shutter (only client-side navigations do)
  const [firstKey] = useState(location.key)

  // <title>, meta, canonical, hreflang, JSON-LD on client-side navigation (the prerendered HTML already has them)
  const { id, locale } = route
  useEffect(() => {
    applyHead(headFor({ id, locale }))
  }, [id, locale])

  // Enquiry source (src/analytics/source.ts): first-touch campaign/referrer of this session, and the page trail,
  // so the contact form can say where the visitor came from. Session storage only; independent of analytics.
  useEffect(() => captureSource(), [])
  useEffect(() => notePage(location.pathname), [location.pathname])

  // Analytics mounts after hydration (no markup in the static HTML → no mismatch) and once the page has settled
  const [analyticsReady, setAnalyticsReady] = useState(false)
  useEffect(() => {
    if (GA4_ID) void afterLoadIdle(1500).then(() => setAnalyticsReady(true))
  }, [])

  // Warm the other page chunks once the first page has loaded and settled
  useEffect(() => {
    void afterLoadIdle(4000).then(prefetchPages)
  }, [])

  // Remember the scroll position of each history entry (restored on back/forward by <PageScroll>)
  // (keyed by history entry + path: every full page load starts with the entry key "default")
  const entry = location.key + location.pathname
  useLayoutEffect(() => () => saveScroll(entry), [entry])
  useEffect(() => {
    const onHide = () => saveScroll(entry, true)
    window.addEventListener('pagehide', onHide)
    return () => window.removeEventListener('pagehide', onHide)
  }, [entry])

  // Old URLs (aliases). On the static site they are 301s / redirect stubs; this covers dev and client navigation.
  if (alias) return <Navigate to={pagePath(alias, 'cs')} replace />

  return (
    <LazyMotion features={loadMotionFeatures} strict>
      <MotionConfig reducedMotion="user">
        <RouteContext.Provider value={route}>
          <SkipLink />
          <Header />
          <AnimatePresence mode="wait">
            <m.div key={location.pathname}>
              {/* Own provider per page: while the old page plays its exit, it keeps its own route
                  (language, breadcrumbs) instead of already showing the next page's. */}
              <RouteContext.Provider value={route}>
                <main id="main" tabIndex={-1}>
                  <PageErrorBoundary>
                    <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
                      <Page route={route} />
                      <PageScroll />
                    </Suspense>
                  </PageErrorBoundary>
                </main>
                <Footer />
                <Shutter skipEnter={location.key === firstKey} />
              </RouteContext.Provider>
            </m.div>
          </AnimatePresence>
          {analyticsReady && (
            <Suspense fallback={null}>
              <Analytics id={GA4_ID} />
            </Suspense>
          )}
        </RouteContext.Provider>
      </MotionConfig>
    </LazyMotion>
  )
}

function Page({ route }: { route: Route }) {
  // pageComponent() returns the same (cached) component for a page id on every render
  return createElement(pageComponent(route.id))
}

/* ---------------- scroll: back/forward restore, top on new pages, #anchors ---------------- */

const SCROLL_KEY = 'ff_scroll'
let scrollPositions: Record<string, number> | undefined
function positions(): Record<string, number> {
  if (!scrollPositions) {
    try {
      scrollPositions = JSON.parse(sessionStorage.getItem(SCROLL_KEY) ?? '{}') as Record<string, number>
    } catch {
      scrollPositions = {}
    }
  }
  return scrollPositions
}
function saveScroll(key: string, persist = false) {
  const all = positions()
  all[key] = window.scrollY
  if (!persist) return
  try {
    sessionStorage.setItem(SCROLL_KEY, JSON.stringify(all))
  } catch {
    /* storage disabled: positions last for this page load */
  }
}

/** True until the first page of this document has handled its scroll (the prerendered page, before any navigation) */
let documentLoad = true

/** Was this document loaded by a reload or by back/forward (not by following a link)? */
const restoredLoad = () => {
  const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
  return nav?.type === 'reload' || nav?.type === 'back_forward'
}

/**
 * Runs when a page has rendered (inside its Suspense boundary) and on #hash changes:
 * back/forward → the position the visitor left that entry at; "page#anchor" → the anchor; a new page → top.
 * The scroll restoration of the browser itself is switched off in main.tsx (it would scroll the old page mid-exit).
 */
function PageScroll() {
  const { hash, key, pathname } = useLocation()
  const type = useNavigationType()
  const present = useIsPresent()
  const mounted = useRef(false)
  useLayoutEffect(() => {
    const firstRun = !mounted.current
    mounted.current = true
    if (!present) return // the page that is leaving: hands off
    const docLoad = documentLoad
    documentLoad = false
    const saved = positions()[key + pathname]
    if ((docLoad ? restoredLoad() : type === 'POP') && saved !== undefined) {
      window.scrollTo(0, saved)
      return
    }
    if (hash.length > 1) {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
      return
    }
    if (firstRun && !docLoad) window.scrollTo(0, 0)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- runs per history entry; `present`/`type` are read at that moment
  }, [hash, key])
  return null
}

/** A page chunk that fails to load (e.g. a tab left open across a deploy): reload once, otherwise show a message. */
class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    const chunk = /dynamically imported module|module script failed|Importing a module script|Failed to fetch|Loading chunk/i.test(String(error))
    if (!chunk) return
    const guard = 'ff_chunk_reload'
    try {
      const last = Number(sessionStorage.getItem(guard) ?? 0)
      if (Date.now() - last < 30_000) return // reloaded moments ago and it failed again: stop, show the message
      sessionStorage.setItem(guard, String(Date.now()))
    } catch {
      return // no storage → no loop guard → no automatic reload
    }
    window.location.reload()
  }
  render() {
    return this.state.failed ? <PageError /> : this.props.children
  }
}

function PageError() {
  const t = useCommon().error
  return (
    <div className="container" style={{ minHeight: '70vh', paddingTop: '30vh' }}>
      <p>{t.text}</p>
      <p>
        <a href={typeof location === 'undefined' ? '/' : location.href} className="rich-link">
          {t.reload}
        </a>
      </p>
    </div>
  )
}

function SkipLink() {
  const t = useCommon()
  return (
    <a className="skip-link" href="#main">
      {t.skipLink}
    </a>
  )
}
