# Fairfilm web

Website of [fairfilm.cz](https://www.fairfilm.cz/): React 19 + TypeScript + Vite, SCSS modules, [Motion](https://motion.dev),
react-router. **Every page is prerendered to static HTML** at build time (Czech and English), then hydrated in the browser.
The output in `dist/` is plain files: it can be hosted on Apache, Vercel, Netlify or any static host without server-side rewrites.

```bash
npm install
npm run dev       # http://localhost:5173 (client-rendered, all URLs incl. ".html" ones work)
npm run build     # content check → tsc → client build → SSR build → prerender into dist/
npm run preview   # serves dist/ like a plain static host (no rewrites, real 404s) on :4173
npm run lint
```

## How it works

```
content/                     ← everything editable (see "Editing content" below)
  pages.json                 URLs, <title>, meta description/keywords, old URLs (aliases) per page and language
  site.json                  phone, e-mails, addresses, video URLs, siteUrl, analytics id, form endpoint
  cs/common.json  en/…       shared UI texts: navigation labels, header, footer, CTA, video player, 404
  cs/<page>.json  en/…       copy of one page (home.json, corporate.json, …)
src/
  main.tsx                   client entry: loads the current page chunk, then hydrates (or renders, in dev)
  entry-server.tsx           SSR entry used only by scripts/prerender.mjs
  App.tsx                    layout, route → page, <head> updates on navigation, alias redirects in dev
  nav.ts                     site structure: main nav order, pages under "Produkce", breadcrumbs
  i18n/pages.ts              page registry from content/pages.json (PageId, pagePath, resolveRoute…)
  i18n/copy.ts               defineCopy / useCopy / useCommon (localized content files)
  i18n/locale.ts             useRoute / useLocale / usePageHref
  i18n/typography.ts         automatic Czech typography (non-breaking spaces)
  seo/head.ts                <title>, meta, canonical, hreflang, Open Graph, JSON-LD for every route
  pages/registry.ts          page id → component (code-split)
  components/PageLink.tsx    <PageLink to="pageId"> internal links
  components/Rich.tsx        <RichText> inline markup for body copy
  components/layout/         Header (mega menu, mobile menu, language switch), Footer, Effects (page shutter)
  components/analytics/      GA4 loader + consent bar (own chunk, loaded only when a measurement id is set)
  analytics/source.ts        enquiry source (first-touch UTM/referrer/landing page, session only)
  analytics/track.ts         track() facade used by components (no-op without consent)
  components/ui/             SplitText, Reveal, Button, VideoPlayer, LogoCarousel, PageHero, SectionHead, CTA
  pages/                     one file per page (+ .module.scss); shared blocks in Page.module.scss / blocks.tsx
scripts/
  check-content.mjs          fails the build when an en file misses keys of its cs file
  prerender.mjs              writes the HTML files, 404s, redirect stubs, sitemap.xml, robots.txt, .htaccess, _redirects, vercel.json redirects
  serve-dist.mjs             static server for checking dist/ locally
public/media/                images/video (webp-optimised)
```

**Build output (`dist/`)**

- One HTML file per page and language, written at exactly the `path` from `pages.json`:
  `"/reklamni-spoty/"` → `dist/reklamni-spoty/index.html`, `"/a/b.html"` → `dist/a/b.html`.
  Each file contains the full page content, its own `<title>`, meta description/keywords, canonical, hreflang
  (cs, en, x-default), Open Graph/Twitter tags and JSON-LD (LocalBusiness on home and contact, BreadcrumbList on subpages),
  plus `<link rel="modulepreload">` for that page's JS chunk. All CSS is one file linked from every page.
- `404.html` and `en/404.html`. Apache serves `en/404.html` for unknown URLs under `/en/` and `404.html` for the rest
  (`.htaccess`); Netlify/Cloudflare Pages do the same via `_redirects`. **Vercel only knows the root `404.html`, so
  unknown `/en/…` URLs get the Czech 404 page there** (still status 404 and hydrating correctly; it just isn't English).
- A redirect stub (meta refresh + canonical + link) at every alias path, as a fallback when the server ignores redirects.
- `sitemap.xml` (with hreflang alternates), `robots.txt`.
- `.htaccess` for Apache: `ErrorDocument 404`, `RedirectMatch 301` for every alias, long cache for `/assets/` and `/fonts/`,
  30 days for `/media/`, no-cache for HTML, Brotli/gzip when the modules are available. It deliberately has no
  `Options -Indexes`: on hosts whose `AllowOverride` excludes `Options` that line makes Apache answer 500 for the whole
  site. Where the host allows it (or in the vhost), add `Options -Indexes` to switch off directory listings.
- `_redirects` (Netlify/Cloudflare Pages) with the alias 301s and the English 404 for `/en/*`.
- `vercel.json` in the repo root is updated with the alias redirects on every build (Vercel reads it before building,
  so **commit `vercel.json`** after changing aliases). There is no SPA catch-all: unknown URLs get the real 404 page.

**Client side.** The page's chunk is loaded before hydration, so the first render matches the static HTML. Navigation
between pages is client-side (react-router) with the page shutter transition; `<head>` is updated from the same
`seo/head.ts` data. Other page chunks are prefetched once the first page has loaded and the browser is idle. Back/forward
restores the scroll position of that history entry (also after a reload); new pages start at the top, `page#anchor`
scrolls to the anchor. If a page chunk fails to load (e.g. a tab left open across a deploy), the page reloads once;
if that fails too, a short "could not be loaded" message with a reload link is shown.

**Without JavaScript.** All text, images and links are in the HTML. Entrance animations (Motion) render their initial
hidden state into the HTML; a `<noscript>` style in `index.html` shows every element marked `data-noscript="show"` and hides
decorative ones marked `data-noscript="hide"`. Reveal and SplitText already set the marker; set it on any new
`m.*` element whose `initial` hides content. The video poster is a link to the video file. Background videos show their
poster without JS. The mobile menu needs JS; without it, every page is linked from the footer.

**Background videos** (home hero, page heroes with `video`, the header's Produkce panel) have no `autoPlay` attribute.
Prerendered ones carry `data-autoplay` and are started by a small inline script in `index.html` right after the page
HTML (as early as `autoplay` would); later ones by `useVideoInView`, which also pauses them off screen. With
`prefers-reduced-motion: reduce` or Save-Data they don't start (poster only). The home hero has a small pause/play
button (WCAG 2.2.2); a visitor's choice there overrides the automatic behaviour.

**Performance.** Motion runs via `LazyMotion` (`m.*` components); its animation engine loads in its own chunk. Pages are
code-split. Self-hosted fonts (latin + latin-ext) with the hero weights preloaded; the home hero poster is preloaded.
Off-screen videos pause, the logo carousel stops when not visible, and no `filter`/`backdrop-filter` is animated.

## Converting a page

Reference implementation: **`src/pages/Corporate.tsx`** with `content/cs/corporate.json` + `content/en/corporate.json`
(and `src/pages/Home.tsx` with `home.json`). The page id is the key in `content/pages.json` (`commercials`, `filmCrew`, …).

1. **Move the copy to JSON.** Create `content/cs/<pageId>.json` and `content/en/<pageId>.json` with the same structure.
   Only text goes in JSON: images, icons, page ids and layout stay in the `.tsx`. For lists whose items carry non-text
   data (an image per card), key the texts by a stable key (`"items": { "science": "Věda", … }`) and keep
   `[{ key: 'science', img: 'svc-science' }]` in the `.tsx`, typed with
   `satisfies readonly { key: keyof typeof cs.categories.items; … }[]`. Lists of pure text (steps, questions) can be arrays.
2. **Consume it:**
   ```tsx
   import cs from '../../content/cs/commercials.json'
   import en from '../../content/en/commercials.json'
   import { defineCopy, useCopy, useCommon } from '../i18n/copy'

   const copy = defineCopy(cs, en)        // tsc fails if en lacks any key that cs has

   export function Commercials() {
     const t = useCopy(copy)              // copy for the current locale
     const common = useCommon()           // shared strings (content/<locale>/common.json)
     …
   }
   ```
   `npm run build` also runs `scripts/check-content.mjs`, which fails when a `content/en/*.json` file is missing or
   lacks keys of its `cs` twin (it also catches files no component imports yet).
3. **Headlines** (`SplitText`, `SectionHead title`, `PageHero title`, `CTA title`): `\n` = line break, `*word*` or
   `*a phrase*` = accent colour (also part of a word: `*vás*.`).
4. **Body text with markup:** `<RichText text={t.x} />` (inline) or `<RichText text={t.x} block />` (splits `\n\n`
   into `<p>`). Markup: `**strong**`, `*em*`, `[label](page:contact)`, `[label](page:corporate#postup)`,
   `[label](https://…)`, `[label](mailto:…)`, `[label](tel:…)`. Never put HTML in JSON. `npm run build` fails on a
  `page:` link to an id that isn't in `pages.json`.
5. **Internal links: never hard-code URLs.** Use `<PageLink to="contact">`, `<PageLink to="corporate" hash="postup">`,
   `<Button page="contact">`, `SectionHead link={{ page: 'production', label: t.link }}`, or `usePageHref()(id, hash?)`
   when a string is needed. `to`/`page` are typed `PageId`, so a typo fails `tsc`. External links: `<Button href="https://…">`.
6. **Czech typography** is automatic: `defineCopy` applies `czechTypography()` (`src/i18n/typography.ts`) to every cs
   string (non-breaking space after one-letter prepositions/conjunctions k s v z o u a i and between a number and the
   following word or %). Write normal spaces in JSON.
7. **Head/meta** comes from `content/pages.json` automatically (title, description, keywords, canonical, hreflang,
   OG, JSON-LD). Pages render no `<title>`/meta themselves.
8. **Semantics:** exactly one `<h1>` per page: `PageHero` renders it (`title`); sections use `SectionHead` (h2) and
   h3 inside. Breadcrumbs come from `src/nav.ts` + `common.json → pages.<id>.label`; don't pass `crumbs` unless
   you need different ones. Decorative images get `alt=""`, content images get a translated alt text in JSON.
9. **Copy used in several pages** (nav labels, CTA defaults, video player) lives in `common.json`; `<CTA />` without
   props uses `common.cta`; pass `title`/`lead` from your page JSON to customise.
10. Run `npm run build && npm run preview`, open the page in both languages, and check it with JS disabled.

New page: add an entry to `content/pages.json`, a loader in `src/pages/registry.ts` (the type forces this), a label
in both `common.json` files (`pages.<id>`), and if it belongs under "Produkce", its id in `productionPages` in `src/nav.ts`.

## Editing content (for the client)

All texts live in the `content/` folder as JSON files. They can be edited in any text editor (keep the quotes and
commas; [jsonlint.com](https://jsonlint.com) can check a file). After editing, the site is rebuilt (`npm run build`)
and the `dist/` folder uploaded.

- **Page texts:** `content/cs/<stránka>.json` (Czech) and `content/en/<stránka>.json` (English). Both files must keep
  the same structure: if you add a text to the Czech file, add its English version too, otherwise the build stops
  and tells you what is missing.
  - In headlines, `\n` starts a new line and `*slovo*` highlights a word in orange.
  - In body text, `**text**` is bold, `[text odkazu](page:contact)` links to another page of the site (by its id from
    `pages.json`), `[text](https://…)` links elsewhere. An empty line (`\n\n`) starts a new paragraph.
  - Non-breaking spaces in Czech (after „v“, „k“, „a“…) are added automatically.
- **Titles, descriptions, keywords and URLs:** `content/pages.json`. For every page and language:
  `path` (address), `title` (browser tab and search result title), `description` (search result text),
  `keywords`. `aliases` are old addresses that permanently redirect to the Czech page.
  - A `path` must start with `/` and end with `/` (`/reklamni-spoty/`) or `.html`
    (`/nataceni-reklamy/reklamni-spot.html`). Changing it changes the address everywhere: links, menu, sitemap.
  - When you change a path, **add the old one to `aliases`** so links and search results keep working.
- **Phone, e-mail, addresses, video URLs, analytics id, form endpoint:** `content/site.json`.
- **Menu, footer and other shared texts:** `content/cs/common.json` and `content/en/common.json`.

## Contact form

`content/site.json → contactForm`:

```json
"contactForm": { "endpoint": "", "hiddenFields": {} }
```

- **`endpoint` empty (default):** the form validates, then opens the visitor's mail app with a prepared message to
  `site.email`. The confirmation says honestly that the enquiry arrives only once they send it (and offers to reopen
  the message). Without JS the form is a `mailto:` form.
  **Setting an endpoint is recommended:** with `mailto:` the enquiry depends on the visitor having a mail app set up
  and actually pressing Send, and some mail apps (e.g. Outlook for Windows) cut off very long `mailto:` links, so a
  long message can arrive truncated without anyone noticing.
- **`endpoint` set** (e.g. `"https://formspree.io/f/abcd1234"`, a Web3Forms URL, or your own script): the `<form>` gets
  `action={endpoint} method="post"`, so it also works as a plain HTML post without JS. With JS it is sent with `fetch`:
  `POST`, `multipart/form-data` (FormData), header `Accept: application/json`, 20 s timeout.
  **Success** = any 2xx whose JSON body (if any) does not say `"ok": false` / `"success": false` → inline thank-you.
  Anything else (4xx/5xx, network error, timeout) → inline error with a "send by e-mail" link carrying the prepared message.
  The endpoint must allow cross-origin POSTs (CORS) from the site; form services do.
- **`hiddenFields`:** static extra fields rendered as hidden inputs, for services that need them, e.g. Web3Forms:
  `"hiddenFields": { "access_key": "…" }`.
- **Fields posted:** `name`, `email`, `phone`, `company`, `message`, `interest` (label as shown), `interest_key`
  (`commercial`, `corporate`, `event`, `rental`, `personalWorkshop`, `teamWorkshop`), `language` (`cs`/`en`),
  `subject` + `_subject` (Web3Forms / Formspree use them as the e-mail subject), `website` (spam trap: **discard the
  enquiry if it is not empty**), plus the source fields below and `source` (the same, as a readable text block).
- A self-hosted script only needs to read the POST fields, send the e-mail and answer `200` with `{"ok": true}`.

**Enquiry source.** Every enquiry (POST fields and the mailto body) says where the visitor came from, under
"Zdroj návštěvy" / "Visit source": `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` (first touch
of the session), `ad_click` (`gclid` and/or `fbclid` *present*; the ids themselves are not stored), `referrer`
(external host only, e.g. `www.google.com`), `landing_page` (first path of the session), `form_from` (the page the
visitor was on before opening the form) and the site language. Empty values are left out. This is captured by
`src/analytics/source.ts` in `sessionStorage` (`ff_source`, `ff_pages`: paths only, no identifiers, gone when the
browser session ends) and works with or without analytics consent. Tag campaign links with UTM parameters
(e.g. `?utm_source=facebook&utm_medium=cpc&utm_campaign=jaro`) to see them in the enquiries.

## Analytics (Google Analytics 4, off by default)

Switch on with one line in `content/site.json`: `"analytics": { "ga4MeasurementId": "G-XXXXXXXXXX" }`, then rebuild.

- While it is empty, nothing loads and no consent bar is shown.
- When set, a small consent bar appears (texts in `common.json → consent`); the choice is stored in `localStorage`
  (`ff_consent` = `granted`/`denied`) and can be changed via "Nastavení cookies" / "Cookie settings" in the footer.
  **Google's script is requested only after "Accept"** (Consent Mode v2 defaults: ads denied, analytics granted).
  Rejecting later removes the `_ga` cookies and stops sending.
- **Tracked (after consent only):** `page_view` on the first page and every client-side navigation (`page_path`,
  `page_title`, `page_location`, `page_referrer`, `site_language`; `page_location` keeps only `utm_*`, `gclid`,
  `gbraid`, `wbraid` and `fbclid` from the query string and drops the `#fragment`, so no e-mail addresses or tokens
  from links reach GA); `generate_lead` when an enquiry is sent
  (`method`: `form` = delivered to the endpoint, `mailto` = handed to the mail app; `interest`, `site_language` and the
  source fields above; never name/e-mail/message); `phone_click` / `email_click` on any `tel:` / `mailto:` link
  (`link_url` without query string, `page_path`); `video_start` when a showreel/trailer is played (`video_title`,
  `video_url`). First-touch UTMs are also passed as `campaign_*` so GA attributes the visit even when consent comes on
  a later page.
- In GA4: mark `generate_lead` (and optionally `phone_click`/`email_click`) as key events; register `site_language`,
  `interest`, `method`, `form_from`, `landing_page` as custom dimensions to report on them; in Enhanced measurement
  turn **off** "Page changes based on browser history events" (the site sends `page_view` itself; otherwise views
  are counted twice). Comparing site versions = comparing `generate_lead` per session over date ranges or by landing page.
- **Privacy:** the privacy/cookie policy text (and a link to it from the bar, if wanted) is for the client to supply.
- A cookieless tool such as Plausible or Fathom would need no consent bar; it is not implemented, but `track()` in
  `src/analytics/track.ts` is the single place to point at another provider.

## Notes / TODO

- **Map on the contact page** loads Google Maps only when the visitor clicks "Zobrazit mapu" (no Google request or
  cookie on a plain visit); an "Open in Google Maps" link is always there.
- **Showreel & Milá Emo trailer** are streamed from the existing hosting (`fairfilm.eu` / `fairfilm.cz`, ~100–140 MB)
  and only load when the visitor presses play.
- The hero b-roll (`public/media/video/hero.*`) is a 15 s loop cut from the showreel.
- `public/media/img/og-image.jpg` (1200×630) is the default social sharing image (`site.json → ogImage`).
- Client logos: `public/media/clients/<slug>.webp`, 120 px tall transparent WebP; sources in `assets-src/` (not deployed).
  Still on low-res crops (ask the client for vector files): amethyst, best-communications, brandcast-media, erv, fictio,
  giochi-di-luce, goodcomm, green-ways, lloyd, mbtech, mc-tv, myriad, red-dot-digital, sl-medienproduktion, stock,
  strategic-consulting.
