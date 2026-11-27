// Site structure (which pages appear where). URLs come from content/pages.json, labels from content/<locale>/common.json.
import type { PageId } from './i18n/pages'

/** Pages under "Produkce": the header mega menu, the home "Divisions" grid and breadcrumbs use this. */
export const productionPages = [
  'videoProduction',
  'aiArt',
  'studio',
  'filmCrew',
  'tvCrew',
  'soundCrew',
  'academy',
] as const satisfies readonly PageId[]

/** Top-level navigation, in order. `production` opens the mega menu. */
export const mainNav = ['production', 'corporate', 'commercials', 'contact'] as const satisfies readonly PageId[]

/** Breadcrumb parent of a page (home is the implicit root). */
export function parentOf(id: PageId): PageId | undefined {
  return (productionPages as readonly PageId[]).includes(id) ? 'production' : undefined
}

/** Breadcrumb trail below home, ending with the page itself. */
export function trailOf(id: PageId): PageId[] {
  if (id === 'home') return []
  const parent = parentOf(id)
  return parent ? [parent, id] : [id]
}
