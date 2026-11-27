// SSR entry, used only by scripts/prerender.mjs at build time (never shipped to the browser).
import { StrictMode } from 'react'
import { prerender } from 'react-dom/static'
import { StaticRouter } from 'react-router-dom'
import App from './App'
import { common } from './i18n/copy'
import { LOCALES, notFoundPaths, pageIds, pages, pagePath, resolveRoute } from './i18n/pages'
import { loadPage } from './pages/registry'
import { headFor, headToHtml } from './seo/head'

export { LOCALES, notFoundPaths, pageIds, pages, pagePath, common }

/** Renders one URL to { lang, head, html } for the static file. */
export async function render(url: string) {
  const route = resolveRoute(url)
  await loadPage(route.id)
  const { prelude } = await prerender(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
    // Never "outline" large Suspense boundaries into out-of-order chunks swapped in by an inline script:
    // the page content must be in place in the static HTML (SEO, no-JS, saved-as-HTML).
    { progressiveChunkSize: Number.MAX_SAFE_INTEGER },
  )
  const html = await new Response(prelude).text()
  return { route, lang: route.locale, head: headToHtml(headFor(route)), html }
}
