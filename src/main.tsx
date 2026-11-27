import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './styles/global.scss'
import App from './App.tsx'
import { isLocale, resolveRoute } from './i18n/pages'
import { loadPage } from './pages/registry'

// Scroll positions are restored by <PageScroll> in App.tsx once the page has rendered; the browser's own
// restoration would scroll the old page during its exit transition.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// Production pages are prerendered (scripts/prerender.mjs): load the current page's chunk first, then hydrate,
// so the first client render matches the static HTML without suspending. In dev the root is empty: render.
const lang = document.documentElement.lang
const route = resolveRoute(location.pathname, isLocale(lang) ? lang : undefined)
void loadPage(route.id)
  .catch(() => undefined)
  .then(() => {
    if (container.firstElementChild) hydrateRoot(container, app)
    else createRoot(container).render(app)
  })
