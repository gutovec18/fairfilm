import { createContext, useContext } from 'react'
import { DEFAULT_LOCALE, pagePath, type Locale, type PageId, type Route } from './pages'

/** The page being rendered (id + locale). Provided by <App> from the current URL. */
export const RouteContext = createContext<Route>({ id: 'home', locale: DEFAULT_LOCALE })

export const useRoute = () => useContext(RouteContext)
export const useLocale = (): Locale => useContext(RouteContext).locale

/** `(id, hash?, locale?) => url` for the current locale. Use where a plain href string is needed; otherwise <PageLink>. */
export function usePageHref() {
  const locale = useLocale()
  return (id: PageId, hash?: string, inLocale: Locale = locale) => pagePath(id, inLocale) + (hash ? `#${hash.replace(/^#/, '')}` : '')
}
