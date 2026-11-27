// Page id → component. Every id in content/pages.json must have an entry here (enforced by the type).
// Pages are code-split; the client loads the current page's chunk *before* hydrating (see main.tsx),
// so the first render matches the prerendered HTML without suspending.
import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { RouteId } from '../i18n/pages'

type Loader = () => Promise<ComponentType>

const loaders: Record<RouteId, Loader> = {
  home: () => import('./Home').then((m) => m.Home),
  production: () => import('./Production').then((m) => m.Production),
  videoProduction: () => import('./VideoProduction').then((m) => m.VideoProduction),
  aiArt: () => import('./AiArt').then((m) => m.AiArt),
  studio: () => import('./Studio').then((m) => m.Studio),
  filmCrew: () => import('./FilmCrew').then((m) => m.FilmCrew),
  tvCrew: () => import('./TvCrew').then((m) => m.TvCrew),
  soundCrew: () => import('./SoundCrew').then((m) => m.SoundCrew),
  academy: () => import('./Academy').then((m) => m.Academy),
  corporate: () => import('./Corporate').then((m) => m.Corporate),
  commercials: () => import('./Commercials').then((m) => m.Commercials),
  contact: () => import('./Contact').then((m) => m.Contact),
  notFound: () => import('./NotFound').then((m) => m.NotFound),
}

const loaded = new Map<RouteId, ComponentType>()
const lazies = new Map<RouteId, LazyExoticComponent<ComponentType>>()

/** Loads (and caches) a page component. */
export function loadPage(id: RouteId): Promise<ComponentType> {
  const hit = loaded.get(id)
  if (hit) return Promise.resolve(hit)
  return loaders[id]().then((c) => {
    loaded.set(id, c)
    return c
  })
}

/** The page component: the loaded one if available (no suspense), otherwise a lazy wrapper. */
export function pageComponent(id: RouteId): ComponentType {
  const hit = loaded.get(id)
  if (hit) return hit
  let l = lazies.get(id)
  if (!l) {
    l = lazy(() => loadPage(id).then((c) => ({ default: c })))
    lazies.set(id, l)
  }
  return l
}

/** Warms every page chunk (called in idle time after the first page has settled). */
export function prefetchPages() {
  for (const id of Object.keys(loaders) as RouteId[]) void loadPage(id).catch(() => {})
}
