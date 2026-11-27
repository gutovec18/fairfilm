// <head> for every route, built from content/pages.json + content/site.json + common.json.
// The prerenderer serializes it into each static HTML file (`headToHtml`); on client-side navigation
// <App> applies it to the live document (`applyHead`). One source, same output.
import { site } from '../data/site'
import { common } from '../i18n/copy'
import { LOCALES, pages, pagePath, type Locale, type PageId, type Route } from '../i18n/pages'
import { trailOf } from '../nav'

export type HeadTag = { tag: 'meta' | 'link' | 'script'; attrs: Record<string, string>; text?: string }
export type Head = { lang: Locale; title: string; tags: HeadTag[] }

const OG_LOCALE: Record<Locale, string> = { cs: 'cs_CZ', en: 'en_GB' }

export const absoluteUrl = (path: string) => site.siteUrl.replace(/\/$/, '') + path

const meta = (name: string, content: string): HeadTag => ({ tag: 'meta', attrs: { name, content } })
const prop = (property: string, content: string): HeadTag => ({ tag: 'meta', attrs: { property, content } })
const link = (attrs: Record<string, string>): HeadTag => ({ tag: 'link', attrs })
const jsonLd = (data: object): HeadTag => ({ tag: 'script', attrs: { type: 'application/ld+json' }, text: JSON.stringify(data) })

function organization(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${absoluteUrl('/')}#organization`,
    name: site.name,
    description: pages.home[locale].description,
    url: absoluteUrl(pagePath('home', locale)),
    logo: absoluteUrl(site.logo),
    image: absoluteUrl(site.ogImage),
    telephone: site.phone.replace(/\s/g, ''),
    email: site.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.studio.streetAddress,
      addressLocality: site.studio.addressLocality,
      addressCountry: site.studio.addressCountry,
    },
    sameAs: [site.international],
  }
}

function breadcrumbs(id: PageId, locale: Locale) {
  const trail: { name: string; path: string }[] = [
    { name: site.name, path: pagePath('home', locale) },
    ...trailOf(id).map((p) => ({ name: common[locale].pages[p].label, path: pagePath(p, locale) })),
  ]
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: absoluteUrl(t.path) })),
  }
}

export function headFor(route: Route): Head {
  const { id, locale } = route
  const image = absoluteUrl(site.ogImage)

  if (id === 'notFound') {
    const t = common[locale].notFound
    return {
      lang: locale,
      title: t.title,
      tags: [meta('description', t.description), meta('robots', 'noindex')],
    }
  }

  const m = pages[id][locale]
  const url = absoluteUrl(m.path)
  const tags: HeadTag[] = [meta('description', m.description)]
  if (m.keywords) tags.push(meta('keywords', m.keywords))
  tags.push(link({ rel: 'canonical', href: url }))
  for (const l of LOCALES) tags.push(link({ rel: 'alternate', hreflang: l, href: absoluteUrl(pagePath(id, l)) }))
  tags.push(link({ rel: 'alternate', hreflang: 'x-default', href: absoluteUrl(pagePath(id, 'cs')) }))
  tags.push(
    prop('og:type', 'website'),
    prop('og:site_name', site.name),
    prop('og:title', m.title),
    prop('og:description', m.description),
    prop('og:url', url),
    prop('og:image', image),
    prop('og:image:width', '1200'),
    prop('og:image:height', '630'),
    prop('og:locale', OG_LOCALE[locale]),
    ...LOCALES.filter((l) => l !== locale).map((l) => prop('og:locale:alternate', OG_LOCALE[l])),
    meta('twitter:card', 'summary_large_image'),
    meta('twitter:title', m.title),
    meta('twitter:description', m.description),
    meta('twitter:image', image),
  )
  if (id === 'home' || id === 'contact') tags.push(jsonLd(organization(locale)))
  if (id !== 'home') tags.push(jsonLd(breadcrumbs(id, locale)))
  // The home hero's poster is the LCP image: fetch it before the CSS/JS
  if (id === 'home') tags.push(link({ rel: 'preload', as: 'image', href: '/media/video/hero-poster.webp', fetchpriority: 'high' }))
  return { lang: locale, title: m.title, tags }
}

/* ---------------- server: serialize ---------------- */

const escAttr = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escText = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Head tags as HTML. Every managed tag carries `data-head` so the client can replace them on navigation. */
export function headToHtml(head: Head): string {
  const lines = [`<title>${escText(head.title)}</title>`]
  for (const t of head.tags) {
    const attrs = Object.entries(t.attrs)
      .map(([k, v]) => ` ${k}="${escAttr(v)}"`)
      .join('')
    if (t.tag === 'script') lines.push(`<script data-head${attrs}>${(t.text ?? '').replace(/</g, '\\u003c')}</script>`)
    else lines.push(`<${t.tag} data-head${attrs}>`)
  }
  return lines.join('\n    ')
}

/* ---------------- client: apply on navigation ---------------- */

export function applyHead(head: Head) {
  document.title = head.title
  document.documentElement.lang = head.lang
  document.head.querySelectorAll('[data-head]').forEach((el) => el.remove())
  const frag = document.createDocumentFragment()
  for (const t of head.tags) {
    const el = document.createElement(t.tag)
    el.setAttribute('data-head', '')
    for (const [k, v] of Object.entries(t.attrs)) el.setAttribute(k, v)
    if (t.text) el.textContent = t.text
    frag.appendChild(el)
  }
  document.head.appendChild(frag)
}
