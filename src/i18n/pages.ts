// Page registry: content/pages.json is the single source of truth for every URL, <title> and meta tag.
// Nothing else in the code base may hard-code an internal URL: use `pagePath()`, `usePageHref()` or <PageLink>.
import pagesJson from '../../content/pages.json'

export const LOCALES = ['cs', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'cs'

export type PageId = keyof typeof pagesJson
/** Every renderable route: the registry pages plus the 404 page. */
export type RouteId = PageId | 'notFound'

export type PageMeta = { path: string; title: string; description: string; keywords: string }
export type PageEntry = Record<Locale, PageMeta> & { aliases?: string[] }

export const pages = pagesJson as Record<PageId, PageEntry>
export const pageIds = Object.keys(pages) as PageId[]

/** The 404 page is not in pages.json: it is written to these files (Apache/Vercel/Netlify serve them for unknown URLs). */
export const notFoundPaths: Record<Locale, string> = { cs: '/404.html', en: '/en/404.html' }

export type Route = { id: RouteId; locale: Locale }

export function pagePath(id: PageId, locale: Locale): string {
  return pages[id][locale].path
}

/** Same page in the given locale (the 404 page maps to its localized 404 file). */
export function routePath(route: Route, locale: Locale = route.locale): string {
  return route.id === 'notFound' ? notFoundPaths[locale] : pagePath(route.id, locale)
}

/** "/a/b/" and "/a/b" and "/a/b/index.html" are the same URL. Paths are case-sensitive, like on Apache. */
export function normalizePath(pathname: string): string {
  let p = pathname
  try {
    p = decodeURI(p)
  } catch {
    /* keep raw */
  }
  p = p.replace(/\/index\.html$/, '/')
  if (p.length > 1) p = p.replace(/\/+$/, '')
  return p || '/'
}

const index = new Map<string, Route>()
for (const id of pageIds)
  for (const locale of LOCALES) {
    const key = normalizePath(pages[id][locale].path)
    if (index.has(key)) throw new Error(`content/pages.json: duplicate path ${key}`)
    index.set(key, { id, locale })
  }
for (const locale of LOCALES) index.set(normalizePath(notFoundPaths[locale]), { id: 'notFound', locale })

const aliasIndex = new Map<string, PageId>()
for (const id of pageIds) for (const a of pages[id].aliases ?? []) aliasIndex.set(normalizePath(a), id)

/**
 * Resolves a URL path to a page + locale. Unknown paths resolve to the 404 page; its locale is `fallbackLocale`
 * (on the client: the language the server-rendered 404 document was written in, so hydration matches).
 */
export function resolveRoute(pathname: string, fallbackLocale?: Locale): Route {
  const key = normalizePath(pathname)
  const hit = index.get(key)
  if (hit) return hit
  const locale = fallbackLocale ?? (key === '/en' || key.startsWith('/en/') ? 'en' : DEFAULT_LOCALE)
  return { id: 'notFound', locale }
}

/** Old URL → page id (aliases redirect to the cs path of that page). */
export function resolveAlias(pathname: string): PageId | undefined {
  return aliasIndex.get(normalizePath(pathname))
}

export const isLocale = (v: unknown): v is Locale => LOCALES.includes(v as Locale)
